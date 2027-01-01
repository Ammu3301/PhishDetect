import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Globe,
  Info,
  Lock,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { PredictionLabel, ScanRecord, UrlFeatures } from '../../shared/types.ts';
import { FEATURE_LABELS, FEATURE_ORDER } from '../../shared/urlFeatures.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import {
  translateIndicator,
  translatePredictionLabel,
  translateRiskLevel,
} from '../i18n/indicatorTranslations.ts';
import { ApiError, api } from '../services/api.ts';

interface PredictionResultCardProps {
  record: ScanRecord;
  onScanAnother?: () => void;
  onViewHistory?: () => void;
}

function formatFeatureValue(key: keyof UrlFeatures, value: number): string {
  if (
    key === 'usesHttps' ||
    key === 'hasIpAddress' ||
    key === 'isShortener' ||
    key === 'hasAtSymbol' ||
    key === 'hasDoubleSlashInPath' ||
    key === 'hasPunycode' ||
    key === 'hasNonStandardPort' ||
    key === 'hasSuspiciousTld'
  ) {
    return value === 1 ? 'Yes' : 'No';
  }
  if (key === 'digitRatio') {
    return `${(value * 100).toFixed(1)}%`;
  }
  if (key === 'hostnameEntropy') {
    return value.toFixed(2);
  }
  return String(value);
}

const DNS_BADGE: Record<string, { label: string; color: string }> = {
  resolved: { label: 'Resolved', color: 'border-[#16A34A]/45 bg-[#16A34A]/12 text-[#86EFAC]' },
  unresolved: { label: 'Unresolved', color: 'border-[#F59E0B]/45 bg-[#F59E0B]/12 text-[#FDE68A]' },
  blocked_private: { label: 'Blocked (Private IP)', color: 'border-[#EF4444]/45 bg-[#DC2626]/12 text-[#FCA5A5]' },
  skipped: { label: 'Skipped', color: 'border-[#3B82F6]/30 bg-[#0F172A] text-[#94A3B8]' },
  unavailable: { label: 'Unavailable', color: 'border-[#3B82F6]/30 bg-[#0F172A] text-[#94A3B8]' },
};

const TLS_BADGE: Record<string, { label: string; color: string }> = {
  valid: { label: 'Trusted Certificate', color: 'border-[#16A34A]/45 bg-[#16A34A]/12 text-[#86EFAC]' },
  expired: { label: 'Expired Certificate', color: 'border-[#EF4444]/45 bg-[#DC2626]/12 text-[#FCA5A5]' },
  untrusted: { label: 'Untrusted / Self-signed', color: 'border-[#F59E0B]/45 bg-[#F59E0B]/12 text-[#FDE68A]' },
  not_https: { label: 'Plain HTTP (No TLS)', color: 'border-[#EF4444]/45 bg-[#DC2626]/12 text-[#FCA5A5]' },
  skipped: { label: 'Skipped', color: 'border-[#3B82F6]/30 bg-[#0F172A] text-[#94A3B8]' },
  unavailable: { label: 'Unavailable', color: 'border-[#3B82F6]/30 bg-[#0F172A] text-[#94A3B8]' },
};

export function PredictionResultCard({
  record,
  onScanAnother,
  onViewHistory,
}: PredictionResultCardProps) {
  const { language } = useLanguage();
  const isOfflineScan = record.id.startsWith('offline-');
  const isPhishing = record.prediction === 'Potentially Phishing';
  const scorePercent = Math.round(record.phishingProbability * 100);
  const formattedDate = new Date(record.scannedAt).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [suggestedLabel, setSuggestedLabel] = useState<PredictionLabel>(
    isPhishing ? 'Potentially Legitimate' : 'Potentially Phishing'
  );
  const [feedbackNote, setFeedbackNote] = useState('');
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const riskTextColor =
    record.riskLevel === 'High Risk'
      ? 'text-[#F87171]'
      : record.riskLevel === 'Moderate Risk'
        ? 'text-[#FBBF24]'
        : 'text-[#4ADE80]';

  const handleFeedbackSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedbackSaving(true);
    setFeedbackStatus(null);
    try {
      const res = await api.submitScanFeedback(record.id, {
        suggestedLabel,
        note: feedbackNote.trim(),
      });
      setFeedbackStatus({ type: 'ok', text: res.message });
      setFeedbackNote('');
      setFeedbackOpen(false);
    } catch (err) {
      setFeedbackStatus({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Unable to save feedback.',
      });
    } finally {
      setFeedbackSaving(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const dnsInfo = record.threatIntel
    ? DNS_BADGE[record.threatIntel.dnsStatus] ?? DNS_BADGE.unavailable
    : null;
  const tlsInfo = record.threatIntel
    ? TLS_BADGE[record.threatIntel.tls.status] ?? TLS_BADGE.unavailable
    : null;

  return (
    <article
      className={`glass-panel printable-report overflow-hidden rounded-2xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.72)] sm:p-8 ${
        isPhishing ? 'border-[#EF4444]/50' : 'border-[#16A34A]/50'
      }`}
    >
      <div className="flex flex-col gap-5 border-b border-[#3B82F6]/15 pb-6 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-4">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
              isPhishing
                ? 'border-[#EF4444]/55 bg-[#DC2626]/18 text-[#F87171]'
                : 'border-[#16A34A]/55 bg-[#16A34A]/18 text-[#4ADE80]'
            }`}
          >
            {isPhishing ? (
              <ShieldAlert className="h-6 w-6" />
            ) : (
              <ShieldCheck className="h-6 w-6" />
            )}
          </div>
          <div className="min-w-0">
            <p className="print-muted text-xs font-medium text-[#94A3B8]">
              PhishDetect Security Report · Prediction Outcome
            </p>
            <h3
              className={`mt-1 text-2xl font-bold tracking-tight ${
                isPhishing ? 'text-[#F87171]' : 'text-[#4ADE80]'
              }`}
            >
              {translatePredictionLabel(language, record.prediction)}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#CBD5E1]">
              <span className={`font-semibold ${riskTextColor}`}>
                {translateRiskLevel(language, record.riskLevel)}
              </span>
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span className="print-muted inline-flex items-center gap-1 tabular-nums text-[#94A3B8]">
                <Clock className="h-3.5 w-3.5" />
                {formattedDate}
              </span>
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span className="print-muted font-mono text-[#94A3B8]">{record.modelVersion}</span>
            </div>
          </div>
        </div>

        <div className="print-surface shrink-0 rounded-xl border border-[#3B82F6]/20 bg-[#070B12] px-5 py-3.5 md:min-w-[220px]">
          <p className="print-muted text-xs text-[#94A3B8]">Model-estimated phishing score</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`font-mono text-3xl font-semibold tabular-nums ${
                isPhishing ? 'text-[#F87171]' : 'text-[#4ADE80]'
              }`}
            >
              {scorePercent}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#17233A]">
            <div
              className={`h-full transition-all duration-500 ${
                isPhishing
                  ? 'bg-[#EF4444]'
                  : record.riskLevel === 'Moderate Risk'
                    ? 'bg-[#F59E0B]'
                    : 'bg-[#16A34A]'
              }`}
              style={{ width: `${Math.max(3, scorePercent)}%` }}
            />
          </div>
          <p className="print-muted mt-2 text-[11px] leading-snug text-[#94A3B8]">
            Model-estimated score, not a guarantee of safety or maliciousness.
          </p>
        </div>
      </div>

      <div className="mt-6">
        <p className="print-muted text-xs font-medium text-[#94A3B8]">
          Submitted URL (never opened or rendered)
        </p>
        <p className="print-surface mt-1.5 break-all rounded-xl border border-[#3B82F6]/20 bg-[#070B12] px-4 py-3 font-mono text-sm text-white">
          {record.url}
        </p>
      </div>

      {/* Passive DNS & TLS Metadata Panel */}
      {record.threatIntel && (
        <div className="mt-6 rounded-xl border border-[#3B82F6]/20 bg-[#0A0F1A]/75 p-4 print-surface">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="inline-flex items-center gap-2 font-[Outfit] text-sm font-semibold text-white">
              <Globe className="h-4 w-4 text-[#60A5FA]" />
              Passive DNS &amp; TLS Check
            </h4>
            <span className="print-muted text-[11px] text-[#94A3B8]">
              Metadata only — no webpage fetched
            </span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[#3B82F6]/15 bg-[#070B12] p-3 print-surface">
              <p className="print-muted text-[11px] font-medium text-[#94A3B8]">DNS Resolution</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${dnsInfo?.color}`}>
                  {dnsInfo?.label}
                </span>
                {record.threatIntel.resolvedIps.length > 0 && (
                  <span className="font-mono text-xs text-[#CBD5E1]">
                    {record.threatIntel.resolvedIps.slice(0, 2).join(', ')}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[#3B82F6]/15 bg-[#070B12] p-3 print-surface">
              <p className="print-muted inline-flex items-center gap-1 text-[11px] font-medium text-[#94A3B8]">
                <Lock className="h-3 w-3" />
                TLS Certificate
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${tlsInfo?.color}`}>
                  {tlsInfo?.label}
                </span>
                {record.threatIntel.tls.issuer && (
                  <span className="truncate text-xs text-[#CBD5E1]">
                    {record.threatIntel.tls.issuer}
                  </span>
                )}
                {record.threatIntel.tls.daysRemaining !== null && (
                  <span className="print-muted text-[11px] text-[#94A3B8]">
                    ({record.threatIntel.tls.daysRemaining}d left)
                  </span>
                )}
              </div>
            </div>
          </div>
          {record.threatIntel.notes.length > 0 && (
            <ul className="print-muted mt-2.5 space-y-1 text-xs text-[#94A3B8]">
              {record.threatIntel.notes.map((n, i) => (
                <li key={i}>• {n}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mt-6">
        <h4 className="font-[Outfit] text-base font-semibold text-white">
          Detected Pattern Indicators
        </h4>
        <ul className="mt-3 space-y-2.5">
          {record.indicators.map((indicator, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-sm leading-relaxed text-[#CBD5E1]"
            >
              {isPhishing ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" />
              )}
              <span>{translateIndicator(language, indicator)}</span>
            </li>
          ))}
        </ul>
        <p className="print-muted mt-3 flex items-start gap-2 text-xs leading-relaxed text-[#94A3B8]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#60A5FA]" />
          <span>
            These observations are structural indicators derived from the URL string itself, not
            definitive proof of malicious or safe activity.
          </span>
        </p>
      </div>

      <div className="mt-7 border-t border-[#3B82F6]/15 pt-6">
        <h4 className="font-[Outfit] text-base font-semibold text-white">
          Extracted URL Feature Analysis
        </h4>
        <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
          {FEATURE_ORDER.map((key) => {
            const rawVal = record.extractedFeatures[key];
            const formatted = formatFeatureValue(key, rawVal);
            return (
              <div key={key} className="flex flex-col border-b border-[#3B82F6]/12 pb-2.5">
                <span className="print-muted text-xs text-[#94A3B8]">{FEATURE_LABELS[key]}</span>
                <span className="mt-1 font-mono text-sm font-medium text-white tabular-nums">
                  {formatted}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {feedbackStatus && (
        <div
          role="status"
          className={`no-print mt-6 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs ${
            feedbackStatus.type === 'ok'
              ? 'border-[#16A34A]/45 bg-[#16A34A]/15 text-[#86EFAC]'
              : 'border-[#EF4444]/45 bg-[#DC2626]/15 text-[#FCA5A5]'
          }`}
        >
          {feedbackStatus.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedbackStatus.text}</span>
        </div>
      )}

      {!isOfflineScan && feedbackOpen && (
        <form
          onSubmit={handleFeedbackSubmit}
          className="no-print mt-6 space-y-3 rounded-xl border border-[#F59E0B]/35 bg-[#12100B] p-4"
        >
          <div className="flex items-center justify-between">
            <h5 className="font-[Outfit] text-sm font-semibold text-[#FDE68A]">
              Report Wrong Prediction
            </h5>
            <button
              type="button"
              onClick={() => setFeedbackOpen(false)}
              className="text-[#94A3B8] hover:text-white"
              aria-label="Close feedback form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
              What should this URL be classified as?
            </label>
            <div className="flex flex-wrap gap-2">
              {(['Potentially Legitimate', 'Potentially Phishing'] as PredictionLabel[]).map(
                (opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSuggestedLabel(opt)}
                    className={`btn-black-shadow rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      suggestedLabel === opt
                        ? 'border-[#60A5FA]/70 bg-[#2563EB] text-white'
                        : 'border-[#3B82F6]/25 bg-[#0F172A] text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {translatePredictionLabel(language, opt)}
                  </button>
                )
              )}
            </div>
          </div>
          <div>
            <label htmlFor="fb-note" className="mb-1 block text-xs font-medium text-[#CBD5E1]">
              Optional note (max 500 chars)
            </label>
            <textarea
              id="fb-note"
              rows={2}
              maxLength={500}
              value={feedbackNote}
              onChange={(e) => setFeedbackNote(e.target.value)}
              placeholder="Explain why you think this prediction should be updated..."
              className="w-full resize-none rounded-lg border border-[#3B82F6]/25 bg-[#070B12] px-3 py-2 text-xs text-white placeholder:text-[#64748B] focus:border-[#60A5FA] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={feedbackSaving}
            className="btn-black-shadow rounded-lg border border-[#F59E0B]/55 bg-[#D97706] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F59E0B] disabled:opacity-60"
          >
            {feedbackSaving ? 'Saving...' : 'Submit Feedback'}
          </button>
        </form>
      )}

      <div className="no-print mt-8 flex flex-wrap items-center gap-3">
        {onScanAnother && (
          <button
            type="button"
            onClick={onScanAnother}
            className="btn-black-shadow inline-flex items-center gap-2 rounded-xl border border-[#60A5FA]/50 bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B82F6]"
          >
            <RotateCcw className="h-4 w-4" />
            Scan Another URL
          </button>
        )}
        <button
          type="button"
          onClick={handlePrintPdf}
          className="btn-black-shadow inline-flex items-center gap-2 rounded-xl border border-[#3B82F6]/30 bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-[#CBD5E1] hover:border-[#60A5FA]/60 hover:text-white"
        >
          <Printer className="h-4 w-4 text-[#60A5FA]" />
          Print / PDF Report
        </button>
        {!isOfflineScan && (
          <button
            type="button"
            onClick={() => setFeedbackOpen((v) => !v)}
            className="btn-black-shadow inline-flex items-center gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#1B160C] px-4 py-2.5 text-sm font-medium text-[#FDE68A] hover:border-[#F59E0B]/65 hover:text-white"
          >
            <Flag className="h-4 w-4" />
            Report Wrong Prediction
          </button>
        )}
        {onViewHistory && (
          <button
            type="button"
            onClick={onViewHistory}
            className="btn-black-shadow inline-flex items-center gap-2 rounded-xl border border-[#3B82F6]/25 bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-[#CBD5E1] hover:border-[#60A5FA]/50 hover:text-white"
          >
            View Scan History
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </article>
  );
}
