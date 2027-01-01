import {
  AlertTriangle,
  Building2,
  GraduationCap,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import type { ModelMetrics } from '../../shared/types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface AboutPageProps {
  modelMetrics: ModelMetrics | null;
}

const MARKET_IMPORTANCE = [
  {
    icon: Building2,
    title: 'Banking & Fintech Protection',
    detail:
      'Financial institutions and digital payment users are prime targets for credential-harvesting links. Early URL screening helps reduce account takeover risk and costly fraud disputes.',
  },
  {
    icon: ShoppingBag,
    title: 'E-Commerce & Brand Trust',
    detail:
      'Look-alike domains mimic checkout pages, courier alerts, and discount offers. Catching suspicious URL patterns protects customer confidence and lowers support overhead.',
  },
  {
    icon: GraduationCap,
    title: 'Workplaces & Education',
    detail:
      'Organizations, startups, and universities rely on cloud login portals every day. Giving staff and students a fast pre-click link checker cuts down avoidable phishing incidents.',
  },
  {
    icon: ShieldCheck,
    title: 'Zero-Click First Line of Defense',
    detail:
      'Unlike heavy enterprise sandboxes that are costly for small teams, lightweight lexical ML screening runs instantly without opening the link — making practical security accessible to everyone.',
  },
];

const LIMITATIONS = [
  'Static lexical analysis inspects only the URL text; it cannot inspect hidden page content, JavaScript redirects, or hosted phishing forms.',
  'Newly registered phishing domains that closely resemble clean URLs may occasionally receive lower risk scores.',
  'Shortened URLs conceal their destination; treat any unexpected shortener link cautiously regardless of score.',
  'Predictions reflect statistical patterns from the training dataset and are not a guarantee of website safety.',
];

export function AboutPage({ modelMetrics }: AboutPageProps) {
  const { t } = useLanguage();
  const cm = modelMetrics?.confusionMatrix;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-[#60A5FA]">{t.about.kicker}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {t.about.heading}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#CBD5E1]">{t.about.intro}</p>
      </div>

      {/* What Phishing Is / How ML Helps */}
      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        <article className="glass-panel rounded-2xl p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-white">{t.about.whyTitle}</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
            Modern phishing campaigns frequently spin up short-lived domains, mimic trusted brands
            using stacked subdomains or Punycode look-alikes, and add urgent account-verification
            keywords. Relying solely on static blocklists leaves a window where newly launched links
            go undetected.
          </p>
        </article>

        <article className="glass-panel rounded-2xl p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-white">{t.about.howMlTitle}</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
            A Random Forest Classifier trains multiple decision trees on random subsets of URL
            features and labelled examples. Each tree evaluates patterns like domain length, HTTPS
            usage, raw IP hosts, special characters, and hostname entropy, combining their votes
            into a more reliable screening decision.
          </p>
        </article>
      </div>

      {/* About Page Image */}
      <figure className="glass-panel mt-8 overflow-hidden rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
        <img
          src="/assets/aistudio/image_99831a31.png"
          alt="Illustration showing a red phishing credential window on a hook blocked by a glowing blue security shield"
          referrerPolicy="no-referrer"
          className="h-64 w-full object-cover object-center sm:h-80 lg:h-96"
        />
        <figcaption className="border-t border-[#3B82F6]/20 bg-[#0A0F1A] px-6 py-3.5 text-xs text-[#CBD5E1]">
          {t.about.caption}
        </figcaption>
      </figure>

      {/* Honest Model Evaluation Metrics */}
      {modelMetrics && (
        <section className="glass-panel mt-8 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-white">{t.about.evalTitle}</h2>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Real metrics computed on the held-out {modelMetrics.testSize}-URL stratified test
                split ({modelMetrics.datasetSize} total labelled URLs · {modelMetrics.numTrees}{' '}
                trees · max depth {modelMetrics.maxDepth}).
              </p>
            </div>
            <span className="font-mono text-xs text-[#60A5FA]">{modelMetrics.modelVersion}</span>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              { label: 'Accuracy', value: `${(modelMetrics.accuracy * 100).toFixed(2)}%` },
              { label: 'Precision', value: `${(modelMetrics.precision * 100).toFixed(2)}%` },
              { label: 'Recall', value: `${(modelMetrics.recall * 100).toFixed(2)}%` },
              { label: 'F1-Score', value: `${(modelMetrics.f1Score * 100).toFixed(2)}%` },
            ].map((m) => (
              <div key={m.label} className="rounded-xl border border-[#3B82F6]/20 bg-[#070B12] p-4">
                <p className="text-xs text-[#94A3B8]">{m.label}</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                  {m.value}
                </p>
              </div>
            ))}
          </div>

          {cm && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-[#CBD5E1]">
                Confusion Matrix (Test Split)
              </h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full max-w-lg border-collapse text-center text-xs">
                  <thead>
                    <tr className="text-[#94A3B8]">
                      <th className="p-2" />
                      <th className="border-b border-[#3B82F6]/20 p-2">Predicted Legitimate</th>
                      <th className="border-b border-[#3B82F6]/20 p-2">Predicted Phishing</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono tabular-nums">
                    <tr>
                      <th className="border-r border-[#3B82F6]/20 p-2.5 text-left font-sans font-medium text-[#CBD5E1]">
                        Actual Legitimate
                      </th>
                      <td className="border border-[#16A34A]/35 bg-[#16A34A]/15 p-3 text-sm font-semibold text-[#4ADE80]">
                        TN: {cm.trueNegative}
                      </td>
                      <td className="border border-[#F59E0B]/35 bg-[#F59E0B]/12 p-3 text-sm font-semibold text-[#FBBF24]">
                        FP: {cm.falsePositive}
                      </td>
                    </tr>
                    <tr>
                      <th className="border-r border-[#3B82F6]/20 p-2.5 text-left font-sans font-medium text-[#CBD5E1]">
                        Actual Phishing
                      </th>
                      <td className="border border-[#EF4444]/35 bg-[#DC2626]/12 p-3 text-sm font-semibold text-[#F87171]">
                        FN: {cm.falseNegative}
                      </td>
                      <td className="border border-[#16A34A]/35 bg-[#16A34A]/15 p-3 text-sm font-semibold text-[#4ADE80]">
                        TP: {cm.truePositive}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Why It Is Important to the Market (replaces MERN technologies section) */}
      <section className="mt-12">
        <div className="flex items-center gap-2.5">
          <TrendingUp className="h-5 w-5 text-[#3B82F6]" />
          <h2 className="text-2xl font-bold tracking-tight text-white">{t.about.marketTitle}</h2>
        </div>
        <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#CBD5E1]">
          Phishing remains one of the most common starting points for credential theft, online
          fraud, and business disruptions. Fast, understandable URL screening meets a growing market
          need for practical security before a click causes damage.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MARKET_IMPORTANCE.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="glass-panel rounded-2xl p-5">
                <Icon className="h-5 w-5 text-[#60A5FA]" />
                <h3 className="mt-3 text-base font-semibold text-white">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">{item.detail}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* System Limitations */}
      <section className="glass-panel mt-10 rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <AlertTriangle className="h-5 w-5 text-[#F87171]" />
          <h2 className="text-xl font-semibold text-white">{t.about.limitationsTitle}</h2>
        </div>
        <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#CBD5E1]">
          {LIMITATIONS.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3B82F6]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
