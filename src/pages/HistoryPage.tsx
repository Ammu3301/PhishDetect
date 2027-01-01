import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Loader2,
  RotateCw,
  ScanSearch,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { PageRoute, ScanRecord } from '../../shared/types.ts';
import { PredictionResultCard } from '../components/PredictionResultCard.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import {
  translatePredictionLabel,
  translateRiskLevel,
} from '../i18n/indicatorTranslations.ts';
import { api, ApiError } from '../services/api.ts';

interface HistoryPageProps {
  refreshToken: number;
  onScanDeleted: () => void;
  onNavigate: (page: PageRoute) => void;
}

type SortKey = 'scannedAt' | 'phishingProbability' | 'url' | 'prediction';

const PAGE_SIZE = 10;

export function HistoryPage({ refreshToken, onScanDeleted, onNavigate }: HistoryPageProps) {
  const { t, language } = useLanguage();
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [predictionFilter, setPredictionFilter] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');
  const [sortKey, setSortKey] = useState<SortKey>('scannedAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [selectedScan, setSelectedScan] = useState<ScanRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Bulk delete & re-scan state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [rescanningId, setRescanningId] = useState<string | null>(null);

  const loadScans = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getScans({
        search: search.trim() || undefined,
        prediction: predictionFilter,
        riskLevel: riskFilter,
      });
      setScans(res.scans);
      setSelectedIds(new Set());
      setConfirmBulkDelete(false);
      setPage(1);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load scan history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadScans();
    }, 150);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, predictionFilter, riskFilter, refreshToken]);

  const sortedScans = useMemo(() => {
    const copy = [...scans];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'scannedAt') {
        cmp = new Date(a.scannedAt).getTime() - new Date(b.scannedAt).getTime();
      } else if (sortKey === 'phishingProbability') {
        cmp = a.phishingProbability - b.phishingProbability;
      } else if (sortKey === 'url') {
        cmp = a.url.localeCompare(b.url);
      } else {
        cmp = a.prediction.localeCompare(b.prediction);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [scans, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedScans.length / PAGE_SIZE));
  const pagedScans = sortedScans.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const allPageSelected =
    pagedScans.length > 0 && pagedScans.every((item) => selectedIds.has(item.id));

  const toggleSelectAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        for (const item of pagedScans) next.delete(item.id);
      } else {
        for (const item of pagedScans) next.add(item.id);
      }
      return next;
    });
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'url' ? 'asc' : 'desc');
    }
  };

  const handleViewDetails = async (id: string) => {
    try {
      const detail = await api.getScanById(id);
      setSelectedScan(detail);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load scan details.');
    }
  };

  const handleRescan = async (scan: ScanRecord) => {
    setRescanningId(scan.id);
    setError(null);
    setNotice(null);
    try {
      const fresh = await api.scanUrl(scan.url, true);
      setScans((prev) => [fresh, ...prev]);
      setSelectedScan(fresh);
      setNotice(`Re-scanned ${scan.domain} with the latest model and passive DNS/TLS check.`);
      onScanDeleted(); // refresh dashboard stats
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to re-scan this URL.');
    } finally {
      setRescanningId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteScan(id);
      setScans((prev) => prev.filter((item) => item.id !== id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setConfirmDeleteId(null);
      if (selectedScan?.id === id) setSelectedScan(null);
      onScanDeleted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to delete scan record.');
    }
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBulkDeleting(true);
    setError(null);
    try {
      const res = await api.bulkDeleteScans(ids);
      setScans((prev) => prev.filter((item) => !selectedIds.has(item.id)));
      setSelectedIds(new Set());
      setConfirmBulkDelete(false);
      if (selectedScan && ids.includes(selectedScan.id)) {
        setSelectedScan(null);
      }
      setNotice(`Deleted ${res.deletedCount} selected scan record${res.deletedCount === 1 ? '' : 's'}.`);
      onScanDeleted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to delete selected scan records.');
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['URL', 'Prediction', 'Risk Category', 'Model Score (%)', 'Model Version', 'Scanned At'];
    const escapeCell = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const rows = sortedScans.map((s) => [
      escapeCell(s.url),
      escapeCell(s.prediction),
      escapeCell(s.riskLevel),
      String(Math.round(s.phishingProbability * 100)),
      escapeCell(s.modelVersion),
      escapeCell(s.scannedAt),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const objectUrl = URL.createObjectURL(blob);
    link.href = objectUrl;
    link.download = `phishdetect-scan-history-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#60A5FA]">{t.history.kicker}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
            {t.history.heading}
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">{t.history.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.size > 0 &&
            (confirmBulkDelete ? (
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#EF4444]/55 bg-[#230D10] px-3 py-2 text-xs">
                <span className="text-[#FCA5A5]">Delete {selectedIds.size}?</span>
                <button
                  type="button"
                  disabled={bulkDeleting}
                  onClick={() => void handleBulkDelete()}
                  className="font-semibold text-[#F87171] hover:underline disabled:opacity-50"
                >
                  {bulkDeleting ? 'Deleting...' : 'Confirm'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(false)}
                  className="text-[#CBD5E1] hover:text-white"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(true)}
                className="btn-black-shadow inline-flex items-center gap-2 rounded-xl border border-[#EF4444]/55 bg-[#DC2626] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#EF4444]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Selected ({selectedIds.size})
              </button>
            ))}

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={sortedScans.length === 0}
            className="btn-black-shadow inline-flex items-center gap-2 rounded-xl border border-[#3B82F6]/28 bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white hover:border-[#60A5FA]/55 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5 text-[#60A5FA]" />
            {t.history.exportCsv}
          </button>
        </div>
      </div>

      <div className="no-print glass-panel mt-7 flex flex-col gap-3 rounded-2xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.history.searchPlaceholder}
            className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by prediction"
            value={predictionFilter}
            onChange={(e) => setPredictionFilter(e.target.value)}
            className="rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3.5 py-2.5 text-xs font-medium text-[#CBD5E1] focus:border-[#3B82F6] focus:outline-none"
          >
            <option value="all">All predictions</option>
            <option value="Potentially Legitimate">
              {translatePredictionLabel(language, 'Potentially Legitimate')}
            </option>
            <option value="Potentially Phishing">
              {translatePredictionLabel(language, 'Potentially Phishing')}
            </option>
          </select>

          <select
            aria-label="Filter by risk category"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3.5 py-2.5 text-xs font-medium text-[#CBD5E1] focus:border-[#3B82F6] focus:outline-none"
          >
            <option value="all">All risk levels</option>
            <option value="Low Risk">{translateRiskLevel(language, 'Low Risk')}</option>
            <option value="Moderate Risk">{translateRiskLevel(language, 'Moderate Risk')}</option>
            <option value="High Risk">{translateRiskLevel(language, 'High Risk')}</option>
          </select>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="no-print mt-5 flex items-center justify-between gap-2.5 rounded-xl border border-[#16A34A]/50 bg-[#16A34A]/15 px-4 py-3 text-sm text-[#86EFAC]"
        >
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notice">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="no-print mt-5 flex items-center gap-2.5 rounded-xl border border-[#EF4444]/50 bg-[#DC2626]/15 px-4 py-3 text-sm text-[#FCA5A5]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="no-print glass-panel mt-5 overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-left text-sm">
            <thead className="border-b border-[#3B82F6]/20 bg-[#0A0F1A] text-xs font-medium text-[#94A3B8]">
              <tr>
                <th className="w-10 px-4 py-3.5">
                  <input
                    type="checkbox"
                    aria-label="Select all rows on this page"
                    checked={allPageSelected}
                    onChange={toggleSelectAllOnPage}
                    className="h-4 w-4 rounded border-[#3B82F6]/40 bg-[#070B12] accent-[#2563EB]"
                  />
                </th>
                <th className="px-4 py-3.5">#</th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => toggleSort('url')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    URL <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => toggleSort('prediction')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Prediction <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3.5">Risk Category</th>
                <th className="px-4 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('phishingProbability')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Score <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => toggleSort('scannedAt')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Scan Date <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="border-b border-[#3B82F6]/10">
                    <td colSpan={8} className="px-4 py-4">
                      <div className="h-4 w-full animate-pulse rounded bg-[#17233A]" />
                    </td>
                  </tr>
                ))
              ) : pagedScans.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <ScanSearch className="mx-auto h-9 w-9 text-[#3B82F6]" />
                    <p className="mt-3 text-base font-medium text-white">No scan records found</p>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      {search || predictionFilter !== 'all' || riskFilter !== 'all'
                        ? 'Try clearing your search or filters.'
                        : 'Screen your first URL to start building your history log.'}
                    </p>
                    {!search && predictionFilter === 'all' && riskFilter === 'all' && (
                      <button
                        type="button"
                        onClick={() => onNavigate('scanner')}
                        className="btn-black-shadow mt-4 rounded-xl border border-[#60A5FA]/55 bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#3B82F6]"
                      >
                        Go to URL Scanner
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                pagedScans.map((scan, idx) => {
                  const isPhish = scan.prediction === 'Potentially Phishing';
                  const serial = (page - 1) * PAGE_SIZE + idx + 1;
                  const checked = selectedIds.has(scan.id);
                  return (
                    <tr
                      key={scan.id}
                      className={`border-b border-[#3B82F6]/10 transition-colors hover:bg-[#17233A]/50 ${
                        checked ? 'bg-[#172542]/45' : ''
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          aria-label={`Select scan for ${scan.domain}`}
                          checked={checked}
                          onChange={() => toggleSelectOne(scan.id)}
                          className="h-4 w-4 rounded border-[#3B82F6]/40 bg-[#070B12] accent-[#2563EB]"
                        />
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#94A3B8] tabular-nums">
                        {serial}
                      </td>
                      <td className="max-w-[260px] truncate px-4 py-3.5 font-mono text-xs text-white">
                        {scan.url}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            isPhish ? 'text-[#F87171]' : 'text-[#4ADE80]'
                          }`}
                        >
                          {isPhish ? (
                            <ShieldAlert className="h-3.5 w-3.5" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          )}
                          {translatePredictionLabel(language, scan.prediction)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#CBD5E1] whitespace-nowrap">
                        {translateRiskLevel(language, scan.riskLevel)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-white tabular-nums">
                        {Math.round(scan.phishingProbability * 100)}%
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#94A3B8] whitespace-nowrap tabular-nums">
                        {new Date(scan.scannedAt).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {confirmDeleteId === scan.id ? (
                          <div className="inline-flex items-center gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => handleDelete(scan.id)}
                              className="font-semibold text-[#F87171] hover:underline"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-[#94A3B8] hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              disabled={rescanningId === scan.id}
                              onClick={() => void handleRescan(scan)}
                              title="Re-scan URL"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#CBD5E1] hover:text-white disabled:opacity-50"
                            >
                              {rescanningId === scan.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#60A5FA]" />
                              ) : (
                                <RotateCw className="h-3.5 w-3.5 text-[#60A5FA]" />
                              )}
                              Re-scan
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleViewDetails(scan.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Details
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete scan for ${scan.domain}`}
                              onClick={() => setConfirmDeleteId(scan.id)}
                              className="text-[#94A3B8] hover:text-[#F87171]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {sortedScans.length > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-[#3B82F6]/15 px-4 py-3 text-xs text-[#94A3B8]">
            <span className="tabular-nums">
              Showing {(page - 1) * PAGE_SIZE + 1}–
              {Math.min(page * PAGE_SIZE, sortedScans.length)} of {sortedScans.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#3B82F6]/25 bg-[#070B12] px-2.5 py-1.5 text-white hover:border-[#60A5FA]/50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <span className="font-mono tabular-nums">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#3B82F6]/25 bg-[#070B12] px-2.5 py-1.5 text-white hover:border-[#60A5FA]/50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {selectedScan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Scan details"
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm sm:p-8"
          onClick={() => setSelectedScan(null)}
        >
          <div className="relative w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              aria-label="Close scan details"
              onClick={() => setSelectedScan(null)}
              className="no-print btn-black-shadow absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-[#3B82F6]/30 bg-[#0F172A] text-[#CBD5E1] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <PredictionResultCard record={selectedScan} />
          </div>
        </div>
      )}
    </section>
  );
}
