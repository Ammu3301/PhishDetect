import { Lock, LogOut, ShieldCheck, UserCircle2 } from 'lucide-react';
import type { AuthUser, PageRoute } from '../../shared/types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { LanguageSwitcher } from './LanguageSwitcher.tsx';
import { PWAInstallButton } from './PWAInstallButton.tsx';

interface NavbarProps {
  activePage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  user: AuthUser;
  onLock: () => void;
  onLogout: () => void;
}

export function Navbar({ activePage, onNavigate, user, onLock, onLogout }: NavbarProps) {
  const { t } = useLanguage();

  const navItems: Array<{ id: PageRoute; label: string }> = [
    { id: 'home', label: t.nav.home },
    { id: 'scanner', label: t.nav.scanner },
    { id: 'dashboard', label: t.nav.dashboard },
    { id: 'history', label: t.nav.history },
    { id: 'about', label: t.nav.about },
    { id: 'contact', label: t.nav.contact },
  ];

  const handleNav = (page: PageRoute) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isProfileActive = activePage === 'profile';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#3B82F6]/20 bg-[#070B12]/94 backdrop-blur-md">
      <div className="mx-auto flex min-h-20 max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-3 px-4 py-3 sm:px-6 xl:flex-nowrap xl:px-8">
        {/* Zone 1: Brand Logo Button */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex shrink-0 items-center gap-2.5 text-left whitespace-nowrap focus-visible:outline-none"
        >
          <ShieldCheck className="h-6 w-6 text-[#3B82F6]" />
          <span className="font-[Outfit] text-xl font-bold tracking-tight text-white">
            PhishDetect
          </span>
        </button>

        {/* Zone 2: Visible Navigation Buttons Only (No hamburger / three-lines menu on any screen size) */}
        <nav
          aria-label="Primary navigation"
          className="order-3 flex w-full flex-wrap items-center gap-2 xl:order-2 xl:w-auto xl:flex-nowrap xl:justify-center"
        >
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`btn-black-shadow shrink-0 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:px-3.5 sm:py-2.5 sm:text-sm ${
                  isActive
                    ? 'border-[#60A5FA]/70 bg-[#2563EB] text-white'
                    : 'border-[#3B82F6]/22 bg-[#0F172A] text-[#CBD5E1] hover:border-[#60A5FA]/50 hover:bg-[#172542] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => handleNav('profile')}
            className={`btn-black-shadow inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:px-3.5 sm:py-2.5 sm:text-sm ${
              isProfileActive
                ? 'border-[#60A5FA]/70 bg-[#2563EB] text-white'
                : 'border-[#3B82F6]/22 bg-[#0F172A] text-[#CBD5E1] hover:border-[#60A5FA]/50 hover:bg-[#172542] hover:text-white'
            }`}
          >
            <UserCircle2 className="h-4 w-4 text-[#60A5FA]" />
            <span>{t.nav.profile}</span>
          </button>
        </nav>

        {/* Zone 3: Install App + Language Switcher + Lock + Sign Out Buttons */}
        <div className="order-2 flex shrink-0 flex-wrap items-center gap-2 xl:order-3 xl:flex-nowrap">
          <PWAInstallButton />
          <LanguageSwitcher variant="dropdown" />

          <button
            type="button"
            onClick={onLock}
            title={`${t.nav.lock} (${user.fullName})`}
            aria-label="Lock session with PIN"
            className="btn-black-shadow inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#3B82F6]/25 bg-[#0F172A] px-3 py-2 text-xs font-semibold text-[#CBD5E1] whitespace-nowrap hover:border-[#60A5FA]/55 hover:text-white sm:px-3.5 sm:py-2.5"
          >
            <Lock className="h-3.5 w-3.5 text-[#60A5FA]" />
            <span>{t.nav.lock}</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="btn-black-shadow inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#EF4444]/50 bg-[#DC2626] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#EF4444] sm:px-3.5 sm:py-2.5"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t.nav.signOut}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
