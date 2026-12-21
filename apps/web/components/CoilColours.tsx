"use client";

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import Image from "next/image";
import s from "./CoilColours.module.css";

// The T6 on a dark ground, its LEDs slowly changing colour: five photos of the same coil (black lifted to the
// band's --black) that crossfade into each other. The new one fades in
// over the one before, so the light never dips. Runs only while on screen; reduced motion keeps the first colour.
// `pick` (product page): once someone chooses a colour, that frame fades in and the cycle stops.
export const FRAMES = [
  { src: "/photos/t6-colours/violet.webp", led: "#9b5cff" },
  { src: "/photos/t6-colours/blue.webp", led: "#4a6dff" },
  { src: "/photos/t6-colours/green.webp", led: "#2fd27a" },
  { src: "/photos/t6-colours/magenta.webp", led: "#ff3fb4" },
  { src: "/photos/t6-colours/rainbow.webp", led: "#ff7a45" },
];
const HOLD = 4500; // ms per colour, the 1.6 s fade included (CoilColours.module.css)

// Which frame shows and which one lies under it: cycling while `wrap` is on screen, or resting on `pick`.
export function useCoilCycle(wrap: RefObject<HTMLElement | null>, pick?: number) {
  const [shown, setShown] = useState({ cur: 0, prev: -1 });

  useEffect(() => {
    if (pick === undefined) return;
    setShown(({ cur }) => (cur === pick ? { cur, prev: -1 } : { cur: pick, prev: cur }));
  }, [pick]);

  useEffect(() => {
    const el = wrap.current;
    if (!el || pick !== undefined || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: number | undefined;
    const next = () => setShown(({ cur }) => ({ cur: (cur + 1) % FRAMES.length, prev: cur }));
    const io = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting) timer = window.setInterval(next, HOLD);
    });
    io.observe(el);
    return () => {
      clearInterval(timer);
      io.disconnect();
    };
  }, [wrap, pick]);

  return shown;
}

export function CoilColours({ alt, sizes, pick }: { alt: string; sizes: string; pick?: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const { cur, prev } = useCoilCycle(wrap, pick);

  return (
    <div ref={wrap} className={s.wrap} role="img" aria-label={alt} style={{ "--led": FRAMES[cur].led } as CSSProperties}>
      <div className={s.glow} aria-hidden="true" />
      {FRAMES.map((f, i) => (
        <Image
          key={f.src}
          src={f.src}
          alt=""
          width={840}
          height={1260}
          sizes={sizes}
          className={s.frame}
          data-state={i === cur ? "cur" : i === prev ? "prev" : undefined}
        />
      ))}
    </div>
  );
}
