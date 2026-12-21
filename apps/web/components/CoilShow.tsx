"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import { FRAMES, useCoilCycle } from "./CoilColours";
import s from "./CoilShow.module.css";

// The T6 band on the home page: the coil large, its LEDs slowly changing colour, a soft glow of that colour round it,
// and the words beside it.
export function CoilShow({ alt, children }: { alt: string; children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const { cur, prev } = useCoilCycle(wrap);
  return (
    <div ref={wrap} className={s.show} style={{ "--glow": FRAMES[cur].led } as CSSProperties}>
      <div className={s.visual}>
        <div className={s.light} aria-hidden="true" />
        <div className={s.coil} role="img" aria-label={alt}>
          {FRAMES.map((f, i) => (
            <Image
              key={f.src}
              src={f.src}
              alt=""
              width={1200}
              height={1800}
              sizes="(max-width: 899px) 20rem, 33rem"
              className={s.frame}
              data-state={i === cur ? "cur" : i === prev ? "prev" : undefined}
            />
          ))}
        </div>
      </div>
      <div className={s.copy}>{children}</div>
    </div>
  );
}
