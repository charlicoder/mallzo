import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BarSkeleton, GridSkeleton, HeroSkeleton } from "@/components/Skeletons";
import { getCategoryStats, getHero, getProducts } from "@/lib/api";
import { asLocale, dict } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { findCategory } from "@/lib/taxonomy";
import { CategoryBar, CategoryHero, CategoryList } from "./sections";

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/[category]">): Promise<Metadata> {
  const { category } = await params;
  const menu = findCategory(category);
  if (!menu) return {};
  const lang = asLocale((await params).lang);
  const t = dict[lang];
  const sp = await searchParams;
  const sub = typeof sp.sub === "string" && menu.subs.some((s) => s.slug === sp.sub) ? sp.sub : "";
  const q = typeof sp.q === "string" && sp.q.trim() !== "";
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1) || 1);
  const name = sub ? `${t.subs[sub]} — ${t.categories[category]}` : t.seoTitles[category];
  // Empty sub-categories are thin pages: keep them out of the index until they have products.
  const stats = sub ? await getCategoryStats().catch(() => null) : null;
  const emptySub = !!stats && !stats[category]?.subs[sub];
  // Each page of results is its own canonical URL, so products beyond page 1 can be discovered.
  const qs = new URLSearchParams({ ...(sub && { sub }), ...(page > 1 && { page: String(page) }) });
  return pageMeta({
    title: page > 1 ? `${name} — ${t.page(page)}` : name,
    description: sub ? `${t.subs[sub]}. ${t.intros[category]}` : t.intros[category],
    path: qs.size ? `/${category}?${qs}` : `/${category}`,
    lang,
    noindex: q || emptySub,
  });
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[lang]/[category]">) {
  const { category } = await params;
  const menu = findCategory(category);
  if (!menu) notFound();

  const lang = asLocale((await params).lang);
  const t = dict[lang];
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const sub = typeof sp.sub === "string" && menu.subs.some((s) => s.slug === sp.sub) ? sp.sub : "";
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1) || 1);

  // Start all three requests at once, but don't wait: each section streams in when its data arrives.
  const dataP = getProducts(page, q, category, sub).catch(() => undefined);
  const heroP = getHero(category).catch(() => []);
  const statsP = getCategoryStats().catch(() => null);

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
      <header className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {sub ? `${t.subs[sub]} — ${t.categories[category]}` : t.seoTitles[category]}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">{t.intros[category]}</p>
      </header>
      <Suspense fallback={<HeroSkeleton />}>
        <CategoryHero lang={lang} category={category} heroP={heroP} />
      </Suspense>
      <Suspense fallback={<BarSkeleton />}>
        <CategoryBar lang={lang} menu={menu} sub={sub} q={q} dataP={dataP} statsP={statsP} />
      </Suspense>
      <Suspense fallback={<GridSkeleton />}>
        <CategoryList lang={lang} category={category} sub={sub} q={q} page={page} dataP={dataP} statsP={statsP} />
      </Suspense>
    </section>
  );
}
