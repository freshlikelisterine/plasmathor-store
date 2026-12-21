"use client";

import { useEffect, useRef, type ReactNode } from "react";

/* A sideways-scrolling list that hints it can be swiped: the first time it comes into view it slides
   a little and back. Only when it actually overflows (phones), never with reduced motion. */
export function SwipeRow({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let timers: number[] = [];
    const stop = () => {
      timers.forEach(clearTimeout);
      timers = [];
      el.style.scrollSnapType = "";
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        if (el.scrollWidth <= el.clientWidth + 4 || el.scrollLeft > 0) return;
        timers.push(
          window.setTimeout(() => {
            el.style.scrollSnapType = "none"; // snapping would cancel the small slide
            el.scrollTo({ left: 56, behavior: "smooth" });
            timers.push(
              window.setTimeout(() => {
                el.scrollTo({ left: 0, behavior: "smooth" });
                timers.push(window.setTimeout(stop, 500));
              }, 550)
            );
          }, 400)
        );
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    el.addEventListener("pointerdown", stop, { once: true });

    return () => {
      io.disconnect();
      stop();
    };
  }, []);

  return (
    <ul ref={ref} className={className}>
      {children}
    </ul>
  );
}
