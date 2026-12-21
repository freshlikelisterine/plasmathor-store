"use client";

import { useEffect, useState } from "react";
import { isLocale, type Locale } from "@/lib/i18n";
import type { NotFoundContent } from "@/lib/content";
import { Mark } from "./Mark";
import { Arrow } from "./Icons";
import s from "./NotFoundView.module.css";

// The language comes from the first part of the address (/ro/..., /it/...); English otherwise.
function localeFromPath(): Locale {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const path = window.location.pathname.slice(base.length);
  const first = path.split("/")[1] ?? "";
  return isLocale(first) ? first : "en";
}

export function NotFoundView({ text }: { text: Record<Locale, NotFoundContent> }) {
  const [locale, setLocale] = useState<Locale>("en");

  useEffect(() => {
    const found = localeFromPath();
    setLocale(found);
    document.documentElement.lang = found;
    document.title = `${text[found].title} | PlasmaThor`;
  }, [text]);

  const t = text[locale];
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

  return (
    <main className={s.page}>
      <a href={`${base}/${locale}/`} className={s.mark} aria-label="PlasmaThor">
        <Mark />
      </a>
      <h1 className={s.title}>{t.title}</h1>
      <p className={s.text}>{t.text}</p>
      <a href={`${base}/${locale}/`} className={s.cta}>
        {t.cta}
        <Arrow />
      </a>
    </main>
  );
}
