"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

const fbq = (...args: unknown[]) => (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq?.(...args);

// Meta Pixel events beyond the first PageView (the inline script in Analytics sends that one):
// PageView on in-app navigation, Search, and ButtonClick for every button and link.
export default function PixelTracker() {
  const pathname = usePathname();
  const params = useSearchParams();
  const q = params.get("q")?.trim() ?? "";

  // A "page" is the path plus its filters. Search text is left out: it changes while the visitor types.
  const filters = new URLSearchParams(params);
  filters.delete("q");
  const page = `${pathname}?${filters}`;
  const lastPage = useRef(page);

  useEffect(() => {
    if (lastPage.current === page) return;
    lastPage.current = page;
    fbq("track", "PageView");
  }, [page]);

  // Wait for typing to stop, so half-typed words aren't reported.
  useEffect(() => {
    if (!q) return;
    const id = setTimeout(() => fbq("track", "Search", { search_string: q }), 1500);
    return () => clearTimeout(id);
  }, [q]);

  // One delegated listener covers all current and future buttons and links.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element).closest?.('button, a[href], [role="button"], input[type="submit"]');
      if (!el) return;
      const label =
        el.getAttribute("aria-label") ||
        (el as HTMLElement).innerText ||
        el.getAttribute("title") ||
        el.querySelector("img")?.alt ||
        "";
      fbq("trackCustom", "ButtonClick", {
        label: label.replace(/\s+/g, " ").trim().slice(0, 100),
        element: el.tagName.toLowerCase(),
        destination: el.getAttribute("href")?.split("?")[0],
        page: window.location.pathname,
      });
    };
    // Capture phase: runs even if a component stops propagation.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
