"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { ProductOption } from "@/lib/content";
import { usePreview } from "./ProductPreview";
import s from "./Swatches.module.css";

// The same piece in its other colours: round crops of each photo. Each colour is its own page, so a swatch is a link
// that swaps the page in place (no jump to the top, no extra step in the back button). Pointing at one previews its name
// and its photo.
export function Swatches({
  options,
  current,
  label,
  locale,
  named = false,
}: {
  options: ProductOption[];
  current: string;
  label: string;
  locale: string;
  named?: boolean; // the name beside each photo, for models
}) {
  const chosen = options.find((o) => o.handle === current)?.label ?? "";
  const [preview, setPreview] = useState<string | null>(null);
  const { setPhoto } = usePreview();
  // Pointing at a swatch shows its name in the label and its photo in the big photo; leaving puts both back.
  const show = (o: ProductOption | null) => {
    setPreview(o?.label ?? null);
    setPhoto(o?.photo ?? null);
  };

  return (
    <div className={s.swatches}>
      <p className={s.label}>
        {label}: <span className={s.name}>{preview ?? chosen}</span>
      </p>
      {/* Even rows: eight across for the 16 bracelets, four across when the count splits into fours but not fives (8 stones), else five (10 colours). */}
      <ul
        className={`${s.list} ${named ? s.named : ""} ${options.length > 12 ? s.many : ""}`}
        style={{ "--cols": options.length > 12 ? 8 : options.length === 6 ? 6 : options.length % 4 === 0 && options.length % 5 !== 0 ? 4 : 5 } as React.CSSProperties}
        onPointerLeave={() => show(null)}
      >
        {options.map((o) => {
          const here = o.handle === current;
          const photo = (
            <Image src={o.image} alt="" width={112} height={112} sizes="112px" className={s.photo} />
          );
          return (
            <li key={o.handle}>
              {here ? (
                <span className={`${s.swatch} ${s.current}`} aria-current="true" title={o.label}>
                  {photo}
                  <span className={named ? s.text : s.hidden}>{o.label}</span>
                </span>
              ) : (
                <Link
                  href={`/${locale}/products/${o.handle}`}
                  replace
                  scroll={false}
                  className={`${s.swatch} ${o.soldOut ? s.soldOut : ""}`}
                  title={o.label}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") show(o); // a finger scrolling past must not swap the photo
                  }}
                  onFocus={() => show(o)}
                  onBlur={() => show(null)}
                >
                  {photo}
                  <span className={named ? s.text : s.hidden}>{o.label}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
