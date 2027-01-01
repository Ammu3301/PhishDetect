import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { AuthUser, DashboardStats } from '../../shared/types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { ApiError, api, setAuthToken } from '../services/api.ts';

interface ProfilePageProps {
  user: AuthUser;
  stats: DashboardStats | null;
  onUserUpdated: (updated: AuthUser) => void;
  onLock: () => void;
  onAccountDeleted: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfilePage({
  user,
  stats,
  onUserUpdated,
  onLock,
  onAccountDeleted,
}: ProfilePageProps) {
  const { t } = useLanguage();

  // Account summary stats synced with /api/profile
  const [scanCounts, setScanCounts] = useState({
    totalScans: stats?.totalScans ?? 0,
    phishingCount: stats?.phishingCount ?? 0,
    legitimateCount: stats?.legitimateCount ?? 0,
  });

  // Profile details form
  const [fullName, setFullName] = useState(user.fullName);
  const [organization, setOrganization] = useState(user.organization ?? '');
  const [jobRole, setJobRole] = useState(user.jobRole ?? '');
  const [bio, setBio] = useState(user.bio ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Change password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Change PIN form
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinSaving, setPinSaving] = useState(false);
  const [pinMessage, setPinMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Delete account state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletePin, setDeletePin] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getProfile()
      .then((res) => {
        if (cancelled) return;
        setFullName(res.user.fullName);
        setOrganization(res.user.organization ?? '');
        setJobRole(res.user.jobRole ?? '');
        setBio(res.user.bio ?? '');
        setScanCounts(res.stats);
        onUserUpdated(res.user);
      })
      .catch(() => {
        // Keep current in-memory user data if transient refresh fails
      });
    return () => {
      cancelled = true;
    };
    // Only fetch fresh profile on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (stats) {
      setScanCounts({
        totalScans: stats.totalScans,
        phishingCount: stats.phishingCount,
        legitimateCount: stats.legitimateCount,
      });
    }
  }, [stats]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMessage(null);

    if (fullName.trim().length < 2) {
      setProfileMessage({ type: 'err', text: 'Full name must be at least 2 characters long.' });
      return;
    }

    setProfileSaving(true);
    try {
      const res = await api.updateProfile({
        fullName: fullName.trim(),
        organization: organization.trim(),
        jobRole: jobRole.trim(),
        bio: bio.trim(),
      });
      onUserUpdated(res.user);
      setFullName(res.user.fullName);
      setOrganization(res.user.organization ?? '');
      setJobRole(res.user.jobRole ?? '');
      setBio(res.user.bio ?? '');
      setProfileMessage({ type: 'ok', text: res.message });
    } catch (err) {
      setProfileMessage({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Unable to save profile changes.',
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);

    if (!currentPassword) {
      setPasswordMessage({ type: 'err', text: 'Please enter your current password.' });
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPasswordMessage({
        type: 'err',
        text: 'New password must be at least 8 characters and include letters and a number.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: 'err', text: 'New passwords do not match.' });
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await api.changePassword({ currentPassword, newPassword });
      setAuthToken(res.token);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMessage({ type: 'ok', text: res.message });
    } catch (err) {
      setPasswordMessage({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Unable to update password.',
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleChangePin = async (e: FormEvent) => {
    e.preventDefault();
    setPinMessage(null);

    if (!/^\d{4,6}$/.test(currentPin)) {
      setPinMessage({ type: 'err', text: 'Current Security PIN must be 4 to 6 digits.' });
      return;
    }
    if (!/^\d{4,6}$/.test(newPin)) {
      setPinMessage({ type: 'err', text: 'New Security PIN must be 4 to 6 digits.' });
      return;
    }
    if (newPin !== confirmPin) {
      setPinMessage({ type: 'err', text: 'New Security PIN entries do not match.' });
      return;
    }

    setPinSaving(true);
    try {
      const res = await api.changePin({ currentPin, newPin });
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setPinMessage({ type: 'ok', text: res.message });
    } catch (err) {
      setPinMessage({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Unable to update Security PIN.',
      });
    } finally {
      setPinSaving(false);
    }
  };

  const memberDate = new Date(user.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const inputClass =
    'w-full rounded-lg border border-[#3B82F6]/25 bg-[#0A0F1A] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/25';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#60A5FA]">
          {t.profile.kicker}
        </p>
        <h1 className="mt-2 font-[Outfit] text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {t.profile.heading}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
          {t.profile.subtitle}
        </p>
      </div>

      {/* Overview Banner Card */}
      <section className="glass-panel mb-8 rounded-2xl border border-[#3B82F6]/25 p-6 sm:p-7">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#60A5FA]/50 bg-gradient-to-br from-[#2563EB] to-[#0F172A] font-[Outfit] text-2xl font-bold text-white shadow-[0_10px_24px_rgba(0,0,0,0.65)]">
              {getInitials(user.fullName)}
            </div>
            <div className="min-w-0">
              <h2 className="font-[Outfit] text-2xl font-bold text-white">{user.fullName}</h2>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#94A3B8]">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#60A5FA]" />
                  {user.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-[#60A5FA]" />
                  {t.profile.memberSince}: {memberDate}
                </span>
              </p>
              {(user.jobRole || user.organization) && (
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#CBD5E1]">
                  {user.jobRole && (
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-[#60A5FA]" />
                      {user.jobRole}
                    </span>
                  )}
                  {user.organization && (
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-[#60A5FA]" />
                      {user.organization}
                    </span>
                  )}
                </p>
              )}
              {user.bio && (
                <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
                  {user.bio}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onLock}
            className="btn-black-shadow inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-[#3B82F6]/35 bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-[#E2E8F0] hover:border-[#60A5FA]/65 hover:text-white"
          >
            <Lock className="h-4 w-4 text-[#60A5FA]" />
            {t.nav.lock}
          </button>
        </div>

        {/* Live Scan Summary */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#3B82F6]/15 pt-5 sm:grid-cols-3">
          <div className="rounded-xl border border-[#3B82F6]/20 bg-[#0A0F1A]/80 p-4">
            <p className="text-xs font-medium text-[#94A3B8]">{t.stats.totalScanned}</p>
            <p className="mt-1 font-[Outfit] text-2xl font-bold text-white">
              {scanCounts.totalScans}
            </p>
          </div>
          <div className="rounded-xl border border-[#EF4444]/25 bg-[#160B10]/80 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#FCA5A5]">{t.stats.phishingDetected}</p>
              <ShieldAlert className="h-4 w-4 text-[#EF4444]" />
            </div>
            <p className="mt-1 font-[Outfit] text-2xl font-bold text-white">
              {scanCounts.phishingCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#22C55E]/25 bg-[#0A1612]/80 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#86EFAC]">{t.stats.legitimate}</p>
              <ShieldCheck className="h-4 w-4 text-[#22C55E]" />
            </div>
            <p className="mt-1 font-[Outfit] text-2xl font-bold text-white">
              {scanCounts.legitimateCount}
            </p>
          </div>
        </div>
      </section>

      {/* Main Editable Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Details Form */}
        <section className="glass-panel rounded-2xl border border-[#3B82F6]/25 p-6 lg:col-span-7">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3B82F6]/30 bg-[#172542]">
              <UserCheck className="h-5 w-5 text-[#60A5FA]" />
            </div>
            <div>
              <h3 className="font-[Outfit] text-lg font-bold text-white">
                {t.profile.detailsTitle}
              </h3>
              <p className="text-xs text-[#94A3B8]">{t.profile.detailsSubtitle}</p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label htmlFor="profile-fullname" className="mb-1.5 block text-xs font-semibold text-[#CBD5E1]">
                {t.profile.fullName}
              </label>
              <input
                id="profile-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your name"
                maxLength={80}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="mb-1.5 block text-xs font-semibold text-[#CBD5E1]">
                {t.profile.emailReadonly}
              </label>
              <input
                id="profile-email"
                type="email"
                value={user.email}
                readOnly
                disabled
                className="w-full cursor-not-allowed rounded-lg border border-[#3B82F6]/15 bg-[#070B12] px-3.5 py-2.5 text-sm text-[#94A3B8]"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-role" className="mb-1.5 block text-xs font-semibold text-[#CBD5E1]">
                  {t.profile.jobRole}
                </label>
                <input
                  id="profile-role"
                  type="text"
                  value={jobRole}
                  onChange={(e) => setJobRole(e.target.value)}
                  placeholder={t.profile.jobRolePlaceholder}
                  maxLength={80}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="profile-org" className="mb-1.5 block text-xs font-semibold text-[#CBD5E1]">
                  {t.profile.organization}
                </label>
                <input
                  id="profile-org"
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder={t.profile.organizationPlaceholder}
                  maxLength={100}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="profile-bio" className="block text-xs font-semibold text-[#CBD5E1]">
                  {t.profile.bio}
                </label>
                <span className="text-[11px] text-[#94A3B8]">{bio.length}/300</span>
              </div>
              <textarea
                id="profile-bio"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={t.profile.bioPlaceholder}
                maxLength={300}
                className={`${inputClass} resize-none`}
              />
            </div>

            {profileMessage && (
              <div
                role="status"
                className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                  profileMessage.type === 'ok'
                    ? 'border-[#22C55E]/40 bg-[#0A1F14] text-[#86EFAC]'
                    : 'border-[#EF4444]/40 bg-[#230D10] text-[#FCA5A5]'
                }`}
              >
                {profileMessage.type === 'ok' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{profileMessage.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={profileSaving}
              className="btn-black-shadow inline-flex items-center justify-center gap-2 rounded-lg border border-[#60A5FA]/70 bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B82F6] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {profileSaving ? t.profile.saving : t.profile.saveProfileBtn}
            </button>
          </form>
        </section>

        {/* Security Forms Column */}
        <div className="space-y-6 lg:col-span-5">
          {/* Change Password Card */}
          <section className="glass-panel rounded-2xl border border-[#3B82F6]/25 p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3B82F6]/30 bg-[#172542]">
                  <KeyRound className="h-5 w-5 text-[#60A5FA]" />
                </div>
                <div>
                  <h3 className="font-[Outfit] text-lg font-bold text-white">
                    {t.profile.passwordTitle}
                  </h3>
                  <p className="text-xs text-[#94A3B8]">{t.profile.passwordSubtitle}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                onClick={() => setShowPasswords((v) => !v)}
                className="btn-black-shadow flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#3B82F6]/25 bg-[#0F172A] text-[#CBD5E1] hover:text-white"
              >
                {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <div>
                <label htmlFor="pw-current" className="mb-1 block text-xs font-semibold text-[#CBD5E1]">
                  {t.profile.currentPassword}
                </label>
                <input
                  id="pw-current"
                  type={showPasswords ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pw-new" className="mb-1 block text-xs font-semibold text-[#CBD5E1]">
                  {t.profile.newPassword}
                </label>
                <input
                  id="pw-new"
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pw-confirm" className="mb-1 block text-xs font-semibold text-[#CBD5E1]">
                  {t.profile.confirmNewPassword}
                </label>
                <input
                  id="pw-confirm"
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  className={inputClass}
                />
              </div>

              {passwordMessage && (
                <div
                  role="status"
                  className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                    passwordMessage.type === 'ok'
                      ? 'border-[#22C55E]/40 bg-[#0A1F14] text-[#86EFAC]'
                      : 'border-[#EF4444]/40 bg-[#230D10] text-[#FCA5A5]'
                  }`}
                >
                  {passwordMessage.type === 'ok' ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{passwordMessage.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={passwordSaving}
                className="btn-black-shadow w-full rounded-lg border border-[#3B82F6]/45 bg-[#172542] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2563EB] disabled:opacity-60"
              >
                {passwordSaving ? t.profile.saving : t.profile.updatePasswordBtn}
              </button>
            </form>
          </section>

          {/* Change Security PIN Card */}
          <section className="glass-panel rounded-2xl border border-[#3B82F6]/25 p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EF4444]/35 bg-[#261116]">
                <Lock className="h-5 w-5 text-[#F87171]" />
              </div>
              <div>
                <h3 className="font-[Outfit] text-lg font-bold text-white">
                  {t.profile.pinTitle}
                </h3>
                <p className="text-xs text-[#94A3B8]">{t.profile.pinSubtitle}</p>
              </div>
            </div>

            <form onSubmit={handleChangePin} className="space-y-3.5">
              <div>
                <label htmlFor="pin-current" className="mb-1 block text-xs font-semibold text-[#CBD5E1]">
                  {t.profile.currentPin}
                </label>
                <input
                  id="pin-current"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••"
                  className={`${inputClass} font-[JetBrains_Mono] tracking-[0.35em]`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pin-new" className="mb-1 block text-xs font-semibold text-[#CBD5E1]">
                    {t.profile.newPin}
                  </label>
                  <input
                    id="pin-new"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••"
                    className={`${inputClass} font-[JetBrains_Mono] tracking-[0.35em]`}
                  />
                </div>
                <div>
                  <label htmlFor="pin-confirm" className="mb-1 block text-xs font-semibold text-[#CBD5E1]">
                    {t.profile.confirmNewPin}
                  </label>
                  <input
                    id="pin-confirm"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••"
                    className={`${inputClass} font-[JetBrains_Mono] tracking-[0.35em]`}
                  />
                </div>
              </div>

              {pinMessage && (
                <div
                  role="status"
                  className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                    pinMessage.type === 'ok'
                      ? 'border-[#22C55E]/40 bg-[#0A1F14] text-[#86EFAC]'
                      : 'border-[#EF4444]/40 bg-[#230D10] text-[#FCA5A5]'
                  }`}
                >
                  {pinMessage.type === 'ok' ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{pinMessage.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={pinSaving}
                className="btn-black-shadow w-full rounded-lg border border-[#EF4444]/55 bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#EF4444] disabled:opacity-60"
              >
                {pinSaving ? t.profile.saving : t.profile.updatePinBtn}
              </button>
            </form>
          </section>
        </div>
      </div>

      {/* Danger Zone: Permanent Account Deletion */}
      <section className="mt-8 rounded-2xl border border-[#EF4444]/40 bg-[#14090C]/90 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EF4444]/45 bg-[#2A0F14]">
              <Trash2 className="h-5 w-5 text-[#F87171]" />
            </div>
            <div>
              <h3 className="font-[Outfit] text-lg font-bold text-[#FCA5A5]">
                Delete Account &amp; Data
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-[#CBD5E1]">
                Permanently delete your account, saved profile details, scan history, and feedback
                records. This action cannot be undone.
              </p>
            </div>
          </div>

          {!showDeleteConfirm && (
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setShowDeleteConfirm(true);
              }}
              className="btn-black-shadow shrink-0 rounded-lg border border-[#EF4444]/55 bg-[#DC2626]/20 px-4 py-2.5 text-xs font-semibold text-[#FCA5A5] hover:bg-[#DC2626] hover:text-white"
            >
              Delete Account
            </button>
          )}
        </div>

        {showDeleteConfirm && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setDeleteError(null);
              if (!deletePassword || !/^\d{4,6}$/.test(deletePin)) {
                setDeleteError('Enter both your current password and 4–6 digit Security PIN.');
                return;
              }
              setDeletingAccount(true);
              try {
                await api.deleteAccount({ password: deletePassword, pin: deletePin });
                setAuthToken(null);
                onAccountDeleted();
              } catch (err) {
                setDeleteError(
                  err instanceof ApiError ? err.message : 'Unable to delete account right now.'
                );
              } finally {
                setDeletingAccount(false);
              }
            }}
            className="mt-5 grid grid-cols-1 gap-4 border-t border-[#EF4444]/25 pt-5 sm:grid-cols-3"
          >
            <div>
              <label
                htmlFor="delete-account-password"
                className="mb-1 block text-xs font-semibold text-[#FCA5A5]"
              >
                Current Password
              </label>
              <input
                id="delete-account-password"
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="delete-account-pin"
                className="mb-1 block text-xs font-semibold text-[#FCA5A5]"
              >
                Current Security PIN
              </label>
              <input
                id="delete-account-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={deletePin}
                onChange={(e) => setDeletePin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••"
                required
                className={`${inputClass} font-[JetBrains_Mono] tracking-[0.35em]`}
              />
            </div>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                disabled={deletingAccount}
                className="btn-black-shadow flex-1 rounded-lg border border-[#EF4444]/65 bg-[#DC2626] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#EF4444] disabled:opacity-60"
              >
                {deletingAccount ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeletePassword('');
                  setDeletePin('');
                  setDeleteError(null);
                }}
                className="btn-black-shadow rounded-lg border border-[#3B82F6]/25 bg-[#0F172A] px-3.5 py-2.5 text-xs font-semibold text-[#CBD5E1] hover:text-white"
              >
                Cancel
              </button>
            </div>

            {deleteError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-[#EF4444]/50 bg-[#230D10] px-3 py-2 text-xs text-[#FCA5A5] sm:col-span-3"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{deleteError}</span>
              </div>
            )}
          </form>
        )}
      </section>
    </div>
  );
}
