import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Eye,
  RefreshCw,
  ScanSearch,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { DashboardStats, ModelMetrics, PageRoute, ScanRecord } from '../../shared/types.ts';
import { PredictionResultCard } from '../components/PredictionResultCard.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface DashboardPageProps {
  stats: DashboardStats | null;
  modelMetrics: ModelMetrics | null;
  loading: boolean;
  onRefresh: () => void;
  onNavigate: (page: PageRoute) => void;
}

export function DashboardPage({
  stats,
  modelMetrics,
  loading,
  onRefresh,
  onNavigate,
}: DashboardPageProps) {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [filterPrediction, setFilterPrediction] = useState<'all' | 'Potentially Phishing' | 'Potentially Legitimate'>('all');
  const [selectedScan, setSelectedScan] = useState<ScanRecord | null>(null);

  const totalScans = stats?.totalScans ?? 0;
  const phishingCount = stats?.phishingCount ?? 0;
  const legitimateCount = stats?.legitimateCount ?? 0;
  const phishingShare = totalScans > 0 ? ((phishingCount / totalScans) * 100).toFixed(1) : '0.0';

  const pieData = useMemo(
    () => [
      { name: 'Potentially Legitimate', value: legitimateCount, color: '#16A34A' },
      { name: 'Potentially Phishing', value: phishingCount, color: '#EF4444' },
    ],
    [legitimateCount, phishingCount]
  );

  const riskBarData = useMemo(
    () => [
      { name: 'Low Risk', count: stats?.lowRiskCount ?? 0, fill: '#16A34A' },
      { name: 'Moderate Risk', count: stats?.moderateRiskCount ?? 0, fill: '#F59E0B' },
      { name: 'High Risk', count: stats?.highRiskCount ?? 0, fill: '#EF4444' },
    ],
    [stats]
  );

  const topFeatures = useMemo(
    () =>
      (modelMetrics?.featureImportance ?? []).slice(0, 7).map((item) => ({
        name: item.label,
        importance: Number((item.importance * 100).toFixed(1)),
      })),
    [modelMetrics]
  );

  const filteredRecent = useMemo(() => {
    const list = stats?.recentScans ?? [];
    return list.filter((item) => {
      if (filterPrediction !== 'all' && item.prediction !== filterPrediction) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return item.url.toLowerCase().includes(q) || item.domain.toLowerCase().includes(q);
      }
      return true;
    });
  }, [stats, search, filterPrediction]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#60A5FA]">{t.dashboard.kicker}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
            {t.dashboard.heading}
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">{t.dashboard.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="btn-black-shadow inline-flex items-center gap-1.5 rounded-xl border border-[#3B82F6]/25 bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#60A5FA]/50 hover:text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {t.dashboard.refresh}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            className="btn-black-shadow inline-flex items-center gap-1.5 rounded-xl border border-[#60A5FA]/55 bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#3B82F6]"
          >
            <ScanSearch className="h-3.5 w-3.5" />
            {t.dashboard.newScan}
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="glass-panel rounded-2xl p-6">
          <p className="text-sm text-[#94A3B8]">{t.stats.totalScanned}</p>
          <p className="mt-3 font-mono text-3xl font-semibold text-[#60A5FA] tabular-nums">
            {totalScans}
          </p>
        </article>
        <article className="glass-panel rounded-2xl p-6">
          <p className="text-sm text-[#94A3B8]">{t.stats.phishingDetected}</p>
          <p className="mt-3 font-mono text-3xl font-semibold text-[#F87171] tabular-nums">
            {phishingCount}
          </p>
        </article>
        <article className="glass-panel rounded-2xl p-6">
          <p className="text-sm text-[#94A3B8]">{t.stats.legitimate}</p>
          <p className="mt-3 font-mono text-3xl font-semibold text-[#4ADE80] tabular-nums">
            {legitimateCount}
          </p>
        </article>
        <article className="glass-panel rounded-2xl p-6">
          <p className="text-sm text-[#94A3B8]">Phishing Share</p>
          <p className="mt-3 font-mono text-3xl font-semibold text-[#FBBF24] tabular-nums">
            {phishingShare}%
          </p>
        </article>
      </div>

      {totalScans === 0 ? (
        <div className="glass-panel mt-8 rounded-2xl p-10 text-center">
          <ScanSearch className="mx-auto h-10 w-10 text-[#3B82F6]" />
          <h2 className="mt-4 text-xl font-semibold text-white">{t.dashboard.noScansTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#94A3B8]">{t.dashboard.noScansDesc}</p>
          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            className="btn-black-shadow mt-6 inline-flex items-center gap-2 rounded-xl border border-[#60A5FA]/55 bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3B82F6]"
          >
            {t.dashboard.firstScanBtn}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <article className="glass-panel rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-white">Prediction Distribution</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Share of legitimate vs. potentially phishing outcomes.
            </p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={62}
                    outerRadius={95}
                    paddingAngle={3}
                    stroke="#070B12"
                    strokeWidth={2}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0C121E',
                      borderColor: 'rgba(59,130,246,0.4)',
                      borderRadius: '10px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    wrapperStyle={{ fontSize: '12px', color: '#CBD5E1' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </article>

          <article className="glass-panel rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-white">Scan Volume by Risk Category</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Counts grouped by Low, Moderate, and High model risk bands.
            </p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={riskBarData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(59,130,246,0.14)" strokeDasharray="3 3" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={12} />
                  <Tooltip
                    cursor={{ fill: 'rgba(59,130,246,0.08)' }}
                    contentStyle={{
                      backgroundColor: '#0C121E',
                      borderColor: 'rgba(59,130,246,0.4)',
                      borderRadius: '10px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Scans" radius={[6, 6, 0, 0]} maxBarSize={64}>
                    {riskBarData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>
        </div>
      )}

      {topFeatures.length > 0 && (
        <article className="glass-panel mt-6 rounded-2xl p-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Top Random Forest Feature Importances
              </h2>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Computed from Gini impurity reduction during training ({modelMetrics?.datasetSize}{' '}
                labelled URLs · {modelMetrics?.numTrees} trees).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD]"
            >
              View full evaluation metrics
            </button>
          </div>
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topFeatures}
                layout="vertical"
                margin={{ top: 0, right: 20, left: 24, bottom: 0 }}
              >
                <CartesianGrid stroke="rgba(59,130,246,0.12)" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" unit="%" stroke="#94A3B8" fontSize={12} />
                <YAxis type="category" dataKey="name" width={145} stroke="#CBD5E1" fontSize={12} />
                <Tooltip
                  formatter={(value) => [`${value}%`, 'Importance']}
                  cursor={{ fill: 'rgba(59,130,246,0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0C121E',
                    borderColor: 'rgba(59,130,246,0.4)',
                    borderRadius: '10px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="importance" fill="#3B82F6" radius={[0, 6, 6, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      )}

      {totalScans > 0 && (
        <article className="glass-panel mt-6 rounded-2xl p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Recent Scans</h2>
              <p className="text-xs text-[#94A3B8]">Latest URLs analyzed in your account.</p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter URL..."
                  className="w-full rounded-lg border border-[#3B82F6]/25 bg-[#070B12] py-2 pl-9 pr-3 text-xs text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none sm:w-52"
                />
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-[#3B82F6]/20 bg-[#070B12] p-1">
                {(['all', 'Potentially Legitimate', 'Potentially Phishing'] as const).map(
                  (opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setFilterPrediction(opt)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                        filterPrediction === opt
                          ? 'bg-[#2563EB] text-white'
                          : 'text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      {opt === 'all'
                        ? 'All'
                        : opt === 'Potentially Legitimate'
                          ? 'Legitimate'
                          : 'Phishing'}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#3B82F6]/20 text-xs font-medium text-[#94A3B8]">
                  <th className="py-2.5 pr-4">URL</th>
                  <th className="py-2.5 pr-4">Prediction</th>
                  <th className="py-2.5 pr-4">Risk</th>
                  <th className="py-2.5 pr-4 text-right">Score</th>
                  <th className="py-2.5 pr-4">Scanned</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecent.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-[#94A3B8]">
                      No recent scans match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredRecent.map((scan) => {
                    const isPhish = scan.prediction === 'Potentially Phishing';
                    return (
                      <tr
                        key={scan.id}
                        className="border-b border-[#3B82F6]/10 transition-colors hover:bg-[#17233A]/50"
                      >
                        <td className="max-w-[260px] truncate py-3 pr-4 font-mono text-xs text-white">
                          {scan.url}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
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
                            {scan.prediction}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#CBD5E1] whitespace-nowrap">
                          {scan.riskLevel}
                        </td>
                        <td className="py-3 pr-4 text-right font-mono text-xs text-white tabular-nums">
                          {Math.round(scan.phishingProbability * 100)}%
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-[#94A3B8] whitespace-nowrap tabular-nums">
                          {new Date(scan.scannedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedScan(scan)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </article>
      )}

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
              className="btn-black-shadow absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-[#3B82F6]/30 bg-[#0F172A] text-[#CBD5E1] hover:text-white"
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
