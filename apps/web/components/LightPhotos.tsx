"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import s from "./LightPhotos.module.css";

// The same piece photographed in its light colours, with a picker: the chosen photo fades in over the last one.
// On white, or on the dark band (`dark`).
export function LightPhotos({
  copy,
  label,
  frames,
  width,
  height,
  alt,
  dark = false,
}: {
  copy: ReactNode;
  label: string;
  frames: { image: string; name: string; led: string }[];
  width: number;
  height: number;
  alt: string;
  dark?: boolean;
}) {
  const [{ cur, prev }, setShown] = useState({ cur: 0, prev: -1 });
  return (
    <div className={`${s.wrap} ${dark ? s.dark : ""}`}>
      <div
        className={s.photos}
        role="img"
        aria-label={`${alt}: ${frames[cur].name}`}
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        {frames.map((f, i) => (
          <Image
            key={f.image}
            src={f.image}
            alt=""
            width={width}
            height={height}
            sizes="(min-width: 900px) 42rem, 100vw"
            className={s.photo}
            data-state={i === cur ? "cur" : i === prev ? "prev" : undefined}
          />
        ))}
      </div>
      <div>
        {copy}
        <fieldset className={s.picker}>
          <legend className={s.label}>{label}</legend>
          <div className={s.swatches}>
            {frames.map((f, i) => (
              <label key={f.image} className={s.swatch}>
                <input type="radio" name="light-photo" checked={i === cur} onChange={() => setShown({ cur: i, prev: cur })} />
                <span className={s.dot} style={{ "--dot": f.led } as CSSProperties} aria-hidden="true" />
                <span>{f.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}
