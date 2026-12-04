import { TAU } from './params.js';

// The winding is two families of spirals on the torus (u = round the ring, v = round the tube).
//   family A: v = ka*u + sA   (s = v - ka*u is constant along a wire), NA strands
//   family B: v = -kb*u + tB  (t = v + kb*u is constant along a wire), NB strands
// In (s, t) the wires are a plain rectangular grid, so every resin tile is a rectangle there.
// The map (u,v) -> (s,t) covers the torus (ka+kb) times, so a cell has that many copies ("lifts").

// which cells hold lapis lazuli: every 4th strip along family A, so three amethyst strips
// then one lapis strip, round and round (the "123-1-123" rhythm of the real piece)
export function isLapis(ia) {
  return ia % 4 === 1;
}

// (cell, fractional position, lift) -> (u, v)
export function cellToUV(P, ia, ib, fa, fb, lift) {
  const s = ((ia + fa) * TAU) / P.NA;
  const t = ((ib + fb) * TAU) / P.NB;
  const u = (t - s + TAU * lift) / (P.ka + P.kb);
  const v = s + P.ka * u;
  return { u, v };
}

// point on (or offset d from) the elliptical tube surface; d is measured along the surface normal
export function surfacePoint(P, u, v, d, out) {
  const cv = Math.cos(v);
  const sv = Math.sin(v);
  let nr = cv / P.A;
  let nz = sv / P.B;
  const l = Math.hypot(nr, nz);
  nr /= l; nz /= l;
  const rho = P.R + P.A * cv + d * nr;
  out.x = rho * Math.cos(u);
  out.y = rho * Math.sin(u);
  out.z = P.B * sv + d * nz;
  return out;
}

export function surfaceNormal(P, u, v, out) {
  const cv = Math.cos(v);
  const sv = Math.sin(v);
  let nr = cv / P.A;
  let nz = sv / P.B;
  const l = Math.hypot(nr, nz);
  nr /= l; nz /= l;
  out.x = nr * Math.cos(u);
  out.y = nr * Math.sin(u);
  out.z = nz;
  return out;
}
