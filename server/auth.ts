import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import { store, type StoredUser } from './store.ts';

function loadOrCreateSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  const secretPath = path.resolve('data/.session_secret');
  try {
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, 'utf-8').trim();
      if (existing.length >= 32) {
        return existing;
      }
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.mkdirSync(path.dirname(secretPath), { recursive: true });
    fs.writeFileSync(secretPath, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const RUNTIME_SECRET = loadOrCreateSessionSecret();

// Keep signed-in sessions alive until the user explicitly signs out (1 year sliding TTL).
const FULL_TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 365;
const PREAUTH_TOKEN_TTL_MS = 1000 * 60 * 10; // 10 minutes to finish PIN check
export const SESSION_COOKIE_NAME = 'phishdetect_session';

export type TokenStage = 'pin_required' | 'authenticated';

export interface SessionPayload {
  sub: string;
  email: string;
  stage: TokenStage;
  tv: number;
  exp: number;
}

export interface AuthedRequest extends Request {
  auth?: SessionPayload;
  userRecord?: StoredUser;
}

export function hashSecret(value: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(value, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifySecret(value: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(value, salt, 64);
  const stored = Buffer.from(keyHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, 'utf-8').toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf-8');
}

export function signSessionToken(
  userId: string,
  email: string,
  stage: TokenStage,
  tokenVersion: number
): string {
  const ttl = stage === 'authenticated' ? FULL_TOKEN_TTL_MS : PREAUTH_TOKEN_TTL_MS;
  const payload: SessionPayload = {
    sub: userId,
    email,
    stage,
    tv: tokenVersion,
    exp: Date.now() + ttl,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = crypto
    .createHmac('sha256', RUNTIME_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const encodedPayload = token.slice(0, dotIdx);
  const signature = token.slice(dotIdx + 1);
  if (!signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(encodedPayload)) as SessionPayload;
    if (!parsed || typeof parsed.sub !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    if (parsed.stage !== 'pin_required' && parsed.stage !== 'authenticated') return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookieValue(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      try {
        return decodeURIComponent(pair.slice(idx + 1).trim());
      } catch {
        return pair.slice(idx + 1).trim();
      }
    }
  }
  return null;
}

function isSecureRequest(req: Request): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') {
    return true;
  }
  return req.secure || process.env.NODE_ENV === 'production';
}

function buildCookieAttributes(req: Request, maxAgeSec: number): string[] {
  const secure = isSecureRequest(req);
  const parts = [
    'Path=/',
    'HttpOnly',
    secure ? 'SameSite=None' : 'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  return parts;
}

export function setSessionCookie(
  req: Request,
  res: Response,
  token: string,
  stage: TokenStage
): void {
  const maxAgeSec = Math.floor(
    (stage === 'authenticated' ? FULL_TOKEN_TTL_MS : PREAUTH_TOKEN_TTL_MS) / 1000
  );
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    ...buildCookieAttributes(req, maxAgeSec),
  ];
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const parts = [`${SESSION_COOKIE_NAME}=`, ...buildCookieAttributes(req, 0)];
  res.setHeader('Set-Cookie', parts.join('; '));
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    if (token) return token;
  }
  return parseCookieValue(req.headers.cookie, SESSION_COOKIE_NAME);
}

export function requirePinStageOrAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return;
  }

  store
    .findUserById(payload.sub)
    .then((user) => {
      if (!user || user.tokenVersion !== payload.tv) {
        res.status(401).json({ error: 'Session is no longer valid. Please sign in again.' });
        return;
      }
      req.auth = payload;
      req.userRecord = user;
      next();
    })
    .catch(() => {
      res.status(500).json({ error: 'Unable to validate session.' });
    });
}

export function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): void {
  requirePinStageOrAuth(req, res, () => {
    if (req.auth?.stage !== 'authenticated') {
      res.status(403).json({
        error: 'Security PIN verification required before accessing this resource.',
        code: 'PIN_REQUIRED',
      });
      return;
    }
    next();
  });
}
