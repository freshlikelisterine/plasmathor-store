import * as THREE from 'three';
import { P, TAU } from './params.js';
import { cellToUV, surfacePoint, isLapis } from './lattice.js';
import { frontRimY } from './baseShape.js';
import { led, fxUniforms, FX_GLSL } from './light.js';

// The body of the coil: a dark resin core, and on top of it one thick glassy resin slab per cell.
// The copper runs in the grooves between the slabs. The LED programs (light.js) let the slabs glow from within.
export { led };

// large-scale occlusion: the inside of the hole and the part that sits in the cradle get less light
// the cup: everything near or below the base rim sits in its shadow (dark gap between rim and ring, as on the
// real piece). Rim height follows the base's arc (low at the front centre, rising to the ends), in ring-local y.
export function cupAO(p) {
  const rimY = frontRimY(p.x) - P.ringY;
  return 0.08 + 0.92 * THREE.MathUtils.smoothstep(p.y - rimY, -0.1, 0.45);
}
export function bodyAO(p, v) {
  const hole = 0.42 + 0.58 * THREE.MathUtils.smoothstep(Math.cos(v), -0.95, 0.35);
  return hole * cupAO(p);
}

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();

// physical length of one unit of fa (dir 0) or fb (dir 1) at a spot on a cell
export function cellMetric(ia, ib, lift, fa, fb, dir) {
  const e = 0.004;
  const a = cellToUV(P, ia, ib, fa - (dir === 0 ? e : 0), fb - (dir === 1 ? e : 0), lift);
  const b = cellToUV(P, ia, ib, fa + (dir === 0 ? e : 0), fb + (dir === 1 ? e : 0), lift);
  surfacePoint(P, a.u, a.v, 0, tmpA);
  surfacePoint(P, b.u, b.v, 0, tmpB);
  return tmpA.distanceTo(tmpB) / (2 * e);
}

// the dark resin the tiles sit on; it shows in the grooves, so it gives the piece its depth
function buildCore() {
  const U = 320, V = 160;
  const pos = new Float32Array((U + 1) * (V + 1) * 3);
  const idx = [];
  const out = new THREE.Vector3();
  for (let i = 0; i <= U; i++) {
    for (let j = 0; j <= V; j++) {
      surfacePoint(P, (i / U) * TAU, (j / V) * TAU, -0.004, out);
      const k = (i * (V + 1) + j) * 3;
      pos[k] = out.x; pos[k + 1] = out.y; pos[k + 2] = out.z;
    }
  }
  for (let i = 0; i < U; i++) {
    for (let j = 0; j < V; j++) {
      const a = i * (V + 1) + j, b = (i + 1) * (V + 1) + j, c = i * (V + 1) + j + 1, d = (i + 1) * (V + 1) + j + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // mid grey-lavender: seen through the clear slabs it gives the milky look of the real resin
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x5e5668, roughness: 0.5, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.4 });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// grid positions across a tile: dense near the edges so the bevel is smooth
const HALF = [0, 0.005, 0.014, 0.028, 0.048, 0.074, 0.106, 0.145, 0.2, 0.3, 0.4];
const TS = [...HALF, 0.5, ...HALF.slice().reverse().map((x) => 1 - x)];
const NT = TS.length;

function profile(x) {
  // quarter-circle bevel: starts vertical, rounds over into the flat top
  const q = Math.min(1, x / P.tileBevel);
  return Math.sqrt(Math.max(0, 1 - (1 - q) * (1 - q)));
}

export function tileRects() {
  // per cell and lift: the fa/fb range left free once the copper's share is taken out
  const rects = [];
  const gap = P.wireW + 0.012;
  for (let ia = 0; ia < P.NA; ia++) {
    for (let ib = 0; ib < P.NB; ib++) {
      for (let lift = 0; lift < P.lifts; lift++) {
        const gA0 = gap / cellMetric(ia, ib, lift, 0, 0.5, 0);
        const gA1 = gap / cellMetric(ia, ib, lift, 1, 0.5, 0);
        const gB0 = gap / cellMetric(ia, ib, lift, 0.5, 0, 1);
        const gB1 = gap / cellMetric(ia, ib, lift, 0.5, 1, 1);
        rects.push({ ia, ib, lift, a0: gA0, a1: 1 - gA1, b0: gB0, b1: 1 - gB1 });
      }
    }
  }
  return rects;
}

function buildTiles(rects) {
  const nCell = rects.length;
  const vCount = nCell * NT * NT;
  const pos = new Float32Array(vCount * 3);
  const col = new Float32Array(vCount * 3);
  const glow = new Float32Array(vCount);
  const cup = new Float32Array(vCount);
  const seed = new Float32Array(vCount);
  const idx = new Uint32Array(nCell * (NT - 1) * (NT - 1) * 6);

  const amethyst = new THREE.Color('#e2dde8');
  const lapis = new THREE.Color('#e4e8f0');
  const c = new THREE.Color();
  const out = new THREE.Vector3();
  let vi = 0, ii = 0;

  rects.forEach((r, ri) => {
    const base = vi;
    const cellSeed = ((ri * 0.6180339887) % 1) * 0.98 + 0.01;
    const tint = isLapis(r.ia) ? lapis : amethyst;
    for (let x = 0; x < NT; x++) {
      const ta = TS[x];
      for (let y = 0; y < NT; y++) {
        const tb = TS[y];
        const fa = r.a0 + (r.a1 - r.a0) * ta;
        const fb = r.b0 + (r.b1 - r.b0) * tb;
        const e = Math.min(ta, 1 - ta, tb, 1 - tb);
        const dome = 16 * ta * (1 - ta) * tb * (1 - tb);
        const h = P.tileH * profile(e) * (0.975 + 0.025 * dome);
        const { u, v } = cellToUV(P, r.ia, r.ib, fa, fb, r.lift);
        surfacePoint(P, u, v, h, out);
        pos[vi * 3] = out.x; pos[vi * 3 + 1] = out.y; pos[vi * 3 + 2] = out.z;
        // baked ambient occlusion: the walls and the groove next to the copper are darker
        const ao = (0.62 + 0.38 * Math.min(1, e / 0.05)) * bodyAO(out, v);
        c.copy(tint).multiplyScalar(ao);
        col[vi * 3] = c.r; col[vi * 3 + 1] = c.g; col[vi * 3 + 2] = c.b;
        glow[vi] = profile(e);
        cup[vi] = cupAO(out);
        seed[vi] = cellSeed;
        vi++;
      }
    }
    for (let x = 0; x < NT - 1; x++) {
      for (let y = 0; y < NT - 1; y++) {
        const a = base + x * NT + y, b = base + (x + 1) * NT + y, d = base + x * NT + y + 1, e2 = base + (x + 1) * NT + y + 1;
        // wind so the faces point outwards whichever way the lift runs
        idx[ii++] = a; idx[ii++] = b; idx[ii++] = d;
        idx[ii++] = b; idx[ii++] = e2; idx[ii++] = d;
      }
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1));
  geo.setAttribute('aCup', new THREE.BufferAttribute(cup, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  // fix winding per cell: compare the face normal with the radial direction of the first triangle
  fixWinding(geo, nCell);
  geo.computeVertexNormals();
  return geo;
}

function fixWinding(geo, nCell) {
  const pos = geo.attributes.position;
  const index = geo.index;
  const per = (NT - 1) * (NT - 1) * 6;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let k = 0; k < nCell; k++) {
    // test the centre triangle of the cell
    const o = k * per + ((NT - 1) >> 1) * (NT - 1) * 6 + ((NT - 1) >> 1) * 6;
    a.fromBufferAttribute(pos, index.getX(o));
    b.fromBufferAttribute(pos, index.getX(o + 1));
    c.fromBufferAttribute(pos, index.getX(o + 2));
    b.sub(a); c.sub(a);
    const n = b.cross(c);
    // outward = away from the tube centre line
    const rad = new THREE.Vector3(a.x, a.y, 0);
    const len = rad.length() || 1;
    rad.multiplyScalar(P.R / len);
    const outward = new THREE.Vector3().subVectors(a, rad);
    if (n.dot(outward) < 0) {
      for (let i = 0; i < per; i += 3) {
        const t = index.getX(k * per + i + 1);
        index.setX(k * per + i + 1, index.getX(k * per + i + 2));
        index.setX(k * per + i + 2, t);
      }
    }
  }
}

export function buildSurface() {
  const group = new THREE.Group();
  group.add(buildCore());

  const geo = buildTiles(tileRects());
  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    color: 0xffffff,
    roughness: 0.012,
    metalness: 0,
    transmission: 0.96,
    thickness: 0.03,
    ior: 1.45,
    // clearer resin (less haze) and crisp, bright softbox reflections, like the macro photo
    attenuationColor: new THREE.Color('#a493c0'),
    attenuationDistance: 1.3,
    clearcoat: 1,
    clearcoatRoughness: 0.025,
    specularIntensity: 1,
    envMapIntensity: 1.7,
  });
  mat.onBeforeCompile = (sh) => {
    fxUniforms(sh);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow;\nattribute float aCup;\nattribute float aSeed;\nvarying float vGlow;\nvarying float vCup;\nvarying float vSeed;\nvarying vec3 vPosL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;\nvCup = aCup;\nvSeed = aSeed;\nvPosL = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;\nvarying float vCup;\nvarying float vSeed;\nvarying vec3 vPosL;\n' + FX_GLSL)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat peelD_ = uPeel * 1.2 - fxPeelGate(vPosL, vSeed);\nif (peelD_ > 0.0) discard;')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n{ vec2 uv_ = fxUV(vPosL); totalEmissiveRadiance += fxLight(uv_.x, uv_.y, vSeed) * (0.04 + 0.26 * smoothstep(0.1, 1.0, vGlow)); }'
      )
      // inside the cup the reflections go dark too (they would otherwise mirror the bright floor); the LED glow
      // is kept so a lit coil still glows down into the base
      .replace('#include <opaque_fragment>', 'outgoingLight = (outgoingLight - totalEmissiveRadiance) * vCup + totalEmissiveRadiance;\noutgoingLight = mix(outgoingLight, vec3(dot(outgoingLight, vec3(0.333))) * 0.5, uMute * 0.7);\n#include <opaque_fragment>');
  };

  const tiles = new THREE.Mesh(geo, mat);
  tiles.castShadow = false; // the stones inside must not sit in the tile's own shadow
  tiles.receiveShadow = true;
  group.add(tiles);
  return group;
}
