import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type { BatchScanItem, PredictionLabel, ScanRecord } from './shared/types.ts';
import { normalizeAndValidateUrl } from './shared/urlFeatures.ts';
import {
  type AuthedRequest,
  clearSessionCookie,
  hashSecret,
  requireAuth,
  requirePinStageOrAuth,
  setSessionCookie,
  signSessionToken,
  verifySecret,
} from './server/auth.ts';
import { isEmailProviderConfigured, sendPasswordResetEmail } from './server/mailer.ts';
import { getModelMetrics, runUrlPrediction } from './server/mlEngine.ts';
import { connectMongoIfConfigured } from './server/mongo.ts';
import { createRateLimiter } from './server/rateLimit.ts';
import { store, type StoredUser } from './server/store.ts';
import { runPassiveThreatIntel } from './server/threatIntel.ts';

const PORT = Number(process.env.PORT ?? 3000);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PIN_RE = /^\d{4,6}$/;
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 1000 * 60 * 5;
const RESET_CODE_TTL_MS = 1000 * 60 * 10;

function serializeUser(user: StoredUser) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    bio: user.bio ?? '',
    organization: user.organization ?? '',
    jobRole: user.jobRole ?? '',
    createdAt: user.createdAt,
  };
}

function validatePasswordStrength(password: string): string | null {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (password.length > 128) {
    return 'Password cannot exceed 128 characters.';
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include both letters and at least one number.';
  }
  return null;
}

async function startServer() {
  await connectMongoIfConfigured();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const apiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 200,
    keyPrefix: 'api',
  });
  const authLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 20,
    keyPrefix: 'auth',
    message: 'Too many authentication attempts. Please wait a minute and try again.',
  });
  const scanLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 40,
    keyPrefix: 'scan',
    message: 'Too many URL scans submitted. Please wait a minute before scanning again.',
  });

  app.use('/api/', apiLimiter);
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
  app.use('/api/auth/verify-pin', authLimiter);
  app.use('/api/auth/forgot-password', authLimiter);
  app.use('/api/auth/reset-password', authLimiter);

  app.get('/api/health', (_req: Request, res: Response) => {
    const metrics = getModelMetrics();
    res.json({
      status: 'ok',
      stack: 'MERN (MongoDB/Mongoose, Express, React, Node.js)',
      database: store.backendLabel(),
      modelVersion: metrics.modelVersion,
      pythonServiceConfigured: Boolean(process.env.ML_SERVICE_URL?.trim()),
      emailServiceConfigured: isEmailProviderConfigured(),
      threatIntelEnabled: process.env.ENABLE_THREAT_INTEL !== 'false',
    });
  });

  app.get('/api/model/metrics', (_req: Request, res: Response) => {
    res.json(getModelMetrics());
  });

  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const { fullName, email, password, pin } = req.body ?? {};

      if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 80) {
        res.status(400).json({ error: 'Full name must be between 2 and 80 characters.' });
        return;
      }
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!EMAIL_RE.test(normalizedEmail) || normalizedEmail.length > 120) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      const passwordErr = validatePasswordStrength(password);
      if (passwordErr) {
        res.status(400).json({ error: passwordErr });
        return;
      }
      if (typeof pin !== 'string' || !PIN_RE.test(pin)) {
        res.status(400).json({ error: 'Security PIN must be 4 to 6 numeric digits.' });
        return;
      }

      const existing = await store.findUserByEmail(normalizedEmail);
      if (existing) {
        if (existing.loginLockedUntil > Date.now()) {
          const waitSeconds = Math.ceil((existing.loginLockedUntil - Date.now()) / 1000);
          res.status(429).json({
            error: `Too many failed attempts for this email. Try again in ${waitSeconds} seconds.`,
          });
          return;
        }
        if (verifySecret(password, existing.passwordHash)) {
          await store.updateLoginFailures(existing.id, 0, 0);
          const token = signSessionToken(
            existing.id,
            existing.email,
            'authenticated',
            existing.tokenVersion
          );
          setSessionCookie(req, res, token, 'authenticated');
          res.status(200).json({
            stage: 'authenticated',
            token,
            user: serializeUser(existing),
            reusedExisting: true,
          });
          return;
        }
        const nextAttempts = existing.failedLoginAttempts + 1;
        const lockUntil = nextAttempts >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0;
        await store.updateLoginFailures(
          existing.id,
          nextAttempts >= MAX_ATTEMPTS ? 0 : nextAttempts,
          lockUntil
        );
        res.status(409).json({
          error:
            lockUntil > 0
              ? 'This email already exists and is temporarily locked for 5 minutes due to repeated failed attempts.'
              : 'This email is already registered. Please sign in with your existing password.',
          code: 'EMAIL_EXISTS',
        });
        return;
      }

      const newUser: StoredUser = {
        id: crypto.randomUUID(),
        fullName: fullName.trim(),
        email: normalizedEmail,
        bio: '',
        organization: '',
        jobRole: '',
        passwordHash: hashSecret(password),
        pinHash: hashSecret(pin),
        tokenVersion: 1,
        failedPinAttempts: 0,
        pinLockedUntil: 0,
        failedLoginAttempts: 0,
        loginLockedUntil: 0,
        createdAt: new Date().toISOString(),
      };

      await store.createUser(newUser);
      const token = signSessionToken(
        newUser.id,
        newUser.email,
        'authenticated',
        newUser.tokenVersion
      );
      setSessionCookie(req, res, token, 'authenticated');
      res.status(201).json({
        stage: 'authenticated',
        token,
        user: serializeUser(newUser),
      });
    } catch {
      res.status(500).json({ error: 'Unable to create account right now.' });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body ?? {};
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!EMAIL_RE.test(normalizedEmail) || typeof password !== 'string' || !password) {
        res.status(400).json({ error: 'Please enter both your email address and password.' });
        return;
      }

      const user = await store.findUserByEmail(normalizedEmail);
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      if (user.loginLockedUntil > Date.now()) {
        const waitSeconds = Math.ceil((user.loginLockedUntil - Date.now()) / 1000);
        res.status(429).json({
          error: `Too many failed sign-in attempts. Try again in ${waitSeconds} seconds.`,
        });
        return;
      }

      if (!verifySecret(password, user.passwordHash)) {
        const nextAttempts = user.failedLoginAttempts + 1;
        const lockUntil = nextAttempts >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0;
        await store.updateLoginFailures(user.id, nextAttempts >= MAX_ATTEMPTS ? 0 : nextAttempts, lockUntil);
        res.status(401).json({
          error:
            lockUntil > 0
              ? 'Account temporarily locked for 5 minutes due to repeated failed attempts.'
              : 'Invalid email or password.',
        });
        return;
      }

      await store.updateLoginFailures(user.id, 0, 0);
      const preAuthToken = signSessionToken(user.id, user.email, 'pin_required', user.tokenVersion);
      setSessionCookie(req, res, preAuthToken, 'pin_required');
      res.json({
        stage: 'pin_required',
        token: preAuthToken,
        user: serializeUser(user),
      });
    } catch {
      res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  app.post('/api/auth/verify-pin', requirePinStageOrAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { pin } = req.body ?? {};
      const user = req.userRecord!;

      if (typeof pin !== 'string' || !PIN_RE.test(pin)) {
        res.status(400).json({ error: 'Please enter your 4 to 6 digit Security PIN.' });
        return;
      }

      if (user.pinLockedUntil > Date.now()) {
        const waitSeconds = Math.ceil((user.pinLockedUntil - Date.now()) / 1000);
        res.status(429).json({
          error: `PIN entry is temporarily locked. Try again in ${waitSeconds} seconds.`,
        });
        return;
      }

      if (!verifySecret(pin, user.pinHash)) {
        const nextAttempts = user.failedPinAttempts + 1;
        const lockUntil = nextAttempts >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0;
        await store.updatePinFailures(user.id, nextAttempts >= MAX_ATTEMPTS ? 0 : nextAttempts, lockUntil);
        const remaining = Math.max(0, MAX_ATTEMPTS - nextAttempts);
        res.status(401).json({
          error:
            lockUntil > 0
              ? 'Too many incorrect PIN attempts. Locked for 5 minutes.'
              : `Incorrect Security PIN. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        });
        return;
      }

      await store.updatePinFailures(user.id, 0, 0);
      const authToken = signSessionToken(user.id, user.email, 'authenticated', user.tokenVersion);
      setSessionCookie(req, res, authToken, 'authenticated');
      res.json({
        stage: 'authenticated',
        token: authToken,
        user: serializeUser(user),
      });
    } catch {
      res.status(500).json({ error: 'Unable to verify PIN right now.' });
    }
  });

  app.post('/api/auth/lock', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.userRecord!;
    const pinToken = signSessionToken(user.id, user.email, 'pin_required', user.tokenVersion);
    setSessionCookie(req, res, pinToken, 'pin_required');
    res.json({
      stage: 'pin_required',
      token: pinToken,
      user: serializeUser(user),
    });
  });

  app.get('/api/auth/me', requirePinStageOrAuth, (req: AuthedRequest, res: Response) => {
    const user = req.userRecord!;
    const stage = req.auth!.stage;
    if (stage === 'authenticated') {
      const refreshedToken = signSessionToken(user.id, user.email, 'authenticated', user.tokenVersion);
      setSessionCookie(req, res, refreshedToken, 'authenticated');
    }
    res.json({
      stage,
      user: serializeUser(user),
    });
  });

  app.post('/api/auth/logout', requirePinStageOrAuth, async (req: AuthedRequest, res: Response) => {
    try {
      await store.incrementTokenVersion(req.userRecord!.id);
    } catch {
      // Proceed to clear cookie even if store lookup fails
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post('/api/auth/forgot-password', async (req: Request, res: Response) => {
    try {
      const { email } = req.body ?? {};
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!EMAIL_RE.test(normalizedEmail)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }

      const user = await store.findUserByEmail(normalizedEmail);
      if (!user) {
        res.json({
          ok: true,
          message:
            'If an account matches that email, a one-time 6-digit reset code has been generated.',
          expiresInMinutes: 10,
        });
        return;
      }

      await store.invalidateUserResets(user.id);
      const code = String(crypto.randomInt(100000, 1000000));
      await store.createReset({
        id: crypto.randomUUID(),
        userId: user.id,
        codeHash: hashSecret(code),
        expiresAt: Date.now() + RESET_CODE_TTL_MS,
        attempts: 0,
        used: false,
        createdAt: new Date().toISOString(),
      });

      const emailResult = await sendPasswordResetEmail({
        to: user.email,
        fullName: user.fullName,
        code,
        expiresInMinutes: 10,
      });

      if (emailResult.sent) {
        res.json({
          ok: true,
          emailSent: true,
          message:
            'A single-use 6-digit verification code has been emailed to your address. It expires in 10 minutes.',
          expiresInMinutes: 10,
        });
      } else {
        res.json({
          ok: true,
          emailSent: false,
          message:
            'A single-use 6-digit verification code has been issued. Enter it below to choose a new password.',
          expiresInMinutes: 10,
          previewResetCode: code,
        });
      }
    } catch {
      res.status(500).json({ error: 'Unable to issue reset code right now.' });
    }
  });

  app.post('/api/auth/reset-password', async (req: Request, res: Response) => {
    try {
      const { email, code, newPassword, newPin } = req.body ?? {};
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const trimmedCode = typeof code === 'string' ? code.trim() : '';

      if (!EMAIL_RE.test(normalizedEmail)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (!/^\d{6}$/.test(trimmedCode)) {
        res.status(400).json({ error: 'Verification code must be 6 digits.' });
        return;
      }
      const passwordErr = validatePasswordStrength(newPassword);
      if (passwordErr) {
        res.status(400).json({ error: passwordErr });
        return;
      }
      if (newPin !== undefined && newPin !== '' && (typeof newPin !== 'string' || !PIN_RE.test(newPin))) {
        res.status(400).json({ error: 'New Security PIN must be 4 to 6 digits.' });
        return;
      }

      const user = await store.findUserByEmail(normalizedEmail);
      if (!user) {
        res.status(400).json({ error: 'Invalid or expired reset code.' });
        return;
      }

      const resetRow = await store.findLatestActiveReset(user.id);
      if (!resetRow || resetRow.expiresAt < Date.now() || resetRow.attempts >= MAX_ATTEMPTS) {
        res.status(400).json({
          error: 'This verification code has expired or reached max attempts. Request a new code.',
        });
        return;
      }

      if (!verifySecret(trimmedCode, resetRow.codeHash)) {
        const nextAttempts = resetRow.attempts + 1;
        await store.updateResetAttempt(resetRow.id, nextAttempts, nextAttempts >= MAX_ATTEMPTS);
        res.status(400).json({ error: 'Incorrect verification code. Please check and try again.' });
        return;
      }

      const nextPasswordHash = hashSecret(newPassword);
      const nextPinHash = typeof newPin === 'string' && PIN_RE.test(newPin) ? hashSecret(newPin) : undefined;
      await store.updateCredentialsAfterReset(user.id, nextPasswordHash, nextPinHash);
      await store.updateResetAttempt(resetRow.id, resetRow.attempts, true);

      res.json({
        ok: true,
        message: 'Your password has been updated. You can now sign in with your new credentials.',
      });
    } catch {
      res.status(500).json({ error: 'Unable to reset password right now.' });
    }
  });

  app.get('/api/profile', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const user = req.userRecord!;
      const stats = await store.getDashboardStats(user.id);
      res.json({
        user: serializeUser(user),
        stats: {
          totalScans: stats.totalScans,
          phishingCount: stats.phishingCount,
          legitimateCount: stats.legitimateCount,
        },
      });
    } catch {
      res.status(500).json({ error: 'Unable to load your profile right now.' });
    }
  });

  app.put('/api/profile', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { fullName, bio, organization, jobRole } = req.body ?? {};
      const user = req.userRecord!;

      if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 80) {
        res.status(400).json({ error: 'Full name must be between 2 and 80 characters.' });
        return;
      }
      const nextBio = typeof bio === 'string' ? bio.trim() : '';
      const nextOrg = typeof organization === 'string' ? organization.trim() : '';
      const nextRole = typeof jobRole === 'string' ? jobRole.trim() : '';

      if (nextBio.length > 300) {
        res.status(400).json({ error: 'Bio cannot exceed 300 characters.' });
        return;
      }
      if (nextOrg.length > 100) {
        res.status(400).json({ error: 'Organization cannot exceed 100 characters.' });
        return;
      }
      if (nextRole.length > 80) {
        res.status(400).json({ error: 'Role or title cannot exceed 80 characters.' });
        return;
      }

      await store.updateProfile(user.id, {
        fullName: fullName.trim(),
        bio: nextBio,
        organization: nextOrg,
        jobRole: nextRole,
      });

      const updated = await store.findUserById(user.id);
      if (!updated) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }

      res.json({
        ok: true,
        user: serializeUser(updated),
        message: 'Profile updated successfully.',
      });
    } catch {
      res.status(500).json({ error: 'Unable to update your profile right now.' });
    }
  });

  app.put('/api/profile/password', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { currentPassword, newPassword } = req.body ?? {};
      const user = req.userRecord!;

      if (typeof currentPassword !== 'string' || !currentPassword) {
        res.status(400).json({ error: 'Please enter your current password.' });
        return;
      }
      const passwordErr = validatePasswordStrength(newPassword);
      if (passwordErr) {
        res.status(400).json({ error: passwordErr });
        return;
      }
      if (!verifySecret(currentPassword, user.passwordHash)) {
        res.status(401).json({ error: 'Your current password is incorrect.' });
        return;
      }
      if (currentPassword === newPassword) {
        res.status(400).json({ error: 'New password must be different from your current password.' });
        return;
      }

      const newTokenVersion = await store.updatePassword(user.id, hashSecret(newPassword));
      const freshToken = signSessionToken(user.id, user.email, 'authenticated', newTokenVersion);
      setSessionCookie(req, res, freshToken, 'authenticated');

      res.json({
        ok: true,
        token: freshToken,
        message: 'Password updated. All other active sessions have been signed out.',
      });
    } catch {
      res.status(500).json({ error: 'Unable to update your password right now.' });
    }
  });

  app.put('/api/profile/pin', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { currentPin, newPin } = req.body ?? {};
      const user = req.userRecord!;

      if (typeof currentPin !== 'string' || !PIN_RE.test(currentPin)) {
        res.status(400).json({ error: 'Current Security PIN must be 4 to 6 numeric digits.' });
        return;
      }
      if (typeof newPin !== 'string' || !PIN_RE.test(newPin)) {
        res.status(400).json({ error: 'New Security PIN must be 4 to 6 numeric digits.' });
        return;
      }

      if (user.pinLockedUntil > Date.now()) {
        const waitSeconds = Math.ceil((user.pinLockedUntil - Date.now()) / 1000);
        res.status(429).json({
          error: `PIN verification is temporarily locked. Try again in ${waitSeconds} seconds.`,
        });
        return;
      }

      if (!verifySecret(currentPin, user.pinHash)) {
        const nextAttempts = user.failedPinAttempts + 1;
        const lockUntil = nextAttempts >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0;
        await store.updatePinFailures(user.id, nextAttempts >= MAX_ATTEMPTS ? 0 : nextAttempts, lockUntil);
        const remaining = Math.max(0, MAX_ATTEMPTS - nextAttempts);
        res.status(401).json({
          error:
            lockUntil > 0
              ? 'Too many incorrect PIN attempts. Locked for 5 minutes.'
              : `Incorrect current Security PIN. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        });
        return;
      }

      if (currentPin === newPin) {
        res.status(400).json({ error: 'New Security PIN must be different from your current PIN.' });
        return;
      }

      await store.updatePin(user.id, hashSecret(newPin));
      res.json({
        ok: true,
        message: 'Security PIN updated successfully.',
      });
    } catch {
      res.status(500).json({ error: 'Unable to update your Security PIN right now.' });
    }
  });

  app.delete('/api/profile', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { password, pin } = req.body ?? {};
      const user = req.userRecord!;

      if (typeof password !== 'string' || !password) {
        res.status(400).json({ error: 'Please enter your current password to delete your account.' });
        return;
      }
      if (typeof pin !== 'string' || !PIN_RE.test(pin)) {
        res.status(400).json({ error: 'Please enter your 4 to 6 digit Security PIN to confirm.' });
        return;
      }
      if (!verifySecret(password, user.passwordHash)) {
        res.status(401).json({ error: 'Incorrect password. Account deletion cancelled.' });
        return;
      }
      if (!verifySecret(pin, user.pinHash)) {
        res.status(401).json({ error: 'Incorrect Security PIN. Account deletion cancelled.' });
        return;
      }

      await store.deleteUserAccount(user.id);
      clearSessionCookie(req, res);
      res.json({
        ok: true,
        message: 'Your account and all associated scan records have been permanently deleted.',
      });
    } catch {
      res.status(500).json({ error: 'Unable to delete your account right now.' });
    }
  });

  app.post('/api/scan', requireAuth, scanLimiter, async (req: AuthedRequest, res: Response) => {
    const rawUrl = req.body?.url;
    const includeThreatIntel = req.body?.includeThreatIntel !== false;
    const validation = normalizeAndValidateUrl(rawUrl);
    if (!validation.valid || !validation.parsed) {
      res.status(400).json({ error: validation.error ?? 'Invalid URL.' });
      return;
    }

    try {
      const [result, threatIntel] = await Promise.all([
        runUrlPrediction(rawUrl),
        runPassiveThreatIntel(validation.parsed, includeThreatIntel),
      ]);
      const record: ScanRecord = {
        id: crypto.randomUUID(),
        userId: req.auth!.sub,
        url: rawUrl.trim(),
        normalizedUrl: result.normalizedUrl,
        domain: result.domain,
        prediction: result.prediction,
        riskLevel: result.riskLevel,
        phishingProbability: result.phishingProbability,
        extractedFeatures: result.extractedFeatures,
        indicators: result.indicators,
        threatIntel,
        modelVersion: result.modelVersion,
        inferenceEngine: result.inferenceEngine,
        scannedAt: new Date().toISOString(),
      };
      await store.createScan(record);
      res.status(201).json(record);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to analyze URL.';
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/scan/batch', requireAuth, scanLimiter, async (req: AuthedRequest, res: Response) => {
    const rawUrls = req.body?.urls;
    const includeThreatIntel = req.body?.includeThreatIntel === true;

    if (!Array.isArray(rawUrls) || rawUrls.length === 0) {
      res.status(400).json({ error: 'Please provide a list of URLs to scan.' });
      return;
    }
    const cleaned = rawUrls
      .filter((u): u is string => typeof u === 'string')
      .map((u) => u.trim())
      .filter((u) => u.length > 0)
      .slice(0, 25);

    if (cleaned.length === 0) {
      res.status(400).json({ error: 'No valid URL strings were found in the submitted list.' });
      return;
    }

    const results: BatchScanItem[] = [];
    let phishingCount = 0;
    let legitimateCount = 0;
    let invalidCount = 0;

    for (const rawUrl of cleaned) {
      const validation = normalizeAndValidateUrl(rawUrl);
      if (!validation.valid || !validation.parsed) {
        invalidCount += 1;
        results.push({
          inputUrl: rawUrl,
          status: 'invalid',
          error: validation.error ?? 'Invalid URL.',
        });
        continue;
      }
      try {
        const [pred, threatIntel] = await Promise.all([
          runUrlPrediction(rawUrl),
          runPassiveThreatIntel(validation.parsed, includeThreatIntel),
        ]);
        const record: ScanRecord = {
          id: crypto.randomUUID(),
          userId: req.auth!.sub,
          url: rawUrl,
          normalizedUrl: pred.normalizedUrl,
          domain: pred.domain,
          prediction: pred.prediction,
          riskLevel: pred.riskLevel,
          phishingProbability: pred.phishingProbability,
          extractedFeatures: pred.extractedFeatures,
          indicators: pred.indicators,
          threatIntel,
          modelVersion: pred.modelVersion,
          inferenceEngine: pred.inferenceEngine,
          scannedAt: new Date().toISOString(),
        };
        await store.createScan(record);
        if (record.prediction === 'Potentially Phishing') phishingCount += 1;
        else legitimateCount += 1;
        results.push({ inputUrl: rawUrl, status: 'ok', record });
      } catch (err) {
        invalidCount += 1;
        results.push({
          inputUrl: rawUrl,
          status: 'invalid',
          error: err instanceof Error ? err.message : 'Unable to analyze URL.',
        });
      }
    }

    res.status(201).json({
      total: cleaned.length,
      scanned: phishingCount + legitimateCount,
      phishingCount,
      legitimateCount,
      invalidCount,
      results,
    });
  });

  app.get('/api/scans', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const scans = await store.listScans(req.auth!.sub, {
        search: typeof req.query.search === 'string' ? req.query.search.trim() : undefined,
        prediction: typeof req.query.prediction === 'string' ? req.query.prediction.trim() : undefined,
        riskLevel: typeof req.query.riskLevel === 'string' ? req.query.riskLevel.trim() : undefined,
      });
      res.json({ scans });
    } catch {
      res.status(500).json({ error: 'Unable to load scan history.' });
    }
  });

  app.get('/api/scans/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const record = await store.findScanById(req.auth!.sub, req.params.id);
      if (!record) {
        res.status(404).json({ error: 'Scan record not found.' });
        return;
      }
      res.json(record);
    } catch {
      res.status(500).json({ error: 'Unable to load scan record.' });
    }
  });

  app.post('/api/scans/bulk-delete', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const rawIds = req.body?.ids;
      if (!Array.isArray(rawIds) || rawIds.length === 0) {
        res.status(400).json({ error: 'Please select at least one scan record to delete.' });
        return;
      }
      const ids = Array.from(
        new Set(rawIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0))
      ).slice(0, 100);
      if (ids.length === 0) {
        res.status(400).json({ error: 'No valid scan record IDs provided.' });
        return;
      }
      const deletedCount = await store.deleteScansBulk(req.auth!.sub, ids);
      res.json({ ok: true, deletedCount });
    } catch {
      res.status(500).json({ error: 'Unable to delete selected scan records.' });
    }
  });

  app.post('/api/scans/:id/feedback', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const scan = await store.findScanById(req.auth!.sub, req.params.id);
      if (!scan) {
        res.status(404).json({ error: 'Scan record not found.' });
        return;
      }
      const { suggestedLabel, note } = req.body ?? {};
      const validLabels: PredictionLabel[] = ['Potentially Legitimate', 'Potentially Phishing'];
      if (!validLabels.includes(suggestedLabel as PredictionLabel)) {
        res.status(400).json({ error: 'Please select a valid suggested classification.' });
        return;
      }
      const trimmedNote = typeof note === 'string' ? note.trim() : '';
      if (trimmedNote.length > 500) {
        res.status(400).json({ error: 'Feedback note cannot exceed 500 characters.' });
        return;
      }
      const record = {
        id: crypto.randomUUID(),
        scanId: scan.id,
        userId: req.auth!.sub,
        url: scan.url,
        modelPrediction: scan.prediction,
        suggestedLabel: suggestedLabel as PredictionLabel,
        note: trimmedNote,
        createdAt: new Date().toISOString(),
      };
      await store.createScanFeedback(record);
      res.status(201).json({
        ok: true,
        feedback: record,
        message: 'Thank you! Your feedback has been saved for future model evaluation.',
      });
    } catch {
      res.status(500).json({ error: 'Unable to submit feedback right now.' });
    }
  });

  app.get('/api/feedback', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const feedback = await store.listScanFeedback(req.auth!.sub);
      res.json({ feedback });
    } catch {
      res.status(500).json({ error: 'Unable to load feedback history.' });
    }
  });

  app.delete('/api/scans/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const deleted = await store.deleteScan(req.auth!.sub, req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Scan record not found.' });
        return;
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete scan record.' });
    }
  });

  app.get('/api/dashboard/stats', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const stats = await store.getDashboardStats(req.auth!.sub);
      res.json(stats);
    } catch {
      res.status(500).json({ error: 'Unable to load dashboard statistics.' });
    }
  });

  app.post('/api/contact', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { name, email, subject, message } = req.body ?? {};
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
        res.status(400).json({ error: 'Please provide your name (2–80 characters).' });
        return;
      }
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!EMAIL_RE.test(normalizedEmail)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (typeof subject !== 'string' || subject.trim().length < 3 || subject.trim().length > 120) {
        res.status(400).json({ error: 'Subject must be between 3 and 120 characters.' });
        return;
      }
      if (typeof message !== 'string' || message.trim().length < 10 || message.trim().length > 1500) {
        res.status(400).json({ error: 'Message must be between 10 and 1,500 characters.' });
        return;
      }

      const id = crypto.randomUUID();
      await store.createContactMessage({
        id,
        userId: req.auth!.sub,
        name: name.trim(),
        email: normalizedEmail,
        subject: subject.trim(),
        message: message.trim(),
        createdAt: new Date().toISOString(),
      });

      res.status(201).json({
        ok: true,
        id,
        message: 'Your inquiry has been saved. Thank you for reaching out to PhishDetect.',
      });
    } catch {
      res.status(500).json({ error: 'Unable to save your message right now.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve('dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.use((req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PhishDetect server running on http://0.0.0.0:${PORT} (db: ${store.backendLabel()})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PhishDetect server:', err);
  process.exit(1);
});
