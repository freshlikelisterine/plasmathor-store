import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { getAbout, getHome } from "@/lib/content";
import { Arrow, Chat } from "@/components/Icons";
import { ScrollGlow } from "@/components/ScrollGlow";
import s from "./about.module.css";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { meta } = (await getAbout(locale)).t;
  return { title: meta.title, description: meta.description };
}

// Who makes these pieces: one line and a wide photo, the thinking behind them, what the shop makes, the showroom.
export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [{ t, cards }, { showroom }] = await Promise.all([getAbout(locale), getHome(locale)]);

  return (
    <main>
      <header className={s.head}>
        <h1 className={s.title}>{t.title}</h1>
        <p className={s.lead}>{t.lead}</p>
      </header>
      <Image
        src="/photos/coils/t5-dark-angle.webp"
        alt={t.photoAlt}
        width={2000}
        height={1333}
        sizes="100vw"
        className={s.wide}
        preload
      />

      <section className={s.ideas} data-glow aria-labelledby="ideas-title">
        <div className={s.copy}>
          <h2 id="ideas-title" className={s.sectionTitle}>
            {t.ideas.title}
          </h2>
          {t.ideas.text.map((p) => (
            <p key={p} className={s.text}>
              {p}
            </p>
          ))}
          <p className={s.note}>{t.note}</p>
        </div>
        <Image
          src="/photos/pyramids/home-silver-smoke.webp"
          alt={t.ideas.alt}
          width={2000}
          height={1333}
          sizes="(max-width: 899px) 100vw, 50vw"
          className={s.photo}
        />
      </section>

      <section className={s.range} data-glow aria-labelledby="range-title">
        <h2 id="range-title" className={s.sectionTitle}>
          {t.range.title}
        </h2>
        <ul className={s.cards}>
          {cards.map((c) => (
            <li key={c.href}>
              <Link href={c.href} className={s.card}>
                {c.photo && (
                  <Image {...c.photo} alt="" sizes="(max-width: 699px) 100vw, 50vw" className={s.cardPhoto} />
                )}
                <h3 className={s.cardTitle}>
                  {c.title}
                  <Arrow />
                </h3>
                <p className={s.text}>{c.text}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={s.showroom} data-glow aria-labelledby="showroom-title">
        <h2 id="showroom-title" className={s.sectionTitle}>
          {showroom.title}
        </h2>
        <p className={s.text}>{showroom.text}</p>
        <div className={s.actions}>
          <a href={showroom.callHref} className={s.cta}>
            {showroom.call}
            <Arrow />
          </a>
          <a href={showroom.writeHref} className={s.write} target="_blank" rel="noopener noreferrer">
            <Chat />
            {showroom.write}
          </a>
        </div>
      </section>
      <ScrollGlow />
    </main>
  );
}
