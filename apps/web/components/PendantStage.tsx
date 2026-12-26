"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import type { HomeContent, StagePendant } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { Arrow } from "./Icons";
import { OldPrice } from "./OldPrice";
import s from "./PendantStage.module.css";

// One pendant hanging from the top of the band by its cord, over a ground in its own colour, with its name set large
// behind it (it shows through the ring). Picking another colour turns the ground and lets the new one swing to rest.
export function PendantStage({ t, pendants, locale }: { t: HomeContent["pendants"]; pendants: StagePendant[]; locale: Locale }) {
  const [{ cur, prev }, setShown] = useState({ cur: 0, prev: -1 });
  const p = pendants[cur];
  return (
    <section
      className={s.stage}
      style={{ "--ground": p.ground, "--tone": p.tone, "--letters": Math.max(p.label.length, 7) } as CSSProperties}
      aria-labelledby="pendants-title"
    >
      <div className={s.head}>
        <h2 id="pendants-title" className={s.title}>
          {t.title}
        </h2>
        <p className={s.text}>{t.text}</p>
      </div>

      <div className={s.scene}>
        <p key={p.handle} className={s.name} aria-hidden="true">
          {p.label}
        </p>
        <div className={s.pendant} role="img" aria-label={p.name}>
          {pendants.map((x, i) => (
            <Image
              key={x.handle}
              src={x.image}
              alt=""
              width={720}
              height={1051}
              sizes="(max-width: 899px) 19rem, 31rem"
              className={s.photo}
              data-state={i === cur ? "cur" : i === prev ? "prev" : undefined}
            />
          ))}
        </div>
      </div>

      <fieldset className={s.picker}>
        <legend className={s.srOnly}>{t.label}</legend>
        {pendants.map((x, i) => (
          <label key={x.handle} className={s.swatch} title={x.label}>
            <input
              type="radio"
              name="pendant-stage"
              aria-label={x.label}
              checked={i === cur}
              onChange={() => setShown({ cur: i, prev: cur })}
            />
            <Image src={x.swatch} alt="" width={120} height={120} sizes="56px" />
          </label>
        ))}
      </fieldset>

      <div className={s.buy}>
        <p className={s.price} aria-live="polite">
          <span>{p.label}</span>
          <span>
            {p.price}
            <OldPrice price={p.oldPrice} locale={locale} />
          </span>
        </p>
        <Link href={p.href} className={s.cta}>
          {t.cta}
          <Arrow />
        </Link>
        <Link href={t.href} className={s.all}>
          {t.all}
          <Arrow />
        </Link>
      </div>
    </section>
  );
}
