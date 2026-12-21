"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { languages } from "@/lib/i18n";
import type { FooterContent } from "@/lib/content";
import { Mark } from "./Mark";
import s from "./SiteFooter.module.css";

// Brand and contact on the left, three link columns on the right; the legal line and the language switch underneath.
// Client component only for the language links (same page, other language).
export function SiteFooter({ footer, locale }: { footer: FooterContent; locale: string }) {
  const pathname = usePathname();
  const inLanguage = (code: string) => pathname.replace(new RegExp(`^/${locale}(?=/|$)`), `/${code}`);
  const { contact } = footer;

  return (
    <footer className={s.footer} aria-label={footer.label}>
      <div className={s.top}>
        <div className={s.brandCol}>
          <Link href={`/${locale}`} className={s.brand}>
            <span className={s.mark}>
              <Mark stroke={13} />
            </span>
            PlasmaThor
          </Link>
          <p className={s.tagline}>{footer.tagline}</p>
          <address className={s.contact}>
            <a href={contact.phoneHref}>{contact.phone}</a>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
            <span>{contact.hours}</span>
            <span>{contact.showroom}</span>
          </address>
        </div>

        {footer.columns.map((col) => (
          <nav key={col.title} className={s.col} aria-label={col.title}>
            <h2 className={s.colTitle}>{col.title}</h2>
            <ul className={s.links}>
              {col.links.map((l) => (
                <li key={l.href}>
                  {l.href.startsWith("http") ? (
                    <a href={l.href} target="_blank" rel="noopener noreferrer" className={s.link}>
                      {l.label}
                    </a>
                  ) : (
                    <Link href={l.href} className={s.link}>
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      {/* ANPC SAL pictogram, required on the home page (Ordinul ANPC 270/2026): ANPC's own file, undistorted, in a
          250 x 50 px area, linking to the SAL complaints platform. The SOL pictogram was dropped (EU ODR platform
          closed 20 July 2025). */}
      <div className={s.legal}>
        <a href={footer.sal.href} target="_blank" rel="noopener noreferrer" className={s.sal}>
          <Image src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/legal/anpc-sal.png`} alt={footer.sal.alt} width={201} height={50} unoptimized />
        </a>
      </div>

      <div className={s.bottom}>
        <p className={s.company}>
          © {new Date().getFullYear()} {footer.company}
        </p>
        <ul className={s.languages} aria-label={footer.language}>
          {languages.map((lang) => (
            <li key={lang.code}>
              <Link
                href={inLanguage(lang.code)}
                hrefLang={lang.code}
                lang={lang.code}
                className={s.language}
                aria-current={lang.code === locale ? "true" : undefined}
              >
                {lang.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
