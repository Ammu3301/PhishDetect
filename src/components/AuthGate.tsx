import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Delete,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
  WifiOff,
} from 'lucide-react';
import type { AuthUser } from '../../shared/types.ts';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { api, ApiError, setAuthToken } from '../services/api.ts';
import { LanguageSwitcher } from './LanguageSwitcher.tsx';
import { PWAInstallButton } from './PWAInstallButton.tsx';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

interface AuthGateProps {
  pendingUser: AuthUser | null;
  isLocked: boolean;
  onAuthenticated: (user: AuthUser) => void;
  onPinStage: (user: AuthUser) => void;
  onFullSignOut: () => void;
  onEnterOfflineMode?: () => void;
}

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-[#DC2626]' };
  if (score <= 3) return { score: 2, label: 'Moderate', color: 'bg-[#F59E0B]' };
  return { score: 3, label: 'Strong', color: 'bg-[#16A34A]' };
}

export function AuthGate({
  pendingUser,
  isLocked,
  onAuthenticated,
  onPinStage,
  onFullSignOut,
  onEnterOfflineMode,
}: AuthGateProps) {
  const { t } = useLanguage();
  const isOnline = useOnlineStatus();
  const [mode, setMode] = useState<AuthMode>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regConfirmPin, setRegConfirmPin] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [pinEntry, setPinEntry] = useState('');

  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [newPin, setNewPin] = useState('');
  const [previewResetCode, setPreviewResetCode] = useState<string | null>(null);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const resetMessages = () => {
    setError(null);
    setSuccess(null);
  };

  const switchMode = (next: AuthMode) => {
    resetMessages();
    setMode(next);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!loginEmail.trim() || !loginPassword) {
      setError('Please enter your email address and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.login({ email: loginEmail.trim(), password: loginPassword });
      setAuthToken(res.token);
      setPinEntry('');
      if (res.stage === 'pin_required') {
        onPinStage(res.user);
      } else {
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (regPassword.length < 8 || !/[A-Za-z]/.test(regPassword) || !/\d/.test(regPassword)) {
      setError('Password must be at least 8 characters and include letters and a number.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!/^\d{4,6}$/.test(regPin)) {
      setError('Security PIN must be 4 to 6 numeric digits.');
      return;
    }
    if (regPin !== regConfirmPin) {
      setError('Security PINs do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.register({
        fullName: fullName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        pin: regPin,
      });
      setAuthToken(res.token);
      setFullName('');
      setRegEmail('');
      setRegPassword('');
      setRegConfirmPassword('');
      setRegPin('');
      setRegConfirmPin('');
      if (res.stage === 'pin_required') {
        setPinEntry('');
        onPinStage(res.user);
      } else {
        onAuthenticated(res.user);
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EMAIL_EXISTS') {
        setLoginEmail(regEmail.trim().toLowerCase());
        setLoginPassword('');
        setRegPassword('');
        setRegConfirmPassword('');
        setRegPin('');
        setRegConfirmPin('');
        setMode('login');
        setError(err.message);
        return;
      }
      setError(err instanceof ApiError ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  const submitPin = async (value: string) => {
    resetMessages();
    if (!/^\d{4,6}$/.test(value)) {
      setError('Enter your 4 to 6 digit Security PIN.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.verifyPin(value);
      setAuthToken(res.token);
      setPinEntry('');
      onAuthenticated(res.user);
    } catch (err) {
      setPinEntry('');
      setError(err instanceof ApiError ? err.message : 'Incorrect Security PIN.');
    } finally {
      setLoading(false);
    }
  };

  const handlePinForm = async (e: FormEvent) => {
    e.preventDefault();
    await submitPin(pinEntry);
  };

  const handleKeypadPress = (digit: string) => {
    if (loading || pinEntry.length >= 6) return;
    resetMessages();
    setPinEntry((prev) => prev + digit);
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();
    setPreviewResetCode(null);
    if (!resetEmail.trim()) {
      setError('Please enter the email address associated with your account.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.forgotPassword(resetEmail.trim());
      setSuccess(res.message);
      if (res.previewResetCode) {
        setPreviewResetCode(res.previewResetCode);
      }
      setMode('reset');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate reset code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!/^\d{6}$/.test(resetCode.trim())) {
      setError('Enter the 6-digit verification code.');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('New password must be at least 8 characters with letters and a number.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }
    if (newPin && !/^\d{4,6}$/.test(newPin)) {
      setError('If updating your Security PIN, enter 4 to 6 numeric digits.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.resetPassword({
        email: resetEmail.trim(),
        code: resetCode.trim(),
        newPassword,
        newPin: newPin || undefined,
      });
      setLoginEmail(resetEmail.trim());
      setLoginPassword('');
      setResetCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setNewPin('');
      setPreviewResetCode(null);
      setMode('login');
      setSuccess(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  const strength = getPasswordStrength(mode === 'register' ? regPassword : newPassword);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#070B12] text-[#F8FAFC]">
      {/* Attached phishing defense image blending red threat and electric blue shield */}
      <img
        src="/assets/aistudio/image_99831a31.png"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#14070B]/92 via-[#070B12]/86 to-[#08152E]/82"
      />
      <div aria-hidden="true" className="cyber-grid pointer-events-none absolute inset-0 opacity-50" />

      {/* Top-right Install App + Custom Language Switcher */}
      <div className="relative z-20 mx-auto flex max-w-6xl items-center justify-end gap-2 px-4 pt-5">
        <PWAInstallButton />
        <LanguageSwitcher variant="dropdown" />
      </div>

      {!isOnline && onEnterOfflineMode && (
        <div className="relative z-20 mx-auto mt-3 max-w-6xl px-4">
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-[#F59E0B]/45 bg-[#1B1406]/90 px-4 py-3 text-xs text-[#FDE68A] sm:flex-row sm:items-center">
            <span className="inline-flex items-center gap-2">
              <WifiOff className="h-4 w-4 shrink-0 text-[#FBBF24]" />
              You are offline. Sign-in requires the server, or you can screen URLs locally with the cached Random Forest model.
            </span>
            <button
              type="button"
              onClick={onEnterOfflineMode}
              className="btn-black-shadow shrink-0 rounded-lg border border-[#F59E0B]/60 bg-[#D97706] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#F59E0B]"
            >
              Open Offline Scanner
            </button>
          </div>
        </div>
      )}

      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-56px)] max-w-6xl flex-col items-center justify-center px-4 pb-10 pt-4 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        {/* Left Brand Context Column */}
        <section className="mb-8 max-w-lg text-center lg:mb-0 lg:text-left">
          <div className="mb-5 inline-flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#3B82F6]/50 bg-[#0F172A]/95 shadow-[0_8px_20px_rgba(0,0,0,0.8)]">
              <ShieldCheck className="h-6 w-6 text-[#3B82F6]" />
            </div>
            <span className="font-[Outfit] text-2xl font-bold tracking-tight text-white">
              PhishDetect
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            {t.auth.protectedTitle}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#CBD5E1]">
            {t.auth.protectedDesc}
          </p>

          <div className="mt-7 hidden flex-wrap gap-6 text-sm text-[#94A3B8] lg:flex">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#3B82F6]" />
              <span>{t.auth.saltedHashing}</span>
            </div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#EF4444]" />
              <span>{t.auth.oneTimeRecovery}</span>
            </div>
          </div>
        </section>

        {/* Right Authentication Card */}
        <section className="glass-panel w-full max-w-md rounded-2xl p-6 shadow-[0_24px_60px_rgba(0,0,0,0.85)] sm:p-8">
          {pendingUser ? (
            <div>
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#3B82F6]/45 bg-[#0F172A]">
                  <KeyRound className="h-5 w-5 text-[#60A5FA]" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-white">
                    {isLocked ? t.auth.sessionLockedTitle : t.auth.enterPinTitle}
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    {pendingUser.fullName} · {pendingUser.email}
                  </p>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-lg border border-[#EF4444]/50 bg-[#DC2626]/15 px-3.5 py-2.5 text-sm text-[#FCA5A5]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handlePinForm} className="space-y-5">
                <div>
                  <label htmlFor="pin-input" className="mb-2 block text-sm font-medium text-[#CBD5E1]">
                    {t.auth.securityPin}
                  </label>
                  <input
                    id="pin-input"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    value={pinEntry}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setPinEntry(digits);
                    }}
                    placeholder="••••"
                    className="w-full rounded-xl border border-[#3B82F6]/30 bg-[#070B12] px-4 py-3.5 text-center font-mono text-2xl tracking-[0.45em] text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                  />
                  <div className="mt-3 flex justify-center gap-2.5" aria-hidden="true">
                    {[0, 1, 2, 3, 4, 5].map((idx) => (
                      <span
                        key={idx}
                        className={`h-2.5 w-2.5 rounded-full transition-colors ${
                          idx < pinEntry.length
                            ? 'bg-[#3B82F6]'
                            : idx < 4
                              ? 'border border-[#3B82F6]/45 bg-transparent'
                              : 'border border-[#3B82F6]/20 bg-transparent'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleKeypadPress(digit)}
                      className="btn-black-shadow rounded-xl border border-[#3B82F6]/22 bg-[#0F172A] py-3 font-mono text-lg font-semibold text-white hover:border-[#60A5FA]/55 hover:bg-[#172542]"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      resetMessages();
                      setPinEntry('');
                    }}
                    className="btn-black-shadow rounded-xl border border-[#EF4444]/30 bg-[#1A0D12] py-3 text-xs font-medium text-[#FCA5A5] hover:border-[#EF4444]/60 hover:text-white"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => handleKeypadPress('0')}
                    className="btn-black-shadow rounded-xl border border-[#3B82F6]/22 bg-[#0F172A] py-3 font-mono text-lg font-semibold text-white hover:border-[#60A5FA]/55 hover:bg-[#172542]"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    aria-label="Delete last digit"
                    onClick={() => setPinEntry((prev) => prev.slice(0, -1))}
                    className="btn-black-shadow flex items-center justify-center rounded-xl border border-[#3B82F6]/20 bg-[#0C121E] py-3 text-[#CBD5E1] hover:border-[#60A5FA]/50 hover:text-white"
                  >
                    <Delete className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading || pinEntry.length < 4}
                  className="btn-black-shadow w-full rounded-xl border border-[#60A5FA]/55 bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white hover:bg-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : t.auth.unlockBtn}
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between border-t border-[#3B82F6]/15 pt-4 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    onFullSignOut();
                    setMode('login');
                  }}
                  className="inline-flex items-center gap-1.5 text-[#94A3B8] hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {t.nav.signOut}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(pendingUser.email);
                    onFullSignOut();
                    setMode('forgot');
                  }}
                  className="text-[#60A5FA] hover:text-[#93C5FD]"
                >
                  {t.auth.forgotPassword}
                </button>
              </div>
            </div>
          ) : (
            <div>
              {(mode === 'login' || mode === 'register') && (
                <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl border border-[#3B82F6]/20 bg-[#070B12] p-1">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`rounded-lg py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                      mode === 'login'
                        ? 'bg-[#2563EB] text-white shadow-[0_6px_14px_rgba(0,0,0,0.75)]'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {t.auth.signIn}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className={`rounded-lg py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                      mode === 'register'
                        ? 'bg-[#2563EB] text-white shadow-[0_6px_14px_rgba(0,0,0,0.75)]'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {t.auth.register}
                  </button>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-lg border border-[#EF4444]/50 bg-[#DC2626]/15 px-3.5 py-2.5 text-sm text-[#FCA5A5]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div
                  role="status"
                  className="mb-4 flex items-start gap-2.5 rounded-lg border border-[#16A34A]/50 bg-[#16A34A]/15 px-3.5 py-2.5 text-sm text-[#86EFAC]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              {mode === 'login' && (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <h2 className="text-xl font-semibold text-white">{t.auth.welcomeBack}</h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">{t.auth.signInSubtitle}</p>
                  </div>

                  <div>
                    <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-[#CBD5E1]">
                      {t.auth.emailAddress}
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="login-password" className="text-sm font-medium text-[#CBD5E1]">
                        {t.auth.password}
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setResetEmail(loginEmail);
                          switchMode('forgot');
                        }}
                        className="text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD]"
                      >
                        {t.auth.forgotPassword}
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-white"
                      >
                        {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-black-shadow mt-2 w-full rounded-xl border border-[#60A5FA]/55 bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white hover:bg-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? 'Verifying...' : t.auth.continueToPin}
                  </button>

                  <p className="pt-2 text-center text-xs text-[#94A3B8]">
                    {t.auth.newHere}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-medium text-[#60A5FA] hover:text-[#93C5FD]"
                    >
                      {t.auth.createAccountLink}
                    </button>
                  </p>
                </form>
              )}

              {mode === 'register' && (
                <form onSubmit={handleRegister} className="space-y-3.5">
                  <div>
                    <h2 className="text-xl font-semibold text-white">{t.auth.createAccountTitle}</h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">{t.auth.createAccountSubtitle}</p>
                  </div>

                  <div>
                    <label htmlFor="reg-name" className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                      {t.auth.fullName}
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="reg-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={t.auth.enterYourName}
                        className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-email" className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                      {t.auth.emailAddress}
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="reg-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="reg-password" className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                        {t.auth.password}
                      </label>
                      <div className="relative">
                        <input
                          id="reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Min 8 chars"
                          className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3 py-2.5 pr-9 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowRegPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-white"
                        >
                          {showRegPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="reg-confirm-password"
                        className="mb-1 block text-xs font-medium text-[#CBD5E1]"
                      >
                        {t.auth.confirmPassword}
                      </label>
                      <input
                        id="reg-confirm-password"
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="Repeat password"
                        className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3 py-2.5 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>

                  {regPassword && (
                    <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                      <div className="flex flex-1 gap-1">
                        {[1, 2, 3].map((step) => (
                          <span
                            key={step}
                            className={`h-1 flex-1 rounded-full ${
                              step <= strength.score ? strength.color : 'bg-[#17233A]'
                            }`}
                          />
                        ))}
                      </div>
                      <span>{strength.label}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="reg-pin" className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                        {t.auth.securityPin}
                      </label>
                      <input
                        id="reg-pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={regPin}
                        onChange={(e) => setRegPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="4–6 digits"
                        className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3 py-2.5 font-mono text-sm tracking-[0.25em] text-white placeholder:tracking-normal placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-confirm-pin"
                        className="mb-1 block text-xs font-medium text-[#CBD5E1]"
                      >
                        {t.auth.confirmPin}
                      </label>
                      <input
                        id="reg-confirm-pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={regConfirmPin}
                        onChange={(e) =>
                          setRegConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder="Repeat PIN"
                        className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3 py-2.5 font-mono text-sm tracking-[0.25em] text-white placeholder:tracking-normal placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-black-shadow mt-1 w-full rounded-xl border border-[#60A5FA]/55 bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white hover:bg-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? 'Creating...' : t.auth.createAccountBtn}
                  </button>

                  <p className="pt-2 text-center text-xs text-[#94A3B8]">
                    {t.auth.alreadyHaveAccount}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-medium text-[#60A5FA] hover:text-[#93C5FD]"
                    >
                      {t.auth.loginLink}
                    </button>
                  </p>
                </form>
              )}

              {mode === 'forgot' && (
                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {t.auth.backToSignIn}
                  </button>
                  <div>
                    <h2 className="text-xl font-semibold text-white">{t.auth.resetTitle}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                      {t.auth.resetDesc}
                    </p>
                  </div>

                  <div>
                    <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-medium text-[#CBD5E1]">
                      {t.auth.emailAddress}
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="forgot-email"
                        type="email"
                        required
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-black-shadow w-full rounded-xl border border-[#60A5FA]/55 bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white hover:bg-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? 'Sending...' : t.auth.sendCodeBtn}
                  </button>
                </form>
              )}

              {mode === 'reset' && (
                <form onSubmit={handleResetSubmit} className="space-y-3.5">
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Request another code
                  </button>

                  <div>
                    <h2 className="text-xl font-semibold text-white">{t.auth.verifyResetTitle}</h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">{resetEmail}</p>
                  </div>

                  {previewResetCode && (
                    <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-xs text-[#FDE68A]">
                      <p className="font-medium text-[#FBBF24]">
                        Preview verification code (no SMTP relay configured)
                      </p>
                      <p className="mt-1 font-mono text-lg font-semibold tracking-[0.25em] text-white tabular-nums">
                        {previewResetCode}
                      </p>
                    </div>
                  )}

                  <div>
                    <label htmlFor="reset-code" className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                      6-digit verification code
                    </label>
                    <input
                      id="reset-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3.5 py-2.5 font-mono text-base tracking-[0.35em] text-white placeholder:tracking-normal placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="reset-new-pw" className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                      New password
                    </label>
                    <div className="relative">
                      <input
                        id="reset-new-pw"
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min 8 chars with number"
                        className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3.5 py-2.5 pr-9 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-white"
                      >
                        {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {newPassword && (
                    <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                      <div className="flex flex-1 gap-1">
                        {[1, 2, 3].map((step) => (
                          <span
                            key={step}
                            className={`h-1 flex-1 rounded-full ${
                              step <= strength.score ? strength.color : 'bg-[#17233A]'
                            }`}
                          />
                        ))}
                      </div>
                      <span>{strength.label}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="reset-confirm-pw" className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                        {t.auth.confirmPassword}
                      </label>
                      <input
                        id="reset-confirm-pw"
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="Repeat password"
                        className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3 py-2.5 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="reset-new-pin" className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                        New PIN (optional)
                      </label>
                      <input
                        id="reset-new-pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={newPin}
                        onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="4–6 digits"
                        className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3 py-2.5 font-mono text-sm tracking-[0.2em] text-white placeholder:tracking-normal placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-black-shadow w-full rounded-xl border border-[#60A5FA]/55 bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white hover:bg-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? 'Updating...' : t.auth.updatePasswordBtn}
                  </button>
                </form>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
