import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { getHome, getLights, getProducts, getShopText, getStagePendants, getWall } from "@/lib/content";
import { formatLei } from "@/lib/format";
import { SwipeRow } from "@/components/SwipeRow";
import { CoilShow } from "@/components/CoilShow";
import { Arrow, Chat } from "@/components/Icons";
import { ProductCard } from "@/components/ProductCard";
import { ServiceStrip } from "@/components/ServiceStrip";
import { CategoryTiles } from "@/components/CategoryTiles";
import { OldPrice } from "@/components/OldPrice";
import { PaintingWall } from "@/components/PaintingWall";
import { PendantStage } from "@/components/PendantStage";
import { RoomLight } from "@/components/RoomLight";
import { ScrollGlow } from "@/components/ScrollGlow";
import s from "./home.module.css";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const c = await getHome(locale);
  return { title: c.meta.title, description: c.meta.description };
}

export default async function Home({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { hero, pendants, room, feature, handmade, places, wall, rows, showroom, service } = await getHome(locale);
  const shop = await getShopText(locale);
  const productRows = await Promise.all(
    rows.map(async (row) => ({
      ...row,
      items: await getProducts(locale, row.products),
    })),
  );
  // The first row (bracelets) comes before the dark band, the rest after the handmade section.
  const earlyRows = productRows.slice(0, 1);
  const laterRows = productRows.slice(1);
  const roomAt = laterRows.findIndex((row) => row.products.some((h) => h.startsWith("pyramid-")));
  const stagePendants = await getStagePendants(locale, pendants.products);
  const paintings = await getWall(locale, wall.products);
  const cheapest = Object.fromEntries((await getProducts(locale, places.items.map((p) => p.cheapest))).map((p) => [p.handle, p.price]));
  const [featured] = await getProducts(locale, [feature.href.split("/").pop()!]);
  const [roomProduct] = await getProducts(locale, [room.product]);
  const roomLights = await getLights(locale, room.product);
  // The lit room: dark, right after the row that sells its pyramid.
  const roomBand = roomProduct && roomLights && (
    <section key="room" aria-labelledby="room-title">
      <RoomLight
        lights={roomLights}
        alt={room.alt}
        copy={
          <>
            <h2 id="room-title" className={s.darkTitle}>
              {room.title}
            </h2>
            <p className={s.darkText}>{room.text}</p>
          </>
        }
        buy={
          <div className={s.buy}>
            <span className={s.darkPrice}>
              {formatLei(roomProduct.price, locale)}
              <OldPrice price={roomProduct.oldPrice ? formatLei(roomProduct.oldPrice, locale) : undefined} locale={locale} />
            </span>
            <Link href={`/${locale}/products/${room.product}`} className={`${s.cta} ${s.ctaLight}`}>
              {room.cta}
              <Arrow />
            </Link>
          </div>
        }
      />
    </section>
  );
  type Row = (typeof productRows)[number];
  const productRow = (row: Row, i: number, tint: boolean) => row.items.length > 0 && (
    <section key={row.href} className={tint ? s.rowTint : s.row} data-glow aria-labelledby={`row-${i}`}>
      <div className={s.rowHead}>
        <h2 id={`row-${i}`} className={s.rowTitle}>
          {row.title}
        </h2>
        <Link href={row.href} className={s.viewAll}>
          {row.viewAll}
          <Arrow />
        </Link>
      </div>
      <SwipeRow className={s.cards}>
        {row.items.map((p) => (
          <li key={p.handle}>
            <ProductCard
              product={p}
              locale={locale}
              from={shop.from}
              soldOut={shop.soldOut}
              sizes="(max-width: 1199px) 16rem, 18rem"
            />
          </li>
        ))}
      </SwipeRow>
    </section>
  );

  return (
    <main>
      {/* Split hero: words on the left; on the right the lit T6 with three pendants, blended into a wash of their colours,
          which runs off the top and right edges of the page. Phones: stacked. */}
      <section className={s.hero}>
        <div className={s.copy}>
          <h1 className={s.display}>
            {hero.title} <span className={s.soft}>{hero.titleRest}</span>
          </h1>
          <Link href={hero.href} className={s.cta}>
            {hero.cta}
            <Arrow />
          </Link>
        </div>

        <div className={s.visual}>
          <div className={s.wash} aria-hidden="true" />
          <div className={s.product}>
            <Image {...hero.photo} preload sizes="(max-width: 899px) 23rem, 30rem" className={s.productImg} />
          </div>
        </div>
      </section>

      {/* The whole range: one swipeable row of categories (phones peek the next tile and nudge once). */}
      <CategoryTiles tiles={hero.categories} label={hero.rangeLabel} />

      {/* The bestselling pendants, one colour at a time. */}
      {stagePendants.length > 0 && <PendantStage t={pendants} pendants={stagePendants} locale={locale} />}

      {/* Then bracelets on white, before the dark T6 band. */}
      {earlyRows.map((row, i) => productRow(row, i, i % 2 === 1))}

      {/* The hero product on the dark band: the lit coil, one line, price and one button. */}
      {featured && (
        <section aria-labelledby="feature-title">
          <CoilShow alt={feature.alt}>
            <h2 id="feature-title" className={s.darkTitle}>
              {feature.title}
            </h2>
            <p className={s.darkText}>{feature.text}</p>
            <div className={s.buy}>
              <span className={s.darkPrice}>
                {formatLei(featured.price, locale)}
                <OldPrice price={featured.oldPrice ? formatLei(featured.oldPrice, locale) : undefined} locale={locale} />
              </span>
              <Link href={feature.href} className={`${s.cta} ${s.ctaLight}`}>
                {feature.cta}
                <Arrow />
              </Link>
            </div>
          </CoilShow>
        </section>
      )}

      {/* How the coil is made, on the tint right after the dark band: tiles, copper, base. Phones swipe, desktop three across. */}
      <section className={s.hand} data-glow aria-labelledby="hand-title">
        {/* Desktop: words on the left, the workshop photo beside them; phones: stacked. */}
        <div className={s.handTop}>
          <div className={s.handHead}>
            <h2 id="hand-title" className={`${s.rowTitle} ${s.handTitle}`}>
              {handmade.title}
            </h2>
            <p className={s.handText}>{handmade.text}</p>
          </div>
          <div className={s.handWide}>
            <Image
              src={handmade.image.src}
              alt={handmade.image.alt}
              width={handmade.image.width}
              height={handmade.image.height}
              sizes="(max-width: 899px) 100vw, 40rem"
              className={s.handWideImg}
            />
          </div>
        </div>
        <SwipeRow className={s.handList}>
          {handmade.items.map((m) => (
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

      {/* Where a piece goes: worn, at home, in a practice. Three photos, each the way into its category. */}
      <section className={s.row} data-glow aria-labelledby="places-title">
        <div className={s.rowHead}>
          <h2 id="places-title" className={s.rowTitle}>
            {places.title}
          </h2>
        </div>
        <SwipeRow className={s.places}>
          {places.items.map((p) => (
            <li key={p.href}>
              <Link href={p.href} className={s.place}>
                <Image src={p.image} alt={p.alt} width={1500} height={1000} sizes="(max-width: 899px) 80vw, 30vw" className={s.placeImg} />
                <h3 className={s.placeTitle}>{p.title}</h3>
                <p className={s.handItemText}>{p.text}</p>
                <span className={s.placePrice}>
                  {cheapest[p.cheapest] && shop.from.replace("{price}", formatLei(cheapest[p.cheapest], locale))}
                  <Arrow />
                </span>
              </Link>
            </li>
          ))}
        </SwipeRow>
      </section>

      {/* The other product rows, alternating from tint after the white places. The dark lit room follows the pyramids;
          the rows after it start on tint again, so the last one leads into the white showroom. The paintings hang
          between the statuettes and grounding. */}
      {laterRows.flatMap((row, i) => {
        const band = productRow(row, i + 1, i <= roomAt ? i % 2 === 0 : (i - roomAt) % 2 === 1);
        if (i === roomAt) return [band, roomBand];
        return i === laterRows.length - 2 && paintings.length > 0 ? [band, <PaintingWall key="wall" t={wall} paintings={paintings} />] : [band];
      })}

      {/* Showroom: seeing the lit coil in person is what sells a 9,000-lei object. Photo = placeholder until the
          room is photographed. */}
      <section className={s.showroom} data-glow aria-labelledby="showroom-title">
        <Image
          src={showroom.image.src}
          alt={showroom.image.alt}
          width={showroom.image.width}
          height={showroom.image.height}
          sizes="(max-width: 899px) 100vw, 50vw"
          className={s.showroomImg}
        />
        <div className={s.showroomCopy}>
          <h2 id="showroom-title" className={s.rowTitle}>
            {showroom.title}
          </h2>
          <p className={s.showroomText}>{showroom.text}</p>
          <div className={s.showroomActions}>
            <a href={showroom.callHref} className={s.cta}>
              {showroom.call}
              <Arrow />
            </a>
            <a href={showroom.writeHref} className={s.viewAll} target="_blank" rel="noopener noreferrer">
              <Chat />
              {showroom.write}
              <Arrow />
            </a>
          </div>
        </div>
      </section>

      {/* Delivery, returns, payment and help: the practical questions, answered before the footer. */}
      <ServiceStrip service={service} />
      <ScrollGlow />
    </main>
  );
}
