import Link from "next/link";
import BrandHero from "@/components/BrandHero";
import ProductCard from "@/components/ProductCard";
import ProductListing from "@/components/ProductListing";
import ScrollRow from "@/components/ScrollRow";
import { localizeCard, type ProductCardData, type ProductList } from "@/lib/api";
import { dict, localePath, type Locale } from "@/lib/i18n";

const ROW_SIZE = 12;

export async function HomeHero({ lang, rows }: { lang: Locale; rows: { slug: string; dataP: Promise<ProductList | null | undefined> }[] }) {
  // One product from each of four different categories (reuses the row requests, so no extra API calls).
  const lists = await Promise.all(rows.map((r) => r.dataP));
  const products = lists
    .map((l) => l?.results.find((p) => p.images[0]))
    .filter((p): p is ProductCardData => !!p)
    .slice(0, 4)
    .map((p) => ({ slug: p.slug, title: localizeCard(p, lang).title, image: p.images[0] }));
  return <BrandHero lang={lang} products={products} />;
}

// One category row. Renders nothing for a category without products.
export async function CategoryRow({
  lang, slug, index, dataP,
}: { lang: Locale; slug: string; index: number; dataP: Promise<ProductList | null | undefined> }) {
  const t = dict[lang];
  const data = await dataP;
  if (data === undefined) {
    return index === 0 ? <ProductListing lang={lang} data={undefined} page={1} hrefFor={() => localePath(lang)} emptyHref={localePath(lang)} /> : null;
  }
  if (!data || data.results.length === 0) return null;
  return (
    <div>
      <div className="mb-4 flex items-end justify-between gap-4 border-b border-slate-200 pb-3 sm:mb-5">
        <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{t.categories[slug]}</h2>
        <Link href={localePath(lang, `/${slug}`)} className="whitespace-nowrap text-sm font-semibold text-brand hover:underline">
          {t.viewAll} <span className="inline-block rtl:rotate-180">→</span>
        </Link>
      </div>
      <ScrollRow lang={lang}>
        {data.results.slice(0, ROW_SIZE).map((p, i) => (
          <div key={p.slug} className="w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-[23.5%]">
            <ProductCard lang={lang} product={localizeCard(p, lang)} index={index === 0 ? i : index === 1 && i < 4 ? 4 + i : 99} />
          </div>
        ))}
      </ScrollRow>
    </div>
  );
}

export async function SearchResults({ lang, q, page, dataP }: { lang: Locale; q: string; page: number; dataP: Promise<ProductList | null | undefined> }) {
  return (
    <ProductListing
      lang={lang}
      data={await dataP}
      page={page}
      hrefFor={(p) => localePath(lang, `/?${new URLSearchParams({ q, page: String(p) })}`)}
      emptyHref={localePath(lang)}
    />
  );
}
