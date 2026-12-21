import type { MetadataRoute } from "next";
import { getCategoryStats, getProducts } from "@/lib/api";
import { localePath } from "@/lib/i18n";
import { abs } from "@/lib/site";
import { MENU } from "@/lib/taxonomy";

export const dynamic = "force-dynamic"; // built per request (API data is cached 5 min), not at build time

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: abs("/"), changeFrequency: "daily", priority: 1 },
    ...MENU.map((c) => ({ url: abs(`/${c.slug}`), changeFrequency: "daily" as const, priority: 0.9 })),
  ];

  // Sub-category pages that actually have products.
  const stats = await getCategoryStats().catch(() => null);
  for (const c of MENU) {
    for (const s of c.subs) {
      if (stats?.[c.slug]?.subs[s.slug]) pages.push({ url: abs(`/${c.slug}?sub=${s.slug}`), changeFrequency: "daily", priority: 0.8 });
    }
  }

  const products: MetadataRoute.Sitemap = [];
  try {
    for (let page = 1; page <= 200; page++) {
      const data = await getProducts(page);
      if (!data) break;
      for (const p of data.results) {
        products.push({
          url: abs(`/products/${p.slug}`),
          changeFrequency: "weekly",
          priority: 0.7,
          ...(p.images[0] && { images: [p.images[0]] }),
        });
      }
      if (!data.next) break;
    }
  } catch {
    // API unreachable: still serve the static pages
  }
  // List every page in both languages, each naming its counterpart (hreflang).
  return [...pages, ...products].flatMap((entry) => {
    const path = new URL(entry.url).pathname + new URL(entry.url).search;
    const languages = { en: entry.url, ar: abs(localePath("ar", path)) };
    return [languages.en, languages.ar].map((url) => ({ ...entry, url, alternates: { languages } }));
  });
}
