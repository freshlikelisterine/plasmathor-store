import { useId } from "react";
import s from "./Bracelet.module.css";

// A line drawing of a plasma bracelet lying flat, seen from the front and a little above, like its photos: a tube bent
// into a ring, the braid crossing over it, a steel clasp at the front and a soft light going round inside the tube.
// It is worked out as a real 3D tube, so the braid tightens towards the edges by itself. In the text colour;
// `--clasp` = the colour behind the drawing. The ring's outline is an ellipse of 97 by 57 round (100, 62): the facts
// beside it point at it (see the details section of the product page).

const CX = 100;
const CY = 62;
const RING = 88; // from the centre to the middle of the tube
const TUBE = 9;
const UP = 0.55; // how far above the bracelet we stand: 0 = level with it, 1 = straight over it
const LEVEL = Math.sqrt(1 - UP * UP);
const FRONT = Math.PI / 2;
const CLASP = 0.35; // half the clasp's length, as an angle

// A point on a tube of radius `r`: `a` = how far round the ring, `b` = how far round the tube.
const point = (a: number, b: number, r: number) => {
  const out = RING + r * Math.cos(b);
  return `${(CX + out * Math.cos(a)).toFixed(2)} ${(CY + out * Math.sin(a) * UP - r * Math.sin(b) * LEVEL).toFixed(2)}`;
};
// The side of the tube that faces us; its two edges are a quarter turn either way.
const facing = (a: number) => Math.atan2(UP, Math.sin(a) * LEVEL);
const line = (points: string[]) => `M${points.join("L")}`;
const range = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

// Along the ring at a fixed place on the visible side: -1 and 1 = the edges, 0 = the middle.
const along = (from: number, to: number, side: number, r: number, n = 24) =>
  range(from, to, n).map((a) => point(a, facing(a) + (side * Math.PI) / 2, r));
// Across the visible side, edge to edge.
const across = (a: number, r: number) => range(-1, 1, 12).map((k) => point(a, facing(a) + (k * Math.PI) / 2, r));

// The braid: threads winding round the tube both ways, only where they face us and not under the clasp.
const THREADS = 11;
const TWIST = 9;
const START = FRONT + CLASP;
const END = FRONT + 2 * Math.PI - CLASP;
const braid = ([1, -1] as const).map((way) =>
  Array.from({ length: THREADS }, (_, k) => {
    let d = "";
    let drawing = false;
    for (const a of range(START, END, 560)) {
      const b = (k * 2 * Math.PI) / THREADS + way * TWIST * a;
      const seen = Math.cos(b - facing(a)) > 0;
      if (seen) d += `${drawing ? "L" : "M"}${point(a, b, TUBE)}`;
      drawing = seen;
    }
    return d;
  }).join("")
);

const edges = [-1, 1].map((side) => line(along(START, END, side, TUBE, 120)));

// The clasp: a slightly thicker sleeve in two parts, with its lever and the pin that holds it.
const METAL = TUBE + 1.6;
const A = FRONT - CLASP;
const B = FRONT + CLASP;
const sleeve = `${line([...along(A, B, -1, METAL), ...across(B, METAL), ...along(B, A, 1, METAL), ...across(A, METAL).reverse()])}Z`;
const seam = line(across(FRONT - 0.14, METAL));
const shine = line(along(A + 0.05, FRONT - 0.18, 0.45, METAL)) + line(along(FRONT - 0.09, B - 0.06, 0.45, METAL));
const lever = line(along(FRONT - 0.14, FRONT + 0.22, -0.45, METAL));
const [pinX, pinY] = point(FRONT + 0.25, facing(FRONT + 0.25) - 0.45 * FRONT, METAL).split(" ");

// The light runs inside the tube along its middle: a streak of plasma with a bright head and a long tail. It is a row of
// round glows that overlap, each fading to nothing at its rim, so no edge shows anywhere. No filter or mask: both are
// slow or unreliable in Safari.
const TOP = CY - RING * UP;
const BOTTOM = CY + RING * UP;
const half = `A${RING} ${(RING * UP).toFixed(1)} 0 0 1 ${CX}`;
const inside = `M${CX} ${BOTTOM.toFixed(1)}${half} ${TOP.toFixed(1)}${half} ${BOTTOM.toFixed(1)}Z`; // from the front, clockwise
const ROUND = 8; // seconds for one round

const TAIL = [30, 200, 215]; // turquoise
const BODY = [122, 60, 240]; // violet
const HEAD = [236, 64, 200]; // pink
const mix = (t: number) => {
  const [from, to, k] = t < 0.5 ? [TAIL, BODY, t * 2] : [BODY, HEAD, t * 2 - 1];
  return `rgb(${from.map((c, i) => Math.round(c + (to[i] - c) * k)).join(" ")})`;
};
const ease = (x: number) => x * x * (3 - 2 * x);

// `behind` = how far behind the front it follows, as a share of the ring. From the tail to the front.
const GLOWS = 48;
const glows = Array.from({ length: GLOWS }, (_, i) => {
  const u = 1 - i / (GLOWS - 1); // 1 at the tail's end, 0 at the front
  const front = ease(Math.min(1, (u + 0.02) / 0.13)); // the front fades in too
  const tail = Math.min(1, ((1 - u) / 0.75) ** 0.9);
  return { behind: 0.46 * u, r: 6.5 + 4.5 * (1 - u) ** 0.8, colour: mix((1 - u) ** 0.9), opacity: 0.72 * front * tail };
}).filter((g) => g.opacity > 0.004);
// How a glow fades from its centre to its rim: a bell curve.
const FADE = [0, 0.2, 0.4, 0.6, 0.8, 1].map((at) => [at, at === 1 ? 0 : Math.exp(-4.5 * at * at)]);

// `still` leaves the light out: for the large faint copy behind text.
export function Bracelet({ className, still = false }: { className?: string; still?: boolean }) {
  const id = useId();
  return (
    <svg
      className={className}
      viewBox="0 0 200 124"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {/* The tube's body, a breath of colour. */}
      <path d={inside} strokeWidth={TUBE * 2} opacity="0.07" />
      {!still && (
        <g className={s.light} stroke="none">
          {glows.map((g, i) => (
            <g key={i}>
              <radialGradient id={`${id}-${i}`}>
                {FADE.map(([at, strength]) => (
                  <stop key={at} offset={at} stopColor={g.colour} stopOpacity={(strength * g.opacity).toFixed(3)} />
                ))}
              </radialGradient>
              <circle r={g.r.toFixed(1)} fill={`url(#${id}-${i})`}>
                <animateMotion
                  path={inside}
                  dur={`${ROUND}s`}
                  begin={`${(g.behind * ROUND - ROUND).toFixed(3)}s`}
                  repeatCount="indefinite"
                />
              </circle>
            </g>
          ))}
        </g>
      )}
      <path d={braid[0]} strokeWidth="0.5" opacity="0.6" />
      <path d={braid[1]} strokeWidth="0.5" opacity="0.6" />
      <path d={edges.join("")} strokeWidth="1.2" />
      <path d={sleeve} strokeWidth="1.2" fill="var(--clasp, #f9fbfd)" />
      <path d={shine} strokeWidth="0.7" opacity="0.4" />
      {/* The clasp catches the light while it passes underneath: the front is where each round starts and ends. */}
      {!still && (
        <path d={shine} strokeWidth="1.4" stroke={mix(0.8)} opacity="0" className={s.light}>
          <animate
            attributeName="opacity"
            values="0.4;0.8;0;0;0.4"
            keyTimes="0;0.06;0.24;0.92;1"
            dur={`${ROUND}s`}
            repeatCount="indefinite"
          />
        </path>
      )}
      <path d={seam} strokeWidth="1" />
      <path d={lever} strokeWidth="0.8" />
      <circle cx={pinX} cy={pinY} r="1.1" strokeWidth="0.7" />
    </svg>
  );
}
