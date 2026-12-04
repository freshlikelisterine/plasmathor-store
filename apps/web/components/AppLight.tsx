"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import s from "./AppLight.module.css";

// The colour picker of the Akasha Core app section: choosing a light colour turns the glow behind the T6 to it.
// The words and the photo come in as children / props; this only holds the chosen colour.
const glow: Record<string, string> = {
  green: "rgb(90 210 90 / 0.5)",
  red: "rgb(235 60 60 / 0.45)",
  blue: "rgb(60 100 240 / 0.45)",
  cyan: "rgb(40 200 220 / 0.45)",
  magenta: "rgb(225 50 180 / 0.45)",
};

export function AppLight({
  label,
  lights,
  copy,
  visual,
}: {
  label: string;
  lights: { key: string; label: string }[];
  copy: ReactNode;
  visual: ReactNode;
}) {
  const [light, setLight] = useState("rainbow");
  return (
    <div className={s.wrap} data-light={light} style={{ "--glow": glow[light] ?? "transparent" } as CSSProperties}>
      <div className={s.copy}>
        {copy}
        <fieldset className={s.picker}>
          <legend className={s.label}>{label}</legend>
          <div className={s.swatches}>
            {lights.map((l) => (
              <label key={l.key} className={s.swatch} title={l.label}>
                <input
                  type="radio"
                  name="app-light"
                  value={l.key}
                  checked={light === l.key}
                  onChange={() => setLight(l.key)}
                />
                <span className={s.dot} data-key={l.key} aria-hidden="true" />
                <span className={s.name}>{l.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className={s.visual}>
        <div className={s.glow} aria-hidden="true" />
        {visual}
      </div>
    </div>
  );
}
