import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Globe,
  Link2,
  ListChecks,
  Loader2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { BatchScanResponse, PageRoute, ScanRecord } from '../../shared/types.ts';
import { normalizeAndValidateUrl } from '../../shared/urlFeatures.ts';
import { PredictionResultCard } from '../components/PredictionResultCard.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { translatePredictionLabel } from '../i18n/indicatorTranslations.ts';
import { api, ApiError } from '../services/api.ts';
import { runOfflineBatchScan, runOfflineUrlScan } from '../services/offlineScanner.ts';

interface ScannerPageProps {
  onScanCompleted: (record: ScanRecord) => void;
  onNavigate?: (page: PageRoute) => void;
  offlineOnly?: boolean;
}

const EXAMPLE_URLS = [
  { label: 'Legitimate example', url: 'https://www.wikipedia.org/wiki/Phishing' },
  {
    label: 'Suspicious keyword pattern',
    url: 'http://secure-login-verify-bank.account-update.xyz/login?id=8923',
  },
  { label: 'Raw IP host pattern', url: 'http://192.168.1.45/paypal/signin/confirm.php' },
];

export function ScannerPage({ onScanCompleted, onNavigate, offlineOnly = false }: ScannerPageProps) {
  const { t, language } = useLanguage();
  const [scanMode, setScanMode] = useState<'single' | 'batch'>('single');

  // Single URL state
  const [urlInput, setUrlInput] = useState('');
  const [includeThreatIntel, setIncludeThreatIntel] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanRecord | null>(null);

  // Batch scan state
  const [batchText, setBatchText] = useState('');
  const [batchThreatIntel, setBatchThreatIntel] = useState(false);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [batchResult, setBatchResult] = useState<BatchScanResponse | null>(null);
  const [selectedBatchRecord, setSelectedBatchRecord] = useState<ScanRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSingleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const validation = normalizeAndValidateUrl(urlInput);
    if (!validation.valid) {
      setError(validation.error ?? 'Please enter a valid URL.');
      return;
    }

    setLoading(true);
    try {
      if (offlineOnly || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        const offlineRecord = runOfflineUrlScan(urlInput.trim());
        setResult(offlineRecord);
        onScanCompleted(offlineRecord);
      } else {
        const record = await api.scanUrl(urlInput.trim(), includeThreatIntel);
        setResult(record);
        onScanCompleted(record);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        try {
          const offlineRecord = runOfflineUrlScan(urlInput.trim());
          setResult(offlineRecord);
          onScanCompleted(offlineRecord);
          return;
        } catch (offErr) {
          setError(offErr instanceof Error ? offErr.message : 'Unable to analyze URL offline.');
          return;
        }
      }
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unable to analyze this URL right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBatchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBatchError(null);
    setSelectedBatchRecord(null);

    const urls = batchText
      .split(/[\r\n,;]+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith('#'));

    if (urls.length === 0) {
      setBatchError('Please paste at least one URL (one per line) or upload a .txt / .csv file.');
      return;
    }

    setBatchLoading(true);
    try {
      const res =
        offlineOnly || (typeof navigator !== 'undefined' && !navigator.onLine)
          ? runOfflineBatchScan(urls.slice(0, 25))
          : await api.batchScan(urls.slice(0, 25), batchThreatIntel);
      setBatchResult(res);
      const firstValid = res.results.find((r) => r.record)?.record;
      if (firstValid) {
        onScanCompleted(firstValid);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        const fallback = runOfflineBatchScan(urls.slice(0, 25));
        setBatchResult(fallback);
        const firstValid = fallback.results.find((r) => r.record)?.record;
        if (firstValid) onScanCompleted(firstValid);
        return;
      }
      setBatchError(err instanceof ApiError ? err.message : 'Unable to run batch scan.');
    } finally {
      setBatchLoading(false);
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) {
      setBatchError('File is too large. Please upload a .txt or .csv file under 200 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const lines = content
        .split(/\r?\n/)
        .map((line) => line.split(',')[0]?.trim().replace(/^["']|["']$/g, '') ?? '')
        .filter((line) => line.length > 0 && line.toLowerCase() !== 'url');
      setBatchText(lines.slice(0, 25).join('\n'));
      setBatchError(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetSingle = () => {
    setResult(null);
    setUrlInput('');
    setError(null);
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="no-print mb-8 text-center">
        <p className="text-sm font-medium text-[#60A5FA]">{t.scanner.kicker}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {t.scanner.heading}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-[#CBD5E1]">{t.scanner.subtitle}</p>

        {/* Single vs Batch Mode Buttons */}
        <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#3B82F6]/20 bg-[#070B12] p-1.5">
          <button
            type="button"
            onClick={() => setScanMode('single')}
            className={`btn-black-shadow inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
              scanMode === 'single'
                ? 'border-[#60A5FA]/70 bg-[#2563EB] text-white'
                : 'border-transparent bg-transparent text-[#CBD5E1] hover:text-white'
            }`}
          >
            <Link2 className="h-4 w-4" />
            Single URL
          </button>
          <button
            type="button"
            onClick={() => setScanMode('batch')}
            className={`btn-black-shadow inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
              scanMode === 'batch'
                ? 'border-[#60A5FA]/70 bg-[#2563EB] text-white'
                : 'border-transparent bg-transparent text-[#CBD5E1] hover:text-white'
            }`}
          >
            <ListChecks className="h-4 w-4" />
            Batch Scan (up to 25)
          </button>
        </div>
      </div>

      {scanMode === 'single' ? (
        <>
          <div className="no-print glass-panel rounded-2xl p-6 shadow-[0_22px_54px_rgba(0,0,0,0.78)] sm:p-8">
            <form onSubmit={handleSingleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="url-scanner-input"
                  className="mb-2 block text-sm font-medium text-[#CBD5E1]"
                >
                  {t.scanner.inputLabel}
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Link2 className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#60A5FA]" />
                    <input
                      id="url-scanner-input"
                      type="text"
                      inputMode="url"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={urlInput}
                      onChange={(e) => {
                        setUrlInput(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="https://www.example.com"
                      className="w-full rounded-xl border border-[#3B82F6]/28 bg-[#070B12] py-3.5 pl-12 pr-11 font-mono text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                    />
                    {urlInput && (
                      <button
                        type="button"
                        aria-label="Clear URL input"
                        onClick={() => {
                          setUrlInput('');
                          setError(null);
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#94A3B8] hover:bg-[#172542] hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-black-shadow inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#60A5FA]/60 bg-[#2563EB] px-7 py-3.5 text-sm font-semibold text-white whitespace-nowrap hover:bg-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t.scanner.analyzing}
                      </>
                    ) : (
                      <>
                        <Shield className="h-4 w-4" />
                        {t.scanner.scanBtn}
                      </>
                    )}
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#CBD5E1]">
                <input
                  type="checkbox"
                  checked={includeThreatIntel}
                  onChange={(e) => setIncludeThreatIntel(e.target.checked)}
                  className="h-4 w-4 rounded border-[#3B82F6]/40 bg-[#070B12] accent-[#2563EB]"
                />
                <Globe className="h-3.5 w-3.5 text-[#60A5FA]" />
                <span>Include passive DNS &amp; TLS certificate check (never opens the website)</span>
              </label>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#EF4444]/50 bg-[#DC2626]/15 px-4 py-3 text-sm text-[#FCA5A5]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </form>

            <div className="mt-6 border-t border-[#3B82F6]/15 pt-5">
              <p className="text-xs font-medium text-[#94A3B8]">{t.scanner.tryExample}</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {EXAMPLE_URLS.map((item) => (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => {
                      setUrlInput(item.url);
                      setError(null);
                    }}
                    className="btn-black-shadow rounded-lg border border-[#3B82F6]/22 bg-[#0F172A] px-3.5 py-2 text-left text-xs text-[#CBD5E1] hover:border-[#60A5FA]/55 hover:text-white"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading && (
            <div
              role="status"
              className="glass-panel mt-8 flex items-center justify-center gap-3 rounded-2xl p-8 text-sm text-[#CBD5E1]"
            >
              <Loader2 className="h-5 w-5 animate-spin text-[#3B82F6]" />
              {t.scanner.analyzing}
            </div>
          )}

          {!loading && result && (
            <div className="mt-8">
              <PredictionResultCard
                record={result}
                onScanAnother={handleResetSingle}
                onViewHistory={onNavigate ? () => onNavigate('history') : undefined}
              />
            </div>
          )}
        </>
      ) : (
        <>
          <div className="no-print glass-panel rounded-2xl p-6 shadow-[0_22px_54px_rgba(0,0,0,0.78)] sm:p-8">
            <form onSubmit={handleBatchSubmit} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label
                  htmlFor="batch-url-input"
                  className="text-sm font-medium text-[#CBD5E1]"
                >
                  Paste up to 25 URLs (one per line)
                </label>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-black-shadow inline-flex items-center gap-1.5 rounded-lg border border-[#3B82F6]/30 bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#60A5FA]/60 hover:text-white"
                  >
                    <FileUp className="h-3.5 w-3.5 text-[#60A5FA]" />
                    Upload .txt / .csv
                  </button>
                </div>
              </div>

              <textarea
                id="batch-url-input"
                rows={7}
                value={batchText}
                onChange={(e) => {
                  setBatchText(e.target.value);
                  if (batchError) setBatchError(null);
                }}
                placeholder={
                  'https://www.wikipedia.org/wiki/Phishing\nhttp://secure-login-verify-bank.account-update.xyz/login\nhttp://192.168.1.45/paypal/signin/confirm.php'
                }
                className="w-full resize-y rounded-xl border border-[#3B82F6]/28 bg-[#070B12] p-4 font-mono text-xs leading-relaxed text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={batchThreatIntel}
                    onChange={(e) => setBatchThreatIntel(e.target.checked)}
                    className="h-4 w-4 rounded border-[#3B82F6]/40 bg-[#070B12] accent-[#2563EB]"
                  />
                  <span>Also run passive DNS/TLS check (slower for large lists)</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBatchText('');
                      setBatchResult(null);
                      setSelectedBatchRecord(null);
                      setBatchError(null);
                    }}
                    className="btn-black-shadow rounded-xl border border-[#3B82F6]/25 bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-[#CBD5E1] hover:text-white"
                  >
                    Clear
                  </button>
                  <button
                    type="submit"
                    disabled={batchLoading}
                    className="btn-black-shadow inline-flex items-center gap-2 rounded-xl border border-[#60A5FA]/60 bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#3B82F6] disabled:opacity-60"
                  >
                    {batchLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Scanning batch...
                      </>
                    ) : (
                      <>
                        <ListChecks className="h-4 w-4" />
                        Scan All URLs
                      </>
                    )}
                  </button>
                </div>
              </div>

              {batchError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#EF4444]/50 bg-[#DC2626]/15 px-4 py-3 text-sm text-[#FCA5A5]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{batchError}</span>
                </div>
              )}
            </form>
          </div>

          {batchResult && (
            <div className="no-print mt-8 space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="glass-panel rounded-xl p-4">
                  <p className="text-xs text-[#94A3B8]">Total Submitted</p>
                  <p className="mt-1 font-[Outfit] text-2xl font-bold text-white">
                    {batchResult.total}
                  </p>
                </div>
                <div className="glass-panel rounded-xl border-[#EF4444]/30 p-4">
                  <p className="text-xs text-[#FCA5A5]">Potentially Phishing</p>
                  <p className="mt-1 font-[Outfit] text-2xl font-bold text-[#F87171]">
                    {batchResult.phishingCount}
                  </p>
                </div>
                <div className="glass-panel rounded-xl border-[#16A34A]/30 p-4">
                  <p className="text-xs text-[#86EFAC]">Potentially Legitimate</p>
                  <p className="mt-1 font-[Outfit] text-2xl font-bold text-[#4ADE80]">
                    {batchResult.legitimateCount}
                  </p>
                </div>
                <div className="glass-panel rounded-xl border-[#F59E0B]/30 p-4">
                  <p className="text-xs text-[#FDE68A]">Invalid / Skipped</p>
                  <p className="mt-1 font-[Outfit] text-2xl font-bold text-[#FBBF24]">
                    {batchResult.invalidCount}
                  </p>
                </div>
              </div>

              <div className="glass-panel overflow-x-auto rounded-2xl border border-[#3B82F6]/20">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="border-b border-[#3B82F6]/20 bg-[#0A0F1A] text-xs uppercase text-[#94A3B8]">
                    <tr>
                      <th className="px-4 py-3">URL</th>
                      <th className="px-4 py-3">Result</th>
                      <th className="px-4 py-3">Score</th>
                      <th className="px-4 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3B82F6]/12">
                    {batchResult.results.map((item, idx) => {
                      const rec = item.record;
                      const isPhish = rec?.prediction === 'Potentially Phishing';
                      return (
                        <tr key={`${item.inputUrl}-${idx}`} className="hover:bg-[#101A2E]/60">
                          <td className="max-w-xs truncate px-4 py-3 font-mono text-xs text-white">
                            {item.inputUrl}
                          </td>
                          <td className="px-4 py-3">
                            {rec ? (
                              <span
                                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                  isPhish ? 'text-[#F87171]' : 'text-[#4ADE80]'
                                }`}
                              >
                                {isPhish ? (
                                  <ShieldAlert className="h-3.5 w-3.5" />
                                ) : (
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                )}
                                {translatePredictionLabel(language, rec.prediction)}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs text-[#FBBF24]">
                                <AlertCircle className="h-3.5 w-3.5" />
                                {item.error ?? 'Invalid'}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-[#CBD5E1] tabular-nums">
                            {rec ? `${Math.round(rec.phishingProbability * 100)}%` : '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {rec ? (
                              <button
                                type="button"
                                onClick={() => setSelectedBatchRecord(rec)}
                                className="btn-black-shadow rounded-lg border border-[#3B82F6]/30 bg-[#0F172A] px-3 py-1 text-xs font-semibold text-[#60A5FA] hover:text-white"
                              >
                                Inspect
                              </button>
                            ) : (
                              <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-[#475569] opacity-0" />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {selectedBatchRecord && (
            <div className="mt-8">
              <PredictionResultCard
                record={selectedBatchRecord}
                onViewHistory={onNavigate ? () => onNavigate('history') : undefined}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}
