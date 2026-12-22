import s from "./Medallion.module.css";

// A line drawing of the round pendants seen from the front: the steel rim with its ring, and the symbol of the piece
// inside it, in the text colour. Light spreads through the symbol's own lines from its centre outwards (from the foot
// of the trunk on the tree). `still` leaves the light out: for the large faint copy behind text.

export type MedallionSymbol = "seed" | "flower" | "tree";

const RIM = 90;
const FACE = 73; // the round face inside the rim

type P = [number, number];
const n = (v: number) => v.toFixed(2);
const circle = ([x, y]: P, r: number) => `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

// Seven circles: one in the middle, six around it, each through the middle's centre.
const seed = [
  circle([0, 0], 32),
  ...Array.from({ length: 6 }, (_, i) => {
    const a = ((i * 60 - 90) * Math.PI) / 180;
    return circle([32 * Math.cos(a), 32 * Math.sin(a)], 32);
  }),
];

// The same circles carried on over the whole face, cut off at its edge, as on the piece.
const F = 21;
const flower: string[] = [];
for (let row = -5; row <= 5; row++) {
  for (let col = -5; col <= 5; col++) {
    const c: P = [(row * F * Math.sqrt(3)) / 2, (col + (row & 1) / 2) * F];
    if (Math.hypot(c[0], c[1]) < FACE + F) flower.push(circle(c, F));
  }
}

// The tree: every branch splits in two, bending as it grows, thinner each time, a leaf at the end of each twig and one
// where it forks. Trunk and leaves are filled, everything else is a line.
type Mark = { d: string; w: number; solid?: boolean };
function leaf([x, y]: P, angle: number, size: number): Mark {
  const tip: P = [x + size * Math.cos(angle), y + size * Math.sin(angle)];
  const side = (k: number) => {
    const m: P = [x + size * 0.5 * Math.cos(angle) + k * Math.sin(angle), y + size * 0.5 * Math.sin(angle) - k * Math.cos(angle)];
    return `${n(m[0])} ${n(m[1])}`;
  };
  return { d: `M${n(x)} ${n(y)}Q${side(size * 0.42)} ${n(tip[0])} ${n(tip[1])}Q${side(-size * 0.42)} ${n(x)} ${n(y)}Z`, w: 0.3, solid: true };
}
function grow([x, y]: P, angle: number, length: number, depth: number, bend: number, out: Mark[]) {
  const end: P = [x + length * Math.cos(angle), y + length * Math.sin(angle)];
  if (Math.hypot(end[0], end[1]) > FACE - 8) {
    out.push(leaf([x, y], angle, 6.5));
    return;
  }
  const mid: P = [x + length * 0.55 * Math.cos(angle - bend), y + length * 0.55 * Math.sin(angle - bend)];
  out.push({ d: `M${n(x)} ${n(y)}Q${n(mid[0])} ${n(mid[1])} ${n(end[0])} ${n(end[1])}`, w: [0.8, 1.2, 1.9, 3, 4.4][depth] });
  if (depth < 3) out.push(leaf(mid, angle + (bend > 0 ? 1 : -1) * 0.95, 5.5));
  if (depth === 0) {
    out.push(leaf(end, angle, 6.5));
    return;
  }
  grow(end, angle - 0.36, length * 0.78, depth - 1, 0.3, out);
  grow(end, angle + 0.36, length * 0.78, depth - 1, -0.3, out);
}
const tree: Mark[] = [
  { d: "M-6.5 9C-5 22-5 31-21 39C-11 38-4 41 0 49C4 41 11 38 21 39C5 31 5 22 6.5 9C3 6-3 6-6.5 9Z", w: 0.6, solid: true },
];
for (const [lean, length] of [
  [-1.22, 25],
  [-0.62, 24],
  [0, 21],
  [0.62, 24],
  [1.22, 25],
]) {
  grow([lean * 3.6, 11 - Math.abs(lean)], lean - Math.PI / 2, length, 4, lean * 0.25, tree);
}
// The roots, one side and its mirror image, out to the edge of the face.
for (const k of [-1, 1]) {
  for (const [w, x0, y0, x1, y1, x2, y2] of [
    [2.6, 15, 38, 34, 38, 63, 47],
    [1.6, 36, 40, 44, 47, 54, 55],
    [2.4, 10, 39, 24, 45, 41, 66],
    [1.3, 25, 48, 28, 57, 28, 71],
    [2.2, 3, 44, 9, 53, 14, 76],
    [1.2, 9, 56, 6, 63, 3, 76],
  ]) {
    tree.push({ d: `M${k * x0} ${y0}Q${k * x1} ${y1} ${k * x2} ${y2}`, w });
  }
}

const symbols: Record<MedallionSymbol, Mark[]> = {
  seed: seed.map((d) => ({ d, w: 1.1 })),
  flower: flower.map((d) => ({ d, w: 0.8 })),
  tree,
};

export function Medallion({
  symbol,
  className,
  still = false,
  loop = true,
}: {
  symbol: MedallionSymbol;
  className?: string;
  still?: boolean;
  loop?: boolean; // the pendant's ring; a painting has none
}) {
  const lines = symbols[symbol];
  const from = symbol === "tree" ? 42 : 0; // where the light starts, down from the centre
  const reach = symbol === "tree" ? 170 : 125;
  const light = `medallion-light-${symbol}`;
  const face = `medallion-face-${symbol}${still ? "-still" : ""}`;
  return (
    <svg className={className} viewBox="-100 -100 200 200" fill="none" stroke="currentColor" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={face}>
          <circle r={FACE} />
        </clipPath>
        {!still && (
          // A soft ring of colour that grows from the centre and thins out before it reaches the rim.
          <radialGradient id={light} gradientUnits="userSpaceOnUse" cx="0" cy={from} r="1">
            <stop offset="0.25" stopColor="#25b8c8" stopOpacity="0" />
            <stop offset="0.5" stopColor="#25b8c8" stopOpacity="0.75" />
            <stop offset="0.68" stopColor="#7a4be0" stopOpacity="1" />
            <stop offset="0.84" stopColor="#e24bb4" stopOpacity="0.85" />
            <stop offset="1" stopColor="#e24bb4" stopOpacity="0" />
            <animate attributeName="r" values={`1;${reach};${reach}`} keyTimes="0;0.8;1" dur="7s" repeatCount="indefinite" />
          </radialGradient>
        )}
      </defs>
      {/* The rim comes first: the product page turns a drawing's first group, and a pendant hangs still. */}
      <circle r={RIM} strokeWidth="1.4" />
      <circle r={FACE + 3.5} strokeWidth="0.7" opacity="0.6" />
      <circle r={FACE} strokeWidth="1" />
      {loop && <circle cy={-RIM - 4.5} r="4.5" strokeWidth="1.2" />}
      <g clipPath={`url(#${face})`} strokeLinecap="round">
        <g opacity={still ? 0.9 : 0.5}>
          {lines.map((l) => (
            <path key={l.d} d={l.d} strokeWidth={l.w} fill={l.solid ? "currentColor" : undefined} />
          ))}
        </g>
        {!still && (
          <g className={s.light} stroke={`url(#${light})`}>
            <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.12;0.58;0.8;1" dur="7s" repeatCount="indefinite" />
            {lines.map((l) => (
              <path key={l.d} d={l.d} strokeWidth={l.w + 0.7} fill={l.solid ? `url(#${light})` : undefined} />
            ))}
          </g>
        )}
      </g>
    </svg>
  );
}
