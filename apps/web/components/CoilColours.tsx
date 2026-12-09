"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import s from "./CoilColours.module.css";

// The T6 in the dark band, its LEDs slowly changing colour: five photos of the same coil (black lifted to the
// band's --black) that crossfade into each other. The new one fades in
// over the one before, so the light never dips. Runs only while on screen; reduced motion keeps the first colour.
// `pick` (product page): once someone chooses a colour, that frame fades in and the cycle stops.
export const FRAMES = [
  { src: "/photos/t6-colours/01-violet.webp", led: "#9b5cff" },
  { src: "/photos/t6-colours/02-blue.webp", led: "#4a6dff" },
  { src: "/photos/t6-colours/03-green.webp", led: "#2fd27a" },
  { src: "/photos/t6-colours/04-magenta.webp", led: "#ff3fb4" },
  { src: "/photos/t6-colours/05-rainbow.webp", led: "#ff7a45" },
];
const HOLD = 4500; // ms per colour, the 1.6 s fade included (CoilColours.module.css)

export function CoilColours({ alt, sizes, pick }: { alt: string; sizes: string; pick?: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [{ cur, prev }, setShown] = useState({ cur: 0, prev: -1 });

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
  }, [pick]);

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
