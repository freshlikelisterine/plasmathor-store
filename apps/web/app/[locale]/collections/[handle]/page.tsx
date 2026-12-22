import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n";
import { getCollection, getCollectionSlugs, getHome } from "@/lib/content";
import { ProductGrid } from "@/components/ProductGrid";
import { CategoryTiles } from "@/components/CategoryTiles";
import { ServiceStrip } from "@/components/ServiceStrip";
import { ScrollGlow } from "@/components/ScrollGlow";
import s from "./collection.module.css";

type Props = { params: Promise<{ locale: string; handle: string }> };

export const dynamicParams = false;

// Every category in every language, each at its own address (Romanian keeps the current store's).
export async function generateStaticParams() {
  const all = await Promise.all(
    locales.map(async (locale) => (await getCollectionSlugs(locale)).map((handle) => ({ locale, handle })))
  );
  return all.flat();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, handle } = await params;
  if (!isLocale(locale)) return {};
  const c = await getCollection(locale, handle);
  return c ? { title: `${c.title} | PlasmaThor`, description: c.text } : {};
}

export default async function CollectionPage({ params }: Props) {
  const { locale, handle } = await params;
  if (!isLocale(locale)) notFound();
  const [c, home] = await Promise.all([getCollection(locale, handle), getHome(locale)]);
  if (!c) notFound();

  const rule = new Intl.PluralRules(locale).select(c.products.length);
  const count = (c.t.count[rule] ?? c.t.count.other).replace("{n}", String(c.products.length));
  const here = `/${locale}/collections/${handle}`;
  const tiles = home.hero.categories.filter((t) => t.href !== here);

  return (
    <main>
      {/* Title, one line about the category, its photo, and its family as chips (parent first). */}
      <header className={`${s.head} ${c.photo ? s.withPhoto : ""}`}>
        <h1 className={s.title}>{c.title}</h1>
        <p className={s.text}>{c.text}</p>
        {c.photo && (
          <Image {...c.photo} alt="" sizes="(max-width: 899px) 100vw, 36rem" className={s.headPhoto} preload />
        )}
        {c.family.length > 0 && (
          <nav aria-label={c.t.more}>
            <ul className={s.chips}>
              {c.family.map((f) => (
                <li key={f.href}>
                  <Link href={f.href} className={s.chip} aria-current={f.current ? "page" : undefined}>
                    {f.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      <section className={s.products} aria-label={c.title}>
        <ProductGrid
          products={c.products}
          locale={locale}
          count={count}
          sort={c.t.sort}
          from={c.t.from}
          soldOut={c.t.soldOut}
        />
      </section>

      <ServiceStrip service={home.service} />
      <CategoryTiles tiles={tiles} label={home.hero.rangeLabel} title={c.t.more} white />
      <ScrollGlow />
    </main>
  );
}
