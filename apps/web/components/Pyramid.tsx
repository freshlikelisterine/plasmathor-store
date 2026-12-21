import { useId } from "react";
import s from "./Pyramid.module.css";

// A line drawing of a small orgone pyramid seen from the front, at its true proportions (9.5 cm base, 6 cm high):
// the outline, the pyrite layer at the base, stones above it, the vial in the centre and the gold coil wound round it,
// a light running up the coil. In the text colour. The outline runs from (10, 116) to (190, 116) with its tip at
// (100, 2): the facts beside it point at its sides (see the details section of the product page).

const BASE = 116;
const TIP = 2;
const edge = (y: number) => (90 * (y - TIP)) / (BASE - TIP); // half the width at height y

// The stone chips: packed in the layer above the pyrite, kept clear of the vial and the sides. A fixed seed, so the
// drawing is the same on every visit (and on the server and in the browser).
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const chips: string[] = (() => {
  const rand = seeded(7);
  const out: string[] = [];
  for (let y = 52; y <= 90; y += 7) {
    const shift = ((y - 52) / 7) % 2 ? 4 : 0;
    for (let x = 10 + shift; x <= 190; x += 8.5) {
      const cx = x + (rand() - 0.5) * 3;
      const cy = y + (rand() - 0.5) * 3;
      const r = 2.2 + rand() * 1.6;
      if (Math.abs(cx - 100) < 13 || Math.abs(cx - 100) > edge(cy) - r - 3) continue;
      // An irregular rounded chip: six corners at uneven distances, joined by curves through their midpoints.
      const turn = rand() * Math.PI;
      const pts = Array.from({ length: 6 }, (_, k) => {
        const a = turn + (k * Math.PI) / 3;
        const d = r * (0.7 + rand() * 0.45);
        return [cx + d * Math.cos(a), cy + d * 0.8 * Math.sin(a)];
      });
      const mid = (k: number) => {
        const [x1, y1] = pts[k % 6];
        const [x2, y2] = pts[(k + 1) % 6];
        return `${((x1 + x2) / 2).toFixed(2)} ${((y1 + y2) / 2).toFixed(2)}`;
      };
      out.push(
        `M${mid(5)}` + pts.map(([px, py], k) => `Q${px.toFixed(2)} ${py.toFixed(2)} ${mid(k)}`).join("") + "Z",
      );
    }
  }
  return out;
})();

// The coil: one wire wound round the vial, a rounded dome near the tip that opens into a straight spiral. Seen
// slightly from above, so each turn is a flat ellipse: the half behind the vial is drawn faint, the half in front full.
const COIL_TOP = 18;
const COIL_BOTTOM = 100;
const COIL_TURNS = 13;
const COIL_R = 9;
const STEPS = COIL_TURNS * 24;

const coilPoint = (i: number) => {
  const t = i / STEPS; // 0 at the top, 1 at the bottom
  const a = t * COIL_TURNS * 2 * Math.PI;
  const r = COIL_R * Math.min(1, 0.12 + t / 0.36); // a cone over the top third, then straight
  const y = COIL_TOP + (COIL_BOTTOM - COIL_TOP) * t + 2.4 * (r / COIL_R) * Math.sin(a);
  return { x: 100 + r * Math.cos(a), y, front: Math.sin(a) >= 0 };
};

const coilPoints = Array.from({ length: STEPS + 1 }, (_, i) => coilPoint(i));
const xy = (p: { x: number; y: number }) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;

// The front and back halves as two paths of separate strokes.
function coilHalf(front: boolean): string {
  let d = "";
  for (let i = 1; i < coilPoints.length; i++) {
    const a = coilPoints[i - 1];
    const b = coilPoints[i];
    if (b.front !== front && a.front !== front) continue;
    d += a.front === front && i > 1 && coilPoints[i - 2].front === front ? `L${xy(b)}` : `M${xy(a)}L${xy(b)}`;
  }
  return d;
}

const coilBack = coilHalf(false);
const coilFront = coilHalf(true);
// The whole wire from the bottom up, for the light that climbs it.
const coilWire = `M${[...coilPoints].reverse().map(xy).join("L")}`;

// The light is one dash moved along the wire, in the wire's real length. The gap after it is longer than the wire, so a
// second one can never show, and the offsets stay above zero: Safari does not handle negative ones reliably.
const wire = coilPoints.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - coilPoints[i].x, p.y - coilPoints[i].y), 0);
const GLINT = wire * 0.05;
const PERIOD = GLINT + wire * 2;
const glintStyle = {
  strokeDasharray: `${GLINT.toFixed(1)} ${(wire * 2).toFixed(1)}`,
  "--from": (PERIOD + GLINT).toFixed(1), // just before the wire's start
  "--to": (PERIOD - wire * 0.98).toFixed(1), // at the tip
} as React.CSSProperties;

// `still` leaves the light out: for the large faint copy behind text, so only one drawing on a page moves.
export function Pyramid({ className, still = false }: { className?: string; still?: boolean }) {
  const id = useId();
  const dots = `${id}-pyrite`;
  return (
    <svg
      className={`${s.pyramid} ${className ?? ""}`}
      viewBox="0 0 200 118"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={dots} width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="4" cy="3.8" r="0.55" fill="currentColor" stroke="none" />
        </pattern>
      </defs>
      {/* Pyrite: the dotted layer at the base. */}
      <path
        d={`M${100 - edge(94)} 94H${100 + edge(94)}L190 ${BASE}H10Z`}
        fill={`url(#${dots})`}
        stroke="none"
        opacity="0.45"
      />
      <path d={`M${100 - edge(94)} 94H${100 + edge(94)}`} strokeWidth="0.6" opacity="0.5" />
      {/* The stone chips. */}
      <path d={chips.join("")} strokeWidth="0.55" opacity="0.5" strokeLinejoin="round" />
      {/* The vial, then the coil round it: back half faint, front half full, a glint of light climbing the wire. */}
      <rect x="95" y="38" width="10" height="66" rx="5" strokeWidth="0.8" opacity="0.5" />
      <path d={coilBack} strokeWidth="0.6" opacity="0.3" strokeLinecap="round" />
      <path d={coilFront} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
      {!still && (
        <g className={s.glint} style={glintStyle} strokeLinecap="round" strokeLinejoin="round">
          <path d={coilWire} strokeWidth="5" opacity="0.25" />
          <path d={coilWire} strokeWidth="2" />
        </g>
      )}
      {/* The outline. */}
      <path d={`M100 ${TIP}L190 ${BASE}H10Z`} strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}
