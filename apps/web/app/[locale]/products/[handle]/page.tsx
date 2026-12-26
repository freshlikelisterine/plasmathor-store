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
import { LightPhotos } from "@/components/LightPhotos";
import { ProductCard } from "@/components/ProductCard";
import { ServiceStrip } from "@/components/ServiceStrip";
import { SwipeRow } from "@/components/SwipeRow";
import { ScrollGlow } from "@/components/ScrollGlow";
import { Swatches } from "@/components/Swatches";
import { Drawing, drawingInset } from "@/components/Drawing";
import { Formula } from "@/components/Formula";
import { ProductMedia } from "@/components/ProductMedia";
import { OldPrice } from "@/components/OldPrice";
import { PreviewProvider } from "@/components/ProductPreview";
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
  const { product: p, gallery, options, t, shop, category, related, paired, story, service } = page;
  const price = formatLei(p.price, locale);
  const buyable = !p.soldOut && !p.from;

  return (
    <main className={s.page}>
      <section className={s.top}>
        <PreviewProvider>
        <ProductMedia key={p.handle} images={gallery} alt={p.name} size={p.size} label={t.photos} wide={story.wide} />

        <div className={s.info}>
          <h1 className={s.title}>{p.name}</h1>
          {story.summary && <p className={s.summary}>{story.summary}</p>}
          <p className={s.price}>
            {p.from ? shop.from.replace("{price}", price) : price}
            <OldPrice price={p.oldPrice ? formatLei(p.oldPrice, locale) : undefined} locale={locale} />
          </p>
          {options.length > 1 && (
            <Swatches
              options={options}
              current={p.handle}
              label={story.option ?? t.colour}
              locale={locale}
              named={story.named}
            />
          )}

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
                  {perk.href ? (
                    <Link href={perk.href} className={s.perk}>
                      <Icon className={s.perkIcon} />
                      {perk.text}
                      <Arrow className={s.perkArrow} />
                    </Link>
                  ) : (
                    <span className={s.perk}>
                      <Icon className={s.perkIcon} />
                      {perk.text}
                    </span>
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
        </PreviewProvider>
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

      {/* What it is: one photo, a few short paragraphs. */}
      {story.about && (
        <section className={s.about} aria-labelledby="about-title">
          <Image
            src={story.about.image}
            alt={story.about.alt}
            width={story.about.width}
            height={story.about.height}
            sizes="(min-width: 700px) 50vw, 100vw"
            className={s.aboutImg}
          />
          <div className={s.aboutCopy}>
            <h2 id="about-title" className={s.sectionTitle}>
              {story.about.title}
            </h2>
            {story.about.text.map((para) => (
              <p key={para} className={s.lead}>
                <Formula text={para} />
              </p>
            ))}
          </div>
        </section>
      )}

      {/* The family side by side: each piece with what it is made with and a line about it; the one shown is marked. */}
      {story.choices && (
        <section className={s.choices} aria-labelledby="choices-title">
          <div className={s.detailsHead}>
            <h2 id="choices-title" className={s.sectionTitle}>
              {story.choices.title}
            </h2>
            {story.choices.text && <p className={s.lead}>{story.choices.text}</p>}
          </div>
          <ul className={`${s.choiceList} ${story.choices.items.length % 4 === 1 ? s.byThree : ""}`}>
            {story.choices.items.map((c) => {
              const here = c.handle === p.handle;
              const body = (
                <>
                  <span className={s.choiceStone}>
                    <Image src={c.image} alt="" width={160} height={160} sizes="72px" className={s.choiceImg} />
                  </span>
                  <span className={s.choiceName}>{c.label}</span>
                  <span className={s.choiceMade}>
                    <Formula text={c.made} />
                  </span>
                  <span className={s.choiceText}>
                    <Formula text={c.text} />
                  </span>
                </>
              );
              return (
                <li key={c.handle} style={c.tone ? ({ "--stone": c.tone } as React.CSSProperties) : undefined}>
                  {here ? (
                    <span className={`${s.choice} ${s.choiceCurrent}`} aria-current="true">
                      {body}
                    </span>
                  ) : (
                    <Link href={`/${locale}/products/${c.handle}`} className={s.choice}>
                      {body}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* The models side by side, the one shown marked. On phones each row's label sits on its own line above the values. */}
      {story.compare && (
        <section className={s.compare} aria-labelledby="compare-title">
          <div className={s.detailsHead}>
            <h2 id="compare-title" className={s.sectionTitle}>
              {story.compare.title}
            </h2>
            {story.compare.text && <p className={s.lead}>{story.compare.text}</p>}
          </div>
          {/* The roles are spelled out because the layout changes display, which drops table semantics in Safari. */}
          <table
            className={s.compareTable}
            role="table"
            style={{ "--models": story.compare.models.length } as React.CSSProperties}
          >
            <thead role="rowgroup">
              <tr role="row">
                <td role="cell" className={s.compareCorner} />
                {story.compare.models.map((m) => (
                  <th
                    key={m.handle}
                    scope="col"
                    role="columnheader"
                    className={m.handle === p.handle ? s.compareHere : undefined}
                  >
                    <Image src={m.photo} alt="" width={400} height={400} sizes="12rem" className={s.compareImg} />
                    {m.handle === p.handle ? (
                      <span className={s.compareName}>{m.label}</span>
                    ) : (
                      <Link href={`/${locale}/products/${m.handle}`} className={s.compareName}>
                        {m.label}
                      </Link>
                    )}
                    <span className={s.comparePrice}>{formatLei(m.price, locale)}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody role="rowgroup">
              {story.compare.rows.map((r) => (
                <tr key={r.label} role="row">
                  <th scope="row" role="rowheader">
                    {r.label}
                  </th>
                  {r.values.map((v, i) => (
                    <td
                      key={options[i].handle}
                      role="cell"
                      className={options[i].handle === p.handle ? s.compareHere : undefined}
                    >
                      <span>
                        <Formula text={v} />
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* The piece in its light colours: dark photos on the dark band, photos on white on white. */}
      {story.lights && (
        <section className={story.lights.dark ? s.light : s.lightsWhite} aria-labelledby="lights-title">
          <LightPhotos
            label={story.lights.label}
            frames={story.lights.frames}
            width={story.lights.width}
            height={story.lights.height}
            dark={story.lights.dark}
            alt={p.name}
            copy={
              <>
                <h2 id="lights-title" className={s.sectionTitle}>
                  {story.lights.title}
                </h2>
                <p className={story.lights.dark ? s.lightsText : s.lead}>{story.lights.text}</p>
              </>
            }
          />
        </section>
      )}

      {/* Three photos with a line each: how it is made, or its parts up close. */}
      {[story.handmade, story.closer].map(
        (part, i) =>
          part && (
            <section key={i} className={`${s.hand} ${part === story.closer && story.closer?.wide ? s.handWide : ""}`} aria-labelledby={`hand-title-${i}`}>
              <h2 id={`hand-title-${i}`} className={s.sectionTitle}>
                {part.title}
              </h2>
              <p className={s.lead}>{part.text}</p>
              <SwipeRow className={s.handList}>
                {part.items.map((m) => (
                  <li key={m.title}>
                    <Image
                      src={m.image}
                      alt={m.alt}
                      width={1200}
                      height={1490}
                      sizes="(max-width: 699px) 80vw, 30vw"
                      className={s.handImg}
                    />
                    <h3 className={s.handItemTitle}>{m.title}</h3>
                    <p className={s.handItemText}>{m.text}</p>
                  </li>
                ))}
              </SwipeRow>
            </section>
          ),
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

      {/* The facts around a drawing of the piece, half on each side, leader lines pointing at it. Its size across is on
          the drawing, so that fact leaves the lists. Without a drawing: the two lists side by side. */}
      {story.details && (
        <section className={s.details} aria-labelledby="details-title">
          <div className={s.detailsHead}>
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
          {(() => {
            const facts = story.details.filter((d) => d.value !== story.measure);
            const pyramid = story.drawing === "pyramid";
            const bracelet = story.drawing === "bracelet";
            const drawn = story.drawing !== "torus" || !!story.measure; // the torus is also the default, so it needs its size
            const half = Math.ceil(facts.length / 2);
            // Each side splits the drawing's height into equal rows. A fact's leader line runs to the outline at that row's
            // height (`--inset`, see drawingInset).
            const side = (list: typeof facts, at: "left" | "right") => (
              <dl className={`${s.facts} ${s[at]}`} style={{ "--rows": list.length } as React.CSSProperties}>
                {list.map((d, k) => {
                  const y = (k + 0.5) / list.length - 0.5;
                  const inset = drawingInset(story.drawing, y, at);
                  return (
                    <div key={d.label} className={s.fact} style={{ "--inset": inset.toFixed(3) } as React.CSSProperties}>
                      <dt>{d.label}</dt>
                      <dd>
                        <Formula text={d.value} />
                      </dd>
                    </div>
                  );
                })}
              </dl>
            );
            return (
              <div className={`${s.spec} ${drawn ? s.withDrawing : ""} ${pyramid ? s.pyramidSpec : bracelet ? s.braceletSpec : ""}`}>
                {side(facts.slice(0, half), "left")}
                {drawn && <Drawing kind={story.drawing} className={s.drawing} />}
                {side(facts.slice(half), "right")}
                {story.measure && (
                  <p className={s.measure}>
                    <span>{story.measure}</span>
                  </p>
                )}
              </div>
            );
          })()}
        </section>
      )}

      {/* The thinking behind the piece: the dark band, its drawing large and faint behind the text. */}
      {story.idea && (
        <section className={s.idea} aria-labelledby="idea-title">
          <Drawing
            still
            kind={story.drawing}
            className={`${s.ideaTorus} ${story.drawing === "pyramid" ? s.ideaPyramid : story.drawing === "bracelet" ? s.ideaBracelet : ""}`}
          />
          <div className={s.ideaCopy}>
            <h2 id="idea-title" className={s.sectionTitle}>
              {story.idea.title}
            </h2>
            {story.idea.text.map((para) => (
              <p key={para} className={s.ideaText}>
                <Formula text={para} />
              </p>
            ))}
          </div>
          <ul className={`${s.people} ${story.idea.people.length === 4 ? s.byTwo : ""}`}>
            {story.idea.people.map((person) => (
              <li key={person.name} className={s.person}>
                <h3 className={s.personName}>{person.name}</h3>
                <p className={s.personText}>
                  <Formula text={person.text} />
                </p>
              </li>
            ))}
          </ul>
          {story.idea.note && <p className={s.ideaNote}>{story.idea.note}</p>}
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
