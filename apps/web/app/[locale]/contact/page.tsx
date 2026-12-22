import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { getContact, getFooter, getHome } from "@/lib/content";
import { Arrow } from "@/components/Icons";
import s from "./contact.module.css";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { meta } = await getContact(locale);
  return { title: meta.title, description: meta.description };
}

// Every way to reach the shop, each in its own card.
export default async function ContactPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [t, { contact, company }, { showroom }] = await Promise.all([getContact(locale), getFooter(locale), getHome(locale)]);

  return (
    <main className={s.page}>
      <h1 className={s.title}>{t.title}</h1>
      <div className={s.grid}>
        <section className={s.card}>
          <h2 className={s.label}>{t.phone}</h2>
          <a href={contact.phoneHref} className={s.value}>
            {contact.phone}
          </a>
          <p className={s.text}>{contact.hours}</p>
        </section>
        <section className={s.card}>
          <h2 className={s.label}>{t.email}</h2>
          <a href={`mailto:${contact.email}`} className={s.value}>
            {contact.email}
          </a>
          <p className={s.text}>{t.order}</p>
        </section>
        <section className={s.card}>
          <h2 className={s.label}>{t.whatsapp}</h2>
          <a href={showroom.writeHref} className={s.value} target="_blank" rel="noopener noreferrer">
            {t.whatsappCta}
            <Arrow />
          </a>
          <p className={s.text}>{contact.hours}</p>
        </section>
        <section className={s.card}>
          <h2 className={s.label}>{t.showroom}</h2>
          <p className={s.text}>{showroom.text}</p>
        </section>
        <section className={`${s.card} ${s.wide}`}>
          <h2 className={s.label}>{t.company}</h2>
          <p className={s.text}>{company}</p>
        </section>
      </div>
    </main>
  );
}
