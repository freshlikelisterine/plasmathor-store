"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { Photo } from "@/lib/content";
import "@fontsource/poppins/500.css"; // the name plate on the base is drawn in Poppins
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import s from "./Coil3D.module.css";


// The real-time 3D T6 (lib/coil, from the showcase), turning slowly by itself. Phones get a lighter renderer and fall back
// to the photo if they still cannot keep up. Three.js loads only when the band comes near the screen and
// renders only while it is on screen. The store photo shows until the first frame, and stays if WebGL is missing.
export function Coil3D({ photo, sizes, label }: { photo: Photo; sizes: string; label: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = wrap.current, cv = canvas.current;
    if (!el || !cv || !hasWebGL()) return;
    let stage: { setActive(on: boolean): void; dispose(): void } | null = null;
    let visible = false, cancelled = false, loading = false;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // phones and tablets get the light version of the renderer (see createCoilStage)
    const lite = matchMedia("(max-width: 899px), (pointer: coarse)").matches;
    // how much bigger the canvas is than the box, so the light fades out inside it: one value, in Coil3D.module.css
    const frame = parseFloat(getComputedStyle(cv).getPropertyValue("--frame")) || 1.5;

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (stage) stage.setActive(visible);
        else if (visible && !loading) {
          loading = true;
          import("@/lib/coil/stage.js").then(({ createCoilStage }) => {
            if (cancelled) return;
            stage = createCoilStage(cv, {
              reduceMotion,
              frame,
              lite,
              onFirstFrame: () => setReady(true),
              onAccent: (hex: string) => el.style.setProperty("--led", hex),
              // too slow even at the lowest setting: back to the photo, and free the GPU
              onGiveUp: () => {
                setReady(false);
                const s = stage;
                stage = null;
                loading = true; // never load again on this page
                setTimeout(() => s?.dispose(), 900); // after the photo has faded back in
              },
            });
            stage.setActive(visible);
          });
        }
      },
      { rootMargin: "300px 0px" }
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      stage?.dispose();
    };
  }, []);

  return (
    <div ref={wrap} className={s.wrap} data-ready={ready || undefined}>
      <div className={s.glow} aria-hidden="true" />
      <Image {...photo} sizes={sizes} className={s.photo} />
      <canvas ref={canvas} className={s.canvas} role="img" aria-label={label} />
    </div>
  );
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
