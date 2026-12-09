import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n";
import { getProductHandles, getProductPage } from "@/lib/content";
import { formatLei } from "@/lib/format";
import { BuyBox } from "@/components/BuyBox";
import { StickyBuy } from "@/components/StickyBuy";
import { CoilLight } from "@/components/CoilLight";
import { ProductCard } from "@/components/ProductCard";
import { ServiceStrip } from "@/components/ServiceStrip";
import { SwipeRow } from "@/components/SwipeRow";
import { ScrollGlow } from "@/components/ScrollGlow";
import { Arrow, Chat, Globe, Return, Shield } from "@/components/Icons";
import s from "./product.module.css";

type Props = { params: Promise<{ locale: string; handle: string }> };

export const dynamicParams = false;

// Every product in every language, at the same handle.
export async function generateStaticParams() {
  const handles = await getProductHandles();
  return locales.flatMap((locale) => handles.map((handle) => ({ locale, handle })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, handle } = await params;
  if (!isLocale(locale)) return {};
  const page = await getProductPage(locale, handle);
  return page
    ? { title: `${page.product.name} | PlasmaThor`, description: page.story.summary ?? page.categoryText }
    : {};
}

const icons: Record<string, typeof Globe> = { globe: Globe, return: Return, shield: Shield };

// A simple top with everything needed to buy, then the story that sells it: mood photo, how it is made, the light,
// the details. Each story section shows only when the product has content for it (content/<locale>/stories.json),
// so a product without a story is the top, the row below and the service strip.
export default async function ProductPage({ params }: Props) {
  const { locale, handle } = await params;
  if (!isLocale(locale)) notFound();
  const page = await getProductPage(locale, handle);
  if (!page) notFound();
  const { product: p, t, shop, category, related, paired, story, service } = page;
  const price = formatLei(p.price, locale);
  const buyable = !p.soldOut && !p.from;

  return (
    <main>
      <section className={s.top}>
        <div className={s.media}>
          <div className={s.glow} aria-hidden="true" />
          <Image
            src={p.image}
            alt={p.name}
            width={p.size}
            height={p.size}
            sizes="(min-width: 1000px) 40rem, 100vw"
            className={s.photo}
            priority
          />
        </div>

        <div className={s.info}>
          <h1 className={s.title}>{p.name}</h1>
          {story.summary && <p className={s.summary}>{story.summary}</p>}
          <p className={s.price}>{p.from ? shop.from.replace("{price}", price) : price}</p>

          <div className={s.buy} id="buy">
            {p.soldOut ? (
              <p className={s.note}>{shop.soldOut}</p>
            ) : p.from ? (
              <>
                <p className={s.note}>{t.options}</p>
                <a href={t.optionsHref} className={s.whatsapp} target="_blank" rel="noopener noreferrer">
                  <Chat />
                  {t.optionsCta}
                </a>
              </>
            ) : (
              <BuyBox handle={p.handle} t={t} />
            )}
          </div>

          <ul className={s.perks}>
            {t.perks.map((perk) => {
              const Icon = icons[perk.icon] ?? Globe;
              return (
                <li key={perk.text}>
                  <Icon className={s.perkIcon} />
                  {perk.href ? (
                    <Link href={perk.href} className={s.perkLink}>
                      {perk.text}
                    </Link>
                  ) : (
                    <span>{perk.text}</span>
                  )}
                </li>
              );
            })}
          </ul>
          {story.showroom && (
            <Link href={t.showroomHref} className={s.showroom}>
              {t.showroom}
              <Arrow />
            </Link>
          )}
        </div>
      </section>

      {/* The feeling before the facts: one wide photo, one line. */}
      {story.mood && (
        <section className={s.mood}>
          <Image
            src={story.mood.image}
            alt={story.mood.alt}
            width={story.mood.width}
            height={story.mood.height}
            sizes="100vw"
            className={s.moodImg}
          />
          <p className={s.moodLine}>{story.mood.line}</p>
        </section>
      )}

      {story.handmade && (
        <section className={s.hand} aria-labelledby="hand-title">
          <h2 id="hand-title" className={s.sectionTitle}>
            {story.handmade.title}
          </h2>
          <p className={s.lead}>{story.handmade.text}</p>
          <SwipeRow className={s.handList}>
            {story.handmade.items.map((m) => (
              <li key={m.title}>
                <Image
                  src={m.image}
                  alt={m.alt}
                  width={1200}
                  height={1490}
                  sizes="(max-width: 899px) 80vw, 30vw"
                  className={s.handImg}
                />
                <h3 className={s.handItemTitle}>{m.title}</h3>
                <p className={s.handItemText}>{m.text}</p>
              </li>
            ))}
          </SwipeRow>
        </section>
      )}

      {/* The one dark section, so the lit crystals glow: the app, and a picker that lights the coil. */}
      {story.light && (
        <section className={s.light} aria-labelledby="light-title">
          <CoilLight
            label={story.light.app.lightLabel}
            names={story.light.colours}
            alt={p.name}
            copy={
              <>
                <h2 id="light-title" className={s.sectionTitle}>
                  {story.light.app.title}
                </h2>
                <p className={s.lightText}>{story.light.app.text}</p>
                <div>
                  <h3 className={s.groupsLabel}>{story.light.app.groupsLabel}</h3>
                  <ul className={s.groups}>
                    {story.light.app.groups.map((g) => (
                      <li key={g}>{g}</li>
                    ))}
                  </ul>
                </div>
              </>
            }
          />
        </section>
      )}

      {story.details && (
        <section className={s.details} aria-labelledby="details-title">
          <div>
            <h2 id="details-title" className={s.sectionTitle}>
              {t.details}
            </h2>
            <p className={s.lead}>
              {t.detailsAsk}{" "}
              <a href={t.optionsHref} target="_blank" rel="noopener noreferrer">
                {t.detailsCta}
              </a>
            </p>
          </div>
          <dl className={s.facts}>
            {story.details.map((d) => (
              <div key={d.label} className={s.fact}>
                <dt>{d.label}</dt>
                <dd>{d.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {related.length > 0 && (
        <section className={s.related} aria-labelledby="related-title">
          <div className={s.relatedHead}>
            <h2 id="related-title" className={s.relatedTitle}>
              {paired ? t.pairs : t.related}
            </h2>
            <Link href={category.href} className={s.viewAll}>
              {category.title}
              <Arrow />
            </Link>
          </div>
          <SwipeRow className={s.cards}>
            {related.map((r) => (
              <li key={r.handle}>
                <ProductCard
                  product={r}
                  locale={locale}
                  from={shop.from}
                  soldOut={shop.soldOut}
                  sizes="(max-width: 1199px) 16rem, 18rem"
                />
              </li>
            ))}
          </SwipeRow>
        </section>
      )}

      <ServiceStrip service={service} />
      {buyable && (
        <StickyBuy watch="buy" handle={p.handle} name={p.name} price={price} image={p.image} add={t.add} addedLabel={t.added} />
      )}
      <ScrollGlow />
    </main>
  );
}
