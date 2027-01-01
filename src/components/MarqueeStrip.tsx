import { createElement } from 'react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

/**
 * Announcement strip immediately below the navigation bar.
 * Demonstrates the classic HTML <marquee> element in a mobile-safe container.
 */
export function MarqueeStrip() {
  const { t } = useLanguage();

  return (
    <div
      role="region"
      aria-label="Security awareness announcements"
      className="w-full overflow-hidden border-b border-[#3B82F6]/25 bg-gradient-to-r from-[#1A0B10] via-[#0B1220] to-[#0A162E] py-1.5 text-xs font-medium text-[#93C5FD]"
    >
      <div className="mx-auto max-w-full overflow-hidden">
        {createElement(
          'marquee',
          {
            direction: 'left',
            scrollamount: '5',
            className: 'block whitespace-nowrap tracking-wide',
          },
          t.marquee
        )}
      </div>
    </div>
  );
}
