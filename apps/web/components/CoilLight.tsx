"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { CoilColours, FRAMES } from "./CoilColours";
import s from "./CoilLight.module.css";

// The light section of the T6 product page, on the dark band: the coil slowly changing colour, the app's words,
// and a colour picker. Choosing a colour shows the coil in it and stops the cycle.
export function CoilLight({
  copy,
  label,
  names,
  alt,
}: {
  copy: ReactNode;
  label: string;
  names: string[]; // one per frame, in FRAMES order
  alt: string;
}) {
  const [pick, setPick] = useState<number>();
  return (
    <div className={s.wrap}>
      <div className={s.visual}>
        <CoilColours alt={alt} sizes="(max-width: 899px) 17rem, 26rem" pick={pick} />
      </div>
      <div className={s.copy}>
        {copy}
        <fieldset className={s.picker}>
          <legend className={s.label}>{label}</legend>
          <div className={s.swatches}>
            {FRAMES.map((f, i) => (
              <label key={f.src} className={s.swatch}>
                <input type="radio" name="coil-light" checked={pick === i} onChange={() => setPick(i)} />
                <span
                  className={s.dot}
                  data-rainbow={i === FRAMES.length - 1 || undefined}
                  style={{ "--dot": f.led } as CSSProperties}
                  aria-hidden="true"
                />
                <span>{names[i]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}
