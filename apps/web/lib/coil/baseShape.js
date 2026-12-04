import { P } from './params.js';

// Pure geometry of the base (no three.js), shared by base.js and the clearance check script.
// Plan view is a "boat": a front/back panel as wide as the plate, facets angling back to narrower end faces.
// The creases between panel and facet are ROUNDED; the corners at the end faces are SHARP (as on the real piece).

const lerp = (a, b, t) => a + (b - a) * t;

// lowest point of the ring's outer envelope above (x, z), in world y; Infinity if the ring is not above
export function ringUnderside(x, z) {
  const A2 = P.A + P.tileH, B2 = P.B + P.tileH;
  const q = z / B2;
  if (Math.abs(q) >= 1) return Infinity;
  const ro = P.R + A2 * Math.sqrt(1 - q * q);
  if (Math.abs(x) >= ro) return Infinity;
  return P.ringY - Math.sqrt(ro * ro - x * x);
}

// the designed rim arc: low at the front/back centre, rising to the corners (t = point on the TOP outline)
function rimArc(tx, tz) {
  const b = P.base;
  const fz = Math.abs(tx) <= b.Fw ? b.Dt : lerp(b.Dt, b.Et, Math.min(1, (Math.abs(tx) - b.Fw) / (b.Wt - b.Fw)));
  const ax = Math.min(1, Math.abs(tx) / b.Wt), az = Math.min(1, Math.abs(tz) / fz);
  return b.H - b.dip * (1 - Math.pow(ax, 1.6)) * Math.pow(az, 6);
}
// rim height at a wall column: the arc, but never closer than `gap` to the ring above, so the base wraps
// round the ring's underside (the end faces dip in the middle, the corners rise round it)
export function rimHeight(top, bot) {
  const b = P.base;
  const arc = rimArc(top[0], top[1]);
  let y = arc;
  for (let k = 0; k < 3; k++) {
    const f = y / b.H;
    const x = lerp(bot[0], top[0], f), z = lerp(bot[1], top[1], f);
    y = Math.min(arc, ringUnderside(x, z) - b.gap);
  }
  return y;
}
// rim height along the front, by x only (used for the shadow the cup throws on the ring)
export function frontRimY(x) {
  const b = P.base;
  return b.H - b.dip * (1 - Math.pow(Math.min(1, Math.abs(x) / b.Wt), 1.6));
}

// counts per piece, identical for top and bottom so columns line up
const NF = 26, NR = 10, NP = 36, NE = 22;

function sampleLine(a, b, n, out) { for (let i = 0; i < n; i++) out.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); }
function sampleQuad(a, c, b, n, out) {
  for (let i = 0; i < n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
}
const norm = (v) => { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; };

// one long side: facet, rounded crease, panel, rounded crease, facet. From (W,E) to (-W,E) at depth D.
// The rounding along the facet scales with the facet's length so top and bottom stay in step.
function frontSide(W, D, E) {
  const { Fw, r2, Wt, Dt, Et } = P.base;
  const r1 = P.base.r1 * Math.hypot(W - Fw, D - E) / Math.hypot(Wt - Fw, Dt - Et);
  const A = [W, E], C1 = [Fw, D], C2 = [-Fw, D], B = [-W, E];
  const u1 = norm([A[0] - C1[0], A[1] - C1[1]]), u2 = norm([B[0] - C2[0], B[1] - C2[1]]);
  const p1 = [C1[0] + u1[0] * r1, C1[1] + u1[1] * r1], q1 = [C1[0] - r2, D];
  const q2 = [C2[0] + r2, D], p2 = [C2[0] + u2[0] * r1, C2[1] + u2[1] * r1];
  const out = [];
  sampleLine(A, p1, NF, out);
  sampleQuad(p1, C1, q1, NR, out);
  sampleLine(q1, q2, NP, out);
  sampleQuad(q2, C2, p2, NR, out);
  sampleLine(p2, B, NF, out);
  out.push(B);
  return out;
}

// the plan outline at the top (level 1) or the floor (level 0): 4 segments, each a smooth polyline;
// segments meet at the sharp end corners (each segment carries both of its end points)
export function outline(level) {
  const b = P.base;
  const W = level ? b.Wt : b.Wb, D = level ? b.Dt : b.Db;
  // the facet's bottom edge runs PARALLEL to its top edge, so the facet is one flat plane
  // (a twisted facet shades as a dark streak)
  const E = level ? b.Et : b.Db + (b.Wb - b.Fw) * (b.Et - b.Dt) / (b.Wt - b.Fw);
  const front = frontSide(W, D, E);
  const back = front.map(([x, z]) => [-x, -z]);       // (-W,-E) -> (W,-E)
  const left = [], right = [];
  sampleLine([-W, E], [-W, -E], NE, left); left.push([-W, -E]);
  sampleLine([W, -E], [W, E], NE, right); right.push([W, E]);
  return [front, left, back, right];
}
