import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { getHome, getProducts } from "@/lib/content";
import { formatLei } from "@/lib/format";
import { SwipeRow } from "@/components/SwipeRow";
import { Coil3D } from "@/components/Coil3D";
import { Arrow, Card, Chat, Globe, Return } from "@/components/Icons";
import { ScrollGlow } from "@/components/ScrollGlow";
import { AppLight } from "@/components/AppLight";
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
  const { hero, made, feature, app, rows, showroom, service } = await getHome(locale);
  const serviceIcon: Record<string, typeof Globe> = { globe: Globe, return: Return, card: Card, chat: Chat };
  const productRows = await Promise.all(
    rows.map(async (row) => ({ ...row, items: await getProducts(locale, row.products) }))
  );
  // The first row (the bestselling pendants) comes before the dark band, the rest after it.
  const [firstRow, ...laterRows] = productRows;
  type Row = (typeof productRows)[number];
  const productRow = (row: Row, i: number, tint: boolean) => (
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
            <Link href={`/${locale}/products/${p.handle}`} className={s.card}>
              <Image
                src={p.image}
                alt={p.name}
                width={p.size}
                height={p.size}
                sizes="(max-width: 1199px) 16rem, 18rem"
                className={s.cardImg}
              />
              <span className={s.cardName}>{p.name}</span>
              <span className={s.cardPrice}>{formatLei(p.price, locale)}</span>
            </Link>
          </li>
        ))}
      </SwipeRow>
    </section>
  );

  return (
    <main>
      {/* Split hero: words on the left; on the right the lit T6 with three pendants, in a wash of the pendant colours,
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
      <section className={s.rangeBand} data-glow aria-label={hero.rangeLabel}>
        <SwipeRow className={s.range}>
          {hero.categories.map((cat) => (
            <li key={cat.href}>
              <Link href={cat.href} className={s.tile}>
                <Image src={cat.image} alt="" width={600} height={600} sizes="11rem" className={s.tileImg} />
                <span className={s.tileLabel}>{cat.label}</span>
              </Link>
            </li>
          ))}
        </SwipeRow>
      </section>

      {/* Bands go white, tint, white, tint, then dark: the page stays light for a while before the T6 band. */}
      {firstRow && productRow(firstRow, 0, false)}

      {/* What the coil is made of: three close-ups, a word and one fact each. */}
      <section className={s.made} data-glow aria-labelledby="made-title">
        <h2 id="made-title" className={s.rowTitle}>
          {made.title}
        </h2>
        <ul className={s.madeList}>
          {made.items.map((m) => (
            <li key={m.title} className={s.madeItem}>
              <Image src={m.image} alt={m.alt} width={1200} height={900} sizes="(max-width: 899px) 100vw, 25rem" className={s.madeImg} />
              <h3 className={s.madeTitle}>{m.title}</h3>
              <p className={s.madeText}>{m.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* The hero product on a dark band, so its LEDs glow: the 3D coil (store photo until it loads) on one side, facts, price and one button on the other. */}
      <section className={s.feature} aria-labelledby="feature-title">
        <div className={s.featureVisual}>
          <Coil3D photo={feature.photo} sizes="(max-width: 899px) 15rem, 22rem" label={feature.model} />
        </div>
        <div className={s.featureCopy}>
          <h2 id="feature-title" className={s.featureTitle}>
            {feature.title}
          </h2>
          <p className={s.featureText}>{feature.text}</p>
          <dl className={s.facts}>
            {feature.facts.map((f) => (
              <div key={f.label} className={s.fact}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
          <div className={s.buy}>
            <span className={s.featurePrice}>{formatLei(feature.price, locale)}</span>
            <Link href={feature.href} className={s.cta}>
              {feature.cta}
              <Arrow />
            </Link>
          </div>
        </div>
      </section>

      {/* After the dark band: the app (white), the other product rows (tint first, alternating), the showroom (white),
          then the tint service strip. */}
      {/* The app: what you do with the T6, on white; picking a light colour turns the glow behind it. */}
      <section className={s.app} data-glow aria-labelledby="app-title">
        <AppLight
          label={app.lightLabel}
          lights={app.lights}
          copy={
            <>
              <h2 id="app-title" className={s.rowTitle}>
                {app.title}
              </h2>
              <p className={s.appText}>{app.text}</p>
              <div>
                <h3 className={s.appLabel}>{app.groupsLabel}</h3>
                <ul className={s.groups}>
                  {app.groups.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              </div>
            </>
          }
          visual={
            <Image
              src={app.image.src}
              alt={app.image.alt}
              width={app.image.width}
              height={app.image.height}
              sizes="(max-width: 899px) 60vw, 20rem"
            />
          }
        />
      </section>

      {laterRows.map((row, i) => productRow(row, i + 1, i % 2 === 0))}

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
          <p className={s.appText}>{showroom.text}</p>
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
      <section className={s.service} data-glow aria-labelledby="service-title">
        <h2 id="service-title" className={s.rowTitle}>
          {service.title}
        </h2>
        <ul className={s.serviceList}>
          {service.items.map((item) => {
            const Icon = serviceIcon[item.icon] ?? Globe;
            return (
              <li key={item.title} className={s.serviceItem}>
                <Icon className={s.serviceIcon} />
                <h3 className={s.serviceTitle}>{item.title}</h3>
                <p className={s.serviceText}>{item.text}</p>
                {item.link && (
                  <a href={item.link.href} className={s.viewAll} target="_blank" rel="noopener noreferrer">
                    {item.link.label}
                    <Arrow />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <ScrollGlow />
    </main>
  );
}
