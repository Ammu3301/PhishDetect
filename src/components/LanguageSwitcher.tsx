import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import type { LanguageCode } from '../i18n/translations.ts';

interface LangMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  glyph: string;
  accent: string;
}

const LANG_ITEMS: LangMeta[] = [
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    glyph: 'En',
    accent: 'from-[#2563EB] to-[#60A5FA]',
  },
  {
    code: 'hi',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    glyph: 'हि',
    accent: 'from-[#F97316] to-[#FACC15]',
  },
  {
    code: 'te',
    nativeName: 'తెలుగు',
    englishName: 'Telugu',
    glyph: 'తె',
    accent: 'from-[#0EA5E9] to-[#38BDF8]',
  },
  {
    code: 'es',
    nativeName: 'Español',
    englishName: 'Spanish',
    glyph: 'Es',
    accent: 'from-[#EF4444] to-[#F59E0B]',
  },
];

interface LanguageSwitcherProps {
  variant?: 'dropdown' | 'grid';
  onSelect?: () => void;
}

export function LanguageSwitcher({ variant = 'dropdown', onSelect }: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const current = LANG_ITEMS.find((item) => item.code === language) ?? LANG_ITEMS[0];

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handleChoose = (code: LanguageCode) => {
    setLanguage(code);
    setOpen(false);
    onSelect?.();
  };

  if (variant === 'grid') {
    return (
      <div role="group" aria-label={t.nav.language} className="grid grid-cols-2 gap-2">
        {LANG_ITEMS.map((item) => {
          const active = item.code === language;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => handleChoose(item.code)}
              className={`btn-black-shadow flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all ${
                active
                  ? 'border-[#60A5FA]/70 bg-[#172B52] text-white'
                  : 'border-[#3B82F6]/20 bg-[#0F172A] text-[#CBD5E1] hover:border-[#60A5FA]/45 hover:text-white'
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${item.accent} text-[11px] font-bold text-[#070B12] shadow-inner`}
              >
                {item.glyph}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold">{item.nativeName}</span>
                <span className="block text-[10px] text-[#94A3B8]">{item.englishName}</span>
              </span>
              {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" />}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={t.nav.language}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`btn-black-shadow inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-all ${
          open
            ? 'border-[#60A5FA]/75 bg-[#172B52] text-white'
            : 'border-[#3B82F6]/30 bg-[#0F172A] text-[#E2E8F0] hover:border-[#60A5FA]/60 hover:bg-[#172542] hover:text-white'
        }`}
      >
        <span
          aria-hidden="true"
          className={`flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br ${current.accent} text-[11px] font-bold text-[#070B12]`}
        >
          {current.glyph}
        </span>
        <span>{current.nativeName}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#94A3B8] transition-transform duration-200 ${
            open ? 'rotate-180 text-[#60A5FA]' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t.nav.language}
          className="glass-panel absolute right-0 z-50 mt-2.5 w-60 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border-[#60A5FA]/35 p-2 shadow-[0_20px_50px_rgba(0,0,0,0.88)]"
        >
          <div className="mb-1.5 flex items-center gap-1.5 px-2.5 pt-1 text-[11px] font-medium text-[#94A3B8]">
            <Globe className="h-3 w-3 text-[#60A5FA]" />
            <span>{t.nav.language}</span>
          </div>

          <div className="space-y-1">
            {LANG_ITEMS.map((item) => {
              const active = item.code === language;
              return (
                <button
                  key={item.code}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleChoose(item.code)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                    active
                      ? 'border-[#60A5FA]/55 bg-[#1D3566]/80 text-white shadow-[0_6px_14px_rgba(0,0,0,0.5)]'
                      : 'border-transparent bg-transparent text-[#CBD5E1] hover:border-[#3B82F6]/30 hover:bg-[#131F38] hover:text-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${item.accent} text-xs font-bold text-[#070B12] shadow-md`}
                  >
                    {item.glyph}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold leading-tight">
                      {item.nativeName}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-[#94A3B8]">
                      {item.englishName}
                    </span>
                  </span>
                  {active && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
