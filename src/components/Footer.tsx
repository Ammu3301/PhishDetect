import { ShieldCheck } from 'lucide-react';
import type { PageRoute } from '../../shared/types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { t } = useLanguage();

  const links: Array<{ id: PageRoute; label: string }> = [
    { id: 'home', label: t.nav.home },
    { id: 'scanner', label: t.nav.scanner },
    { id: 'dashboard', label: t.nav.dashboard },
    { id: 'history', label: t.nav.history },
    { id: 'about', label: t.nav.about },
    { id: 'contact', label: t.nav.contact },
    { id: 'profile', label: t.nav.profile },
  ];

  const handleNav = (page: PageRoute) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-20 border-t border-[#3B82F6]/20 bg-[#05080E] text-[#94A3B8]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Clean 2-column layout (Technologies section removed as requested) */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          <div>
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="inline-flex items-center gap-2.5 text-white"
            >
              <ShieldCheck className="h-6 w-6 text-[#3B82F6]" />
              <span className="font-[Outfit] text-xl font-bold tracking-tight">PhishDetect</span>
            </button>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#94A3B8]">
              {t.footer.description}
            </p>
          </div>

          <div className="md:justify-self-end">
            <h3 className="font-[Outfit] text-sm font-semibold text-white">
              {t.footer.navigation}
            </h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {links.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => handleNav(link.id)}
                    className="btn-black-shadow rounded-lg border border-[#3B82F6]/20 bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#60A5FA]/50 hover:text-white"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Security Disclaimer */}
        <div className="mt-10 border-t border-[#3B82F6]/15 pt-6">
          <p className="max-w-4xl text-xs leading-relaxed text-[#94A3B8]">
            {t.footer.disclaimer}
          </p>
          <p className="mt-3 text-xs text-[#64748B]">
            © {new Date().getFullYear()} {t.footer.copyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
