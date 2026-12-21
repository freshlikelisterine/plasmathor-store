"use client";

import { useEffect } from "react";

// Marks the section crossing the middle of the screen with data-active, so its soft colour glow
// (globals.css, [data-glow]) fades in while you read it and out when you scroll on. Renders nothing.
export function ScrollGlow() {
  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>("[data-glow]");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.target.toggleAttribute("data-active", e.isIntersecting);
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    sections.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}
