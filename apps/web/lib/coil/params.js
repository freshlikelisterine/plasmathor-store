// Shared geometry parameters for the Rodin Coil T6, measured from the product photos.
// Every value can be overridden from the URL while tuning, e.g. ?NA=12&ka=1&kb=1
const q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const num = (k, d) => (q.has(k) ? Number(q.get(k)) : d);

export const TAU = Math.PI * 2;

export const P = {
  // torus with an elliptical tube (taller along the hole axis than it is wide). Hole axis = +Z.
  R: 1.085,          // centre-line radius of the tube
  A: 0.535,          // tube half-width in the ring plane (radial)
  B: 0.9,            // tube half-thickness along the hole axis
  // winding: NA strands of family A (each turns ka times round the tube per lap of the ring),
  // NB strands of family B (turning the other way, kb times). 12 strips = 3 lapis + 9 amethyst: "123-1-123"
  NA: num('NA', 12),
  NB: num('NB', 12),
  ka: num('ka', 1),
  kb: num('kb', 1),
  // resin tile height above the core, and the gap kept clear around the copper
  tileH: 0.15,
  tileBevel: 0.075,
  // copper band: half width, half thickness, height of its centre above the core, weave amount
  wireW: 0.027,
  wireT: 0.021,
  wireLift: 0.072,
  wireWeave: 0.012,
  // crystal chips
  chipsAmethyst: num('ga', 3.5),
  chipsLapis: num('gl', 4),
  // base: half-extents in plan (top/bottom), height of its rim, how far the ring sinks into it
  // plan is a "boat": a front/back panel as wide as the plate (half-width Fw, vertical creases), then facets
  // angling back to narrower end faces (half-depth Et at the top, Eb at the bottom)
  // r1/r2: rounded crease (distance along facet / along panel). gap: minimum air between rim and ring.
  // Proportions from the front photo: top width ~0.8 of the ring, height ~0.39 of the ring, rim front centre ~0.6 H.
  // Every wall point clears the ring by ~4% (checked numerically); the ring sits INSIDE the cup.
  // strong flare: at the floor the outer corner sits close under the crease, at the rim it is far out
  base: { Wt: 1.4, Dt: 0.78, Wb: 1.0, Db: 0.58, Fw: 0.75, Et: 0.36, Eb: 0.2, r1: 0.3, r2: 0.08, gap: 0.05, H: 1.4, dip: 0.56, ringBottom: 0.74 },
};
// number of times the (s,t) lattice wraps the torus
P.lifts = P.ka + P.kb;
// height of the ring's centre: its lowest point (tile envelope) sinks into the cradle
P.ringY = P.base.ringBottom + P.R + P.A + P.tileH;

// small deterministic random so the coil looks identical every load
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
