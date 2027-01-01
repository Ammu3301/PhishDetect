import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  History,
  Link2,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { DashboardStats, PageRoute } from '../../shared/types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface HomePageProps {
  stats: DashboardStats | null;
  onNavigate: (page: PageRoute) => void;
}

interface CapabilityDetail {
  id: string;
  icon: typeof Cpu;
  title: string;
  description: string;
  howItWorks: string;
  highlights: string[];
  actionLabel: string;
  targetPage: PageRoute;
  accent: 'blue' | 'red';
}

function useAnimatedCount(target: number, durationMs = 550): number {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const startVal = display;
    const delta = target - startVal;
    if (delta === 0) return;

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + delta * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}

const CAPABILITIES: CapabilityDetail[] = [
  {
    id: 'ai-detection',
    icon: Cpu,
    title: 'AI-Powered Detection',
    description:
      'Classifies URLs with a trained Random Forest decision-tree ensemble instead of brittle blocklists alone.',
    howItWorks:
      'A trained ensemble of 45 Gini-impurity decision trees votes on each submitted URL vector. Combining multiple trees reduces overfitting and helps generalize to newly registered phishing links that do not appear in static blacklists yet.',
    highlights: [
      'Trained on 606 balanced labelled legitimate and phishing URLs',
      'Evaluated on a stratified 80/20 held-out test split',
      'Produces deterministic, repeatable probabilities — never random guesses',
      'Mirror Python scikit-learn pipeline included in ml_service/',
    ],
    actionLabel: 'Inspect Model Metrics',
    targetPage: 'about',
    accent: 'blue',
  },
  {
    id: 'feature-analysis',
    icon: Link2,
    title: 'URL Feature Analysis',
    description:
      'Inspects 21 lexical and structural signals including length, subdomains, entropy, Punycode, and HTTPS usage.',
    howItWorks:
      'Before any prediction is made, PhishDetect parses the URL string strictly as text using URL normalization and lexical extractors. The exact same 21-feature vector is used during training and live screening.',
    highlights: [
      'Checks raw IP address hosts, @ symbols, and non-standard ports',
      'Counts dots, subdomains, hyphens, digits, slashes, and special characters',
      'Detects Punycode (xn--) look-alikes and known URL shorteners',
      'Measures Shannon entropy of hostnames and security keyword matches',
    ],
    actionLabel: 'Test URL Feature Extractor',
    targetPage: 'scanner',
    accent: 'blue',
  },
  {
    id: 'realtime-prediction',
    icon: Activity,
    title: 'Real-Time Prediction',
    description:
      'Returns screening outcomes directly from the trained model without visiting or loading the target website.',
    howItWorks:
      'When you submit a link, the Express backend validates the scheme (blocking javascript:, data:, and file:), extracts lexical features, runs the pre-loaded Random Forest artifact once in memory, and responds immediately.',
    highlights: [
      'Never fetches, opens, or executes submitted websites',
      'Prevents accidental malware downloads or drive-by redirects',
      'Supports optional Python Flask microservice via ML_SERVICE_URL',
      'Classifies every URL into Low, Moderate, or High Risk bands',
    ],
    actionLabel: 'Scan a URL Now',
    targetPage: 'scanner',
    accent: 'red',
  },
  {
    id: 'scan-history',
    icon: History,
    title: 'Scan History',
    description:
      'Saves every scan in your private account history with filtering, sorting, CSV export, and full details.',
    howItWorks:
      'Every authenticated scan is persisted via the MERN backend (Mongoose/MongoDB when MONGODB_URI is configured, with a local SQLite fallback in preview). Records are scoped strictly to the signed-in user.',
    highlights: [
      'Full search by domain or URL substring',
      'Filter by prediction outcome and risk category',
      'Sort columns and paginate large history logs',
      'Export complete history as a spreadsheet-ready CSV file',
    ],
    actionLabel: 'Open Scan History',
    targetPage: 'history',
    accent: 'blue',
  },
  {
    id: 'security-awareness',
    icon: BookOpen,
    title: 'Security Awareness',
    description:
      'Highlights common phishing tactics and reminds users never to enter sensitive information on untrusted pages.',
    howItWorks:
      'Automated tools are strongest when paired with informed habits. PhishDetect surfaces plain-language reminders, the live announcement strip, and clear disclaimers on every prediction.',
    highlights: [
      'Spot brand impersonation hidden inside stacked subdomains',
      'Remember that HTTPS alone does not prove a website is legitimate',
      'Verify urgent password or banking alerts via official bookmarks',
      'Multi-language interface makes guidance accessible to more users',
    ],
    actionLabel: 'Read About Phishing',
    targetPage: 'about',
    accent: 'red',
  },
  {
    id: 'explainable-results',
    icon: Sparkles,
    title: 'Explainable Results',
    description:
      'Pairs every prediction with clear indicator explanations and a model-estimated score rather than a black box.',
    howItWorks:
      'Alongside the Random Forest verdict, PhishDetect maps the extracted feature values into readable bulleted explanations and displays the entire 21-feature breakdown so users can judge for themselves.',
    highlights: [
      'Explicitly labels scores as model estimates, not safety guarantees',
      'Highlights exact structural anomalies detected in each URL',
      'Includes global Random Forest feature importance chart on Dashboard',
      'Pairs semantic color cues with clear icons and text labels',
    ],
    actionLabel: 'View Feature Chart',
    targetPage: 'dashboard',
    accent: 'blue',
  },
];

const WORKFLOW_STEPS = [
  { num: '01', title: 'Enter URL', detail: 'Paste a web link into the scanner without opening it.' },
  { num: '02', title: 'Extract Features', detail: 'Compute 21 lexical and domain-structure attributes.' },
  { num: '03', title: 'ML Model Analysis', detail: 'Evaluate features across the Random Forest trees.' },
  { num: '04', title: 'Display Prediction', detail: 'Review risk level, score, and plain-language indicators.' },
  { num: '05', title: 'Save Scan History', detail: 'Store the result privately for future dashboard tracking.' },
];

export function HomePage({ stats, onNavigate }: HomePageProps) {
  const { t } = useLanguage();
  const [activeCapability, setActiveCapability] = useState<CapabilityDetail | null>(null);

  const totalScans = useAnimatedCount(stats?.totalScans ?? 0);
  const phishingCount = useAnimatedCount(stats?.phishingCount ?? 0);
  const legitimateCount = useAnimatedCount(stats?.legitimateCount ?? 0);
  const totalPredictions = useAnimatedCount(stats?.totalModelPredictions ?? 0);

  const statCards = [
    { label: t.stats.totalScanned, value: totalScans, icon: ScanSearch, tone: 'text-[#60A5FA]' },
    { label: t.stats.phishingDetected, value: phishingCount, icon: ShieldAlert, tone: 'text-[#F87171]' },
    { label: t.stats.legitimate, value: legitimateCount, icon: ShieldCheck, tone: 'text-[#4ADE80]' },
    { label: t.stats.totalPredictions, value: totalPredictions, icon: Cpu, tone: 'text-[#3B82F6]' },
  ];

  const scrollToFeatures = () => {
    const el = document.getElementById('features-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* Hero Section with attached glowing shield background */}
      <section className="relative flex min-h-[580px] items-center overflow-hidden border-b border-[#3B82F6]/20 lg:min-h-[640px]">
        <img
          src="/assets/aistudio/image_a4d01af6.png"
          alt="Digital cybersecurity shield glowing with circuit connections protecting web traffic"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-[74%_center]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#070B12]/96 via-[#081020]/80 to-[#081224]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#070B12] to-transparent"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-medium tracking-wide text-[#60A5FA]">{t.hero.kicker}</p>
            <h1 className="mt-3 text-4xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
              {t.hero.heading1}
            </h1>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#3B82F6] sm:text-3xl lg:text-4xl">
              {t.hero.heading2}
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
              {t.hero.description}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="btn-black-shadow inline-flex items-center gap-2 rounded-xl border border-[#60A5FA]/60 bg-[#2563EB] px-6 py-3.5 text-sm font-semibold text-white whitespace-nowrap hover:bg-[#3B82F6]"
              >
                {t.hero.startScanning}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={scrollToFeatures}
                className="btn-black-shadow inline-flex items-center gap-2 rounded-xl border border-[#3B82F6]/35 bg-[#0F172A]/90 px-6 py-3.5 text-sm font-semibold text-white whitespace-nowrap hover:border-[#60A5FA]/65 hover:bg-[#172542]"
              >
                {t.hero.exploreFeatures}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Live Database Statistics Section */}
      <section aria-labelledby="stats-heading" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="stats-heading" className="text-2xl font-semibold tracking-tight text-white">
              {t.stats.heading}
            </h2>
            <p className="mt-1 text-sm text-[#94A3B8]">{t.stats.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="btn-black-shadow inline-flex items-center gap-1.5 rounded-lg border border-[#3B82F6]/25 bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-[#93C5FD] hover:border-[#60A5FA]/55 hover:text-white"
          >
            {t.stats.openDashboard}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.label}
                className="glass-panel glass-panel-hover rounded-2xl p-6 shadow-[0_12px_30px_rgba(0,0,0,0.5)]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#CBD5E1]">{card.label}</span>
                  <Icon className={`h-5 w-5 shrink-0 ${card.tone}`} />
                </div>
                <p className={`mt-4 font-mono text-4xl font-semibold tabular-nums ${card.tone}`}>
                  {card.value}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Clickable Core Screening Capabilities Section */}
      <section
        id="features-section"
        aria-labelledby="features-heading"
        className="border-y border-[#3B82F6]/15 bg-[#0A0F1A]/85 py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 id="features-heading" className="text-3xl font-bold tracking-tight text-white">
              {t.features.heading}
            </h2>
            <p className="mt-2.5 text-base text-[#94A3B8]">{t.features.subtitle}</p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((feature) => {
              const Icon = feature.icon;
              const isRed = feature.accent === 'red';
              return (
                <button
                  key={feature.id}
                  type="button"
                  onClick={() => setActiveCapability(feature)}
                  className="glass-panel glass-panel-hover group flex h-full flex-col rounded-2xl p-6 text-left shadow-[0_12px_28px_rgba(0,0,0,0.5)] focus-visible:outline-none"
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg border ${
                      isRed
                        ? 'border-[#EF4444]/40 bg-[#DC2626]/15 text-[#F87171]'
                        : 'border-[#3B82F6]/40 bg-[#2563EB]/15 text-[#60A5FA]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-white group-hover:text-[#93C5FD]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-[#CBD5E1]">
                    {feature.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#60A5FA] transition-transform group-hover:translate-x-0.5">
                    {t.features.clickHint}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section aria-labelledby="workflow-heading" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 id="workflow-heading" className="text-3xl font-bold tracking-tight text-white">
            {t.workflow.heading}
          </h2>
          <p className="mt-2.5 text-base text-[#94A3B8]">{t.workflow.subtitle}</p>
        </div>

        <div className="relative mt-10 grid grid-cols-1 gap-5 md:grid-cols-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-10 right-10 top-7 hidden h-[1px] bg-gradient-to-r from-[#EF4444]/40 via-[#3B82F6]/70 to-[#3B82F6]/20 md:block"
          />
          {WORKFLOW_STEPS.map((step) => (
            <article
              key={step.num}
              className="glass-panel glass-panel-hover relative z-10 rounded-2xl p-5 shadow-[0_10px_24px_rgba(0,0,0,0.48)]"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#3B82F6]/50 bg-[#070B12] font-mono text-sm font-semibold text-[#60A5FA] tabular-nums">
                {step.num}
              </span>
              <h3 className="mt-4 text-base font-semibold text-white">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">{step.detail}</p>
            </article>
          ))}
        </div>

        <aside className="glass-panel mt-12 flex flex-col items-start justify-between gap-5 rounded-2xl p-6 md:flex-row md:items-center sm:p-8">
          <div className="max-w-2xl">
            <h3 className="text-lg font-semibold text-white">{t.workflow.asideTitle}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">{t.workflow.asideDesc}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            className="btn-black-shadow shrink-0 rounded-xl border border-[#60A5FA]/55 bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white whitespace-nowrap hover:bg-[#3B82F6]"
          >
            {t.workflow.openScanner}
          </button>
        </aside>
      </section>

      {/* Capability Detail Modal */}
      {activeCapability && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeCapability.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setActiveCapability(null)}
        >
          <div
            className="glass-panel relative w-full max-w-2xl rounded-2xl p-6 shadow-[0_24px_60px_rgba(0,0,0,0.88)] sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label={t.features.closeModal}
              onClick={() => setActiveCapability(null)}
              className="btn-black-shadow absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg border border-[#3B82F6]/25 bg-[#0F172A] text-[#CBD5E1] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-4 pr-10">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
                  activeCapability.accent === 'red'
                    ? 'border-[#EF4444]/45 bg-[#DC2626]/15 text-[#F87171]'
                    : 'border-[#3B82F6]/45 bg-[#2563EB]/15 text-[#60A5FA]'
                }`}
              >
                <activeCapability.icon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white">{activeCapability.title}</h3>
                <p className="mt-1 text-sm text-[#94A3B8]">{activeCapability.description}</p>
              </div>
            </div>

            <div className="mt-6 border-t border-[#3B82F6]/15 pt-5">
              <h4 className="font-[Outfit] text-sm font-semibold text-[#60A5FA]">
                {t.features.howItWorksLabel}
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                {activeCapability.howItWorks}
              </p>
            </div>

            <div className="mt-5">
              <h4 className="font-[Outfit] text-sm font-semibold text-[#60A5FA]">
                {t.features.keyHighlightsLabel}
              </h4>
              <ul className="mt-2.5 space-y-2">
                {activeCapability.highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-[#CBD5E1]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const page = activeCapability.targetPage;
                  setActiveCapability(null);
                  onNavigate(page);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="btn-black-shadow inline-flex items-center gap-2 rounded-xl border border-[#60A5FA]/55 bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B82F6]"
              >
                {activeCapability.actionLabel}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveCapability(null)}
                className="btn-black-shadow rounded-xl border border-[#3B82F6]/25 bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-[#CBD5E1] hover:text-white"
              >
                {t.features.closeModal}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
