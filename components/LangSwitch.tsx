"use client";

import { usePathname } from "next/navigation";
import { barePath, dict, localePath, locales, type Locale } from "@/lib/i18n";

// A real link to the same page in the other language, so crawlers can follow it too. It is a full page
// load on purpose: <html lang/dir> changes. The cookie remembers the choice (see redirects in next.config).
export default function LangSwitch({ lang }: { lang: Locale }) {
  const pathname = usePathname();
  const other = locales.find((l) => l !== lang)!;
  const href = localePath(other, barePath(pathname));

  return (
    <a
      href={href}
      hrefLang={other}
      lang={other}
      onClick={(e) => {
        document.cookie = `NEXT_LOCALE=${other}; path=/; max-age=31536000; samesite=lax`;
        // Keep filters and search text.
        e.currentTarget.href = href + window.location.search;
      }}
      className="ms-auto flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-200"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9S14.500 18.300 12 21c-2.500-2.700-3.800-5.700-3.800-9S9.500 5.700 12 3Z" />
      </svg>
      {dict[lang].language}
    </a>
  );
}
