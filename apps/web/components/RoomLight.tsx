"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import type { StoryLights } from "@/lib/content";
import s from "./RoomLight.module.css";

// A lit piece photographed in a dark room, filling the band: the picked light fades in over the last one.
// `copy` goes above the colours, `buy` under them.
export function RoomLight({ lights, alt, copy, buy }: { lights: StoryLights; alt: string; copy: ReactNode; buy: ReactNode }) {
  const [{ cur, prev }, setShown] = useState({ cur: 0, prev: -1 });
  return (
    <div className={s.room}>
      <div className={s.photos} role="img" aria-label={`${alt}: ${lights.frames[cur].name}`}>
        {lights.frames.map((f, i) => (
          <Image
            key={f.image}
            src={f.image}
            alt=""
            width={lights.width}
            height={lights.height}
            sizes="(max-width: 899px) 150vw, 80vw"
            className={s.photo}
            data-state={i === cur ? "cur" : i === prev ? "prev" : undefined}
          />
        ))}
      </div>
      <div className={s.copy}>
        {copy}
        <fieldset className={s.picker}>
          <legend className={s.label}>
            {lights.label}: {lights.frames[cur].name}
          </legend>
          <div className={s.dots}>
            {lights.frames.map((f, i) => (
              <label key={f.image} className={s.dot} style={{ "--dot": f.led } as CSSProperties} title={f.name}>
                <input
                  type="radio"
                  name="room-light"
                  aria-label={f.name}
                  checked={i === cur}
                  onChange={() => setShown({ cur: i, prev: cur })}
                />
              </label>
            ))}
          </div>
        </fieldset>
        {buy}
      </div>
    </div>
  );
}
