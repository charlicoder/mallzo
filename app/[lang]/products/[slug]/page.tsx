import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import JsonLd from "@/components/JsonLd";
import ProductCard from "@/components/ProductCard";
import ProductView from "@/components/ProductView";
import { getProduct, getProducts, localizeCard, localizeProduct } from "@/lib/api";
import { asLocale, dict, localePath, type Locale } from "@/lib/i18n";
import { breadcrumbLd, pageMeta, productLd } from "@/lib/seo";
import { abs } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const lang = asLocale((await params).lang);
  const raw = await getProduct(slug).catch(() => null);
  if (!raw) notFound();
  const p = localizeProduct(raw, lang);
  const img = p.variants[0]?.images[0]?.url;
  return pageMeta({
    title: p.title,
    description: p.subtitle || dict[lang].productDesc(p.title, p.brand, p.affiliate_site || dict[lang].theStore),
    path: `/products/${slug}`,
    lang,
    image: img,
  });
}

export default async function ProductPage({ params }: PageProps<"/[lang]/products/[slug]">) {
  const { slug } = await params;
  const lang = asLocale((await params).lang);
  const raw = await getProduct(slug);
  if (!raw) notFound();
  const product = localizeProduct(raw, lang);
  const path = localePath(lang, `/products/${slug}`);
  const t = dict[lang];
  const crumbs = [
    { name: t.home, path: localePath(lang) },
    ...(product.category && t.categories[product.category] ? [{ name: t.categories[product.category], path: localePath(lang, `/${product.category}`) }] : []),
    { name: product.title, path },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <JsonLd data={[productLd(product, path), breadcrumbLd(crumbs)]} />
      <nav aria-label={t.breadcrumbAria} className="mb-5">
        <ol className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-slate-500">
          {crumbs.slice(0, -1).map((c) => (
            <li key={c.path} className="flex items-center gap-2">
              <Link href={c.path} className="transition hover:text-brand">{c.name}</Link>
              <span aria-hidden className="rtl:rotate-180">›</span>
            </li>
          ))}
          <li aria-current="page" className="max-w-[16rem] truncate font-medium">{product.title}</li>
        </ol>
      </nav>
      <ProductView product={product} lang={lang} shareUrl={abs(path)} />
      {product.category && t.categories[product.category] && (
        <Suspense fallback={null}>
          <Related lang={lang} category={product.category} exclude={slug} />
        </Suspense>
      )}
    </div>
  );
}

// Internal links to sibling products help visitors and crawlers reach more of the catalogue.
async function Related({ lang, category, exclude }: { lang: Locale; category: string; exclude: string }) {
  const list = await getProducts(1, "", category).catch(() => null);
  const items = list?.results.filter((p) => p.slug !== exclude).slice(0, 4) ?? [];
  if (!items.length) return null;
  const t = dict[lang];
  return (
    <section className="pb-24 pt-12 lg:pb-0">
      <h2 className="mb-5 text-xl font-extrabold tracking-tight sm:text-2xl">{t.moreIn(t.categories[category])}</h2>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-x-8">
        {items.map((p) => (
          <ProductCard lang={lang} key={p.slug} product={localizeCard(p, lang)} index={99} />
        ))}
      </div>
    </section>
  );
}
