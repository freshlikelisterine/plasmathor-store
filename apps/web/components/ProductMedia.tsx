"use client";

import { useState } from "react";
import Image from "next/image";
import { usePreview } from "./ProductPreview";
import s from "./ProductMedia.module.css";

// The big photo with its thumbnails under it. A swatch being pointed at shows that colour's photo here instead.
// `wide` = the piece is much wider than tall: phones and tablets trim the white above and below it.
export function ProductMedia({
  images,
  alt,
  size,
  label,
  wide = false,
}: {
  images: string[];
  alt: string;
  size: number;
  label: string;
  wide?: boolean;
}) {
  const [active, setActive] = useState(0);
  const { photo } = usePreview();
  const shown = photo ?? images[active];

  return (
    <div className={s.media}>
      <div className={`${s.frame} ${wide ? s.wide : ""}`}>
        <div className={s.glow} aria-hidden="true" />
        <Image
          key={shown}
          src={shown}
          alt={alt}
          width={size}
          height={size}
          sizes="(min-width: 1000px) 40rem, (min-width: 700px) 45vw, 100vw"
          className={s.photo}
          priority={shown === images[0]}
        />
      </div>
      {images.length > 1 && (
        <ul className={s.thumbs} aria-label={label}>
          {images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                className={`${s.thumb} ${i === active ? s.current : ""}`}
                aria-pressed={i === active}
                aria-label={`${i + 1} / ${images.length}`}
                onClick={() => setActive(i)}
              >
                <Image src={src} alt="" width={160} height={160} sizes="80px" className={s.thumbImg} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
