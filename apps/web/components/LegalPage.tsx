import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { getLegal, type LegalPageName, type LegalSection } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { Blocks, Rich } from "./LegalText";
import s from "./LegalPage.module.css";

type Props = { params: Promise<{ locale: string }> };

// Title and date on the tint, then the text in one readable column; on wide screens the list of
// sections stays beside it.
export function LegalLayout(props: {
  title: string;
  intro?: string;
  updated: string;
  tocLabel?: string;
  sections: LegalSection[];
  children?: ReactNode; // the withdrawal form goes between the intro and the sections
}) {
  const toc = props.tocLabel && props.sections.length > 3;
  return (
    <main>
      <header className={s.head}>
        <h1 className={s.title}>{props.title}</h1>
        <p className={s.updated}>{props.updated}</p>
      </header>
      <div className={toc ? s.bodyToc : s.body}>
        {toc && (
          <nav className={s.toc} aria-label={props.tocLabel}>
            <ul>
              {props.sections.map((sec) => (
                <li key={sec.id}>
                  <a href={`#${sec.id}`}>{sec.title}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <article className={s.text}>
          {props.intro && (
            <p className={s.intro}>
              <Rich text={props.intro} />
            </p>
          )}
          {props.children}
          {props.sections.map((sec) => (
            <section key={sec.id} id={sec.id} className={s.section} aria-labelledby={`${sec.id}-h`}>
              <h2 id={`${sec.id}-h`}>{sec.title}</h2>
              <Blocks blocks={sec.blocks} />
            </section>
          ))}
        </article>
      </div>
    </main>
  );
}

// Each legal route is two lines: its metadata and its page, both made here.
export function legalMetadata(page: LegalPageName) {
  return async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    if (!isLocale(locale)) return {};
    const c = await getLegal(locale, page);
    return { title: c.meta.title, description: c.meta.description };
  };
}

export function legalPage(page: LegalPageName) {
  return async function LegalRoute({ params }: Props) {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();
    const c = await getLegal(locale, page);
    return (
      <LegalLayout
        title={c.title}
        intro={c.intro}
        updated={`${c.updatedLabel} ${formatDate(c.updated, locale)}`}
        tocLabel={c.tocLabel}
        sections={c.sections}
      />
    );
  };
}
