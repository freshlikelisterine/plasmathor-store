import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { P, TAU, mulberry32 } from './params.js';
import { cellToUV, surfacePoint, surfaceNormal, isLapis } from './lattice.js';
import { tileRects, cellMetric, bodyAO } from './surface.js';
import { fxUniforms, FX_GLSL } from './light.js';

// The stones cast into the resin slabs, matched to the macro photos:
//  - amethyst slabs: angular violet chips (pale to deep, with white zones) mixed with milky white quartz,
//    sparse enough that plenty of clear resin shows between them
//  - lapis slabs: densely packed TUMBLED pebbles (smooth, rounded): deep blue ones with white veining,
//    about a third white/grey stones, the odd tan/yellow one, and rare gold pyrite specks
//  - a few air bubbles in every slab
// The mineral look is computed per pixel from 3D noise, so no two stones are the same.

const NOISE = /* glsl */ `
float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm3(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s; }
`;

// instance colour carries: r = which kind of stone / tint (random 0..1), g = baked occlusion
function patch(sh) {
  fxUniforms(sh);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float aKind;\nvarying float vKind;\nvarying vec3 vNP;\nvarying vec3 vFx;\n' + FX_GLSL)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = aKind;\nvNP = position * 1.9 + instanceMatrix[3].xyz * 41.0;\n{ vec3 ic = instanceMatrix[3].xyz; vec2 uv_ = fxUV(ic); float sd_ = fxH(dot(ic, vec3(12.9898, 78.233, 37.719))); vFx = fxLight(uv_.x, uv_.y, sd_); transformed *= 1.0 - clamp((uPeel * 1.2 - fxPeelGate(ic, sd_)) * 9.0, 0.0, 1.0); }');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying float vKind;\nvarying vec3 vNP;\nvarying vec3 vFx;\n${NOISE}\nfloat gN1, gN2, gN3, gPyr, gLum, gRough;`)
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float pick = vColor.r;
      gPyr = 0.0;
      vec3 stone;
      if (vKind > 0.5) {
        // tumbled lapis pebbles
        gN1 = fbm3(vNP * 0.8);
        gN2 = fbm3(vNP * 1.2 + 7.0);
        gN3 = vnoise(vNP * 9.0);
        // angular lapis chunks (macro photo): ~30% white/grey calcite pieces, the odd tan one, the rest royal
        // blue with BROAD white areas (no fine speckle, it reads as noise/blur at this size)
        if (pick < 0.3) {
          stone = mix(vec3(0.46, 0.47, 0.50), vec3(0.82, 0.82, 0.82), smoothstep(0.3, 0.7, gN1));
          stone = mix(stone, vec3(0.36, 0.38, 0.44), smoothstep(0.6, 0.72, gN2) * 0.5);
          gRough = 0.28;
        } else if (pick < 0.345) {
          stone = mix(vec3(0.45, 0.33, 0.15), vec3(0.76, 0.63, 0.37), smoothstep(0.3, 0.7, gN1));
          gRough = 0.32;
        } else {
          stone = mix(vec3(0.012, 0.045, 0.36), vec3(0.09, 0.24, 0.86), smoothstep(0.25, 0.75, gN1));
          float patchW = smoothstep(0.56, 0.66, fbm3(vNP * 0.9 + 3.0 + pick * 11.0));
          stone = mix(stone, vec3(0.80, 0.82, 0.87), patchW * 0.92);
          gPyr = step(0.985, vnoise(vNP * 5.0)) * (1.0 - patchW);
          stone = mix(stone, vec3(0.72, 0.52, 0.14), gPyr);
          gRough = 0.18;
        }
        stone *= 0.88 + 0.24 * fract(pick * 7.13);
      } else {
        // angular amethyst chips and milky quartz
        gN1 = fbm3(vNP * 1.5);
        gN2 = fbm3(vNP * 4.0 + 7.0);
        gN3 = vnoise(vNP * 12.0);
        if (pick < 0.2) {   // milky white quartz: plenty of it in the real slabs
          stone = mix(vec3(0.42, 0.40, 0.46), vec3(0.70, 0.69, 0.73), smoothstep(0.3, 0.7, gN1));
          gRough = 0.3;
        } else {
          float depth = fract(pick * 5.31);
          // deeper, more saturated violet (the real slabs read purple, not grey-lavender), lighter haze zones
          vec3 deep = mix(vec3(0.075, 0.045, 0.125), vec3(0.20, 0.14, 0.30), depth);
          stone = mix(deep, vec3(0.37, 0.29, 0.48), smoothstep(0.3, 0.75, gN1) * 0.75);
          stone = mix(stone, vec3(0.60, 0.57, 0.67), smoothstep(0.64, 0.8, gN2) * 0.5);
          gRough = 0.1 + 0.15 * gN2;
        }
      }
      diffuseColor.rgb = stone * vColor.g;
      gLum = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));`
    )
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(gRough, 0.2, gPyr);')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = gPyr;')
    .replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      {
        float hgt = (vKind > 0.5 ? (gN2 * 0.4 + gN3 * 0.08) : (gN1 * 0.5 + gN3 * 0.15)) * 0.05;
        vec2 dH = vec2(dFdx(hgt), dFdy(hgt));
        vec3 sx = normalize(dFdx(-vViewPosition)); vec3 sy = normalize(dFdy(-vViewPosition));
        vec3 r1 = cross(sy, normal); vec3 r2 = cross(normal, sx);
        float det = dot(sx, r1) * faceDirection;
        vec3 grad = sign(det) * (dH.x * r1 + dH.y * r2);
        normal = normalize(abs(det) * normal - grad * 7.0);
      }`
    )
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = vFx * (0.15 + 2.2 * gLum) * vColor.g;');
}

function makeMaterial(flat) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0,
    clearcoat: 0.55,          // polished facets catch small sharp glints, so the stones read crisp
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.25,
    flatShading: flat,
  });
  m.onBeforeCompile = patch;
  m.customProgramCacheKey = () => (flat ? 'chip-flat' : 'chip-smooth');
  return m;
}
const amethystMaterial = makeMaterial(true);
const lapisMaterial = makeMaterial(true);   // lapis pieces are angular chunks too (macro photo), not pebbles
// main.js drives emissive / colour of every stone material for the LED states
export const chipMaterials = [amethystMaterial, lapisMaterial];

// angular shard: an icosahedron with every corner pushed in or out, flattened
function shardGeometry(seed) {
  const rng = mulberry32(seed);
  const g = new THREE.IcosahedronGeometry(1, 0);
  const p = g.attributes.position;
  const keep = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!keep.has(key)) keep.set(key, 0.6 + rng() * 0.75);
    const r = keep.get(key);
    p.setXYZ(i, p.getX(i) * r, p.getY(i) * r * 0.6, p.getZ(i) * r);
  }
  g.computeVertexNormals();
  return g;
}

// lapis chunk: a blocky dodecahedron with jittered corners, a bit flattened: broken-rock look
function chunkGeometry(seed) {
  const rng = mulberry32(seed);
  const g = new THREE.DodecahedronGeometry(1, 0);
  const p = g.attributes.position;
  const keep = new Map();
  const sx = 0.85 + rng() * 0.4, sy = 0.6 + rng() * 0.2, sz = 0.75 + rng() * 0.35;
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!keep.has(key)) keep.set(key, 0.78 + rng() * 0.38);
    const r = keep.get(key);
    p.setXYZ(i, p.getX(i) * r * sx, p.getY(i) * r * sy, p.getZ(i) * r * sz);
  }
  g.computeVertexNormals();
  return g;
}

// tumbled pebble: a smooth, slightly lumpy, flattened blob (kept for reference, no longer used)
export function pebbleGeometry(seed) {
  const rng = mulberry32(seed);
  let g = new THREE.IcosahedronGeometry(1, 2);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position;
  const lobes = Array.from({ length: 4 }, () => ({
    d: new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize(), a: (rng() - 0.4) * 0.35,
  }));
  const sx = 0.8 + rng() * 0.5, sy = 0.55 + rng() * 0.2, sz = 0.7 + rng() * 0.4;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let r = 1;
    lobes.forEach((l) => { r += l.a * Math.pow(Math.max(0, v.dot(l.d)), 3); });
    p.setXYZ(i, v.x * r * sx, v.y * r * sy, v.z * r * sz);
  }
  g.computeVertexNormals();
  return g;
}

const bubbleMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x6d6876, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2,
});

// bubbles dissolve with the rest (Winding beat)
bubbleMaterial.onBeforeCompile = (sh) => {
  fxUniforms(sh);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\n' + FX_GLSL)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 ic = instanceMatrix[3].xyz; transformed *= 1.0 - clamp((uPeel * 1.2 - fxPeelGate(ic, fxH(dot(ic, vec3(12.9898, 78.233, 37.719))))) * 9.0, 0.0, 1.0); }');
};

export function buildChips() {
  const rng = mulberry32(20260811);
  const rects = tileRects();
  const shapes = [
    { geo: shardGeometry(11), mat: amethystMaterial, kind: 0 },
    { geo: shardGeometry(23), mat: amethystMaterial, kind: 0 },
    { geo: shardGeometry(37), mat: amethystMaterial, kind: 0 },
    { geo: chunkGeometry(5), mat: lapisMaterial, kind: 1 },
    { geo: chunkGeometry(17), mat: lapisMaterial, kind: 1 },
    { geo: chunkGeometry(29), mat: lapisMaterial, kind: 1 },
  ];

  const items = [];
  const bubbles = [];
  const q = new THREE.Quaternion(), qRoll = new THREE.Quaternion(), qTilt = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const n = new THREE.Vector3(), pos = new THREE.Vector3(), axis = new THREE.Vector3(), sc = new THREE.Vector3();
  const m = new THREE.Matrix4();

  const place = (r, ta, tb, d, out) => {
    const fa = r.a0 + (r.a1 - r.a0) * ta;
    const fb = r.b0 + (r.b1 - r.b0) * tb;
    const { u, v } = cellToUV(P, r.ia, r.ib, fa, fb, r.lift);
    surfacePoint(P, u, v, d, out);
    surfaceNormal(P, u, v, n);
    return v;
  };

  rects.forEach((r) => {
    const lapis = isLapis(r.ia);
    const wA = (r.a1 - r.a0) * cellMetric(r.ia, r.ib, r.lift, 0.5, 0.5, 0);
    const wB = (r.b1 - r.b0) * cellMetric(r.ia, r.ib, r.lift, 0.5, 0.5, 1);
    const small = Math.min(wA, wB);
    // stone count grows with the tile so the wide outer tiles are as full as the small inner ones
    const g0 = lapis ? P.chipsLapis : P.chipsAmethyst;
    const g = Math.max(2, Math.min(14, Math.round(g0 * Math.sqrt(wA * wB) / 0.18)));
    const sizeK = Math.sqrt(small / 0.2);
    for (let gx = 0; gx < g; gx++) {
      for (let gy = 0; gy < g; gy++) {
        // amethyst slabs leave gaps of clear resin
        if (!lapis && rng() < 0.12) continue;
        // fewer, bigger stones (macro photo): each one is clearly readable through the resin
        const rad0 = Math.min(0.052, 0.2 * (lapis ? 0.2 + rng() * 0.1 : 0.16 + rng() * 0.15) * sizeK);
        const mA = Math.min(0.2, Math.max(0.06, (rad0 * 0.6) / wA));
        const mB = Math.min(0.2, Math.max(0.06, (rad0 * 0.6) / wB));
        const ta = mA + (1 - 2 * mA) * Math.min(1, Math.max(0, (gx + 0.5 + (rng() - 0.5) * 0.9) / g));
        const tb = mB + (1 - 2 * mB) * Math.min(1, Math.max(0, (gy + 0.5 + (rng() - 0.5) * 0.9) / g));
        // fit the stone inside the slab at this spot: sideways distance to the wall, and the height left
        // under the rounded bevel; near the edge stones get smaller and sit lower instead of poking out
        const ePhys = Math.min(ta * wA, (1 - ta) * wA, tb * wB, (1 - tb) * wB);
        const qb = Math.min(1, ePhys / P.tileBevel);
        const hAvail = P.tileH * Math.sqrt(Math.max(0, 1 - (1 - qb) * (1 - qb)));
        const rad = Math.max(0.006, Math.min(rad0, (ePhys - 0.006) / 1.2, (hAvail - 0.014) / 2.5));
        const reach = rad * 1.25;
        const dMin = reach + 0.004, dMax = hAvail - reach - 0.008;
        const d = dMin + rng() * Math.max(0, dMax - dMin);
        const v = place(r, ta, tb, d, pos);
        q.setFromUnitVectors(up, n);
        qRoll.setFromAxisAngle(n, rng() * TAU);
        q.premultiply(qRoll);
        axis.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize();
        // pebbles settle flat, shards tumble
        qTilt.setFromAxisAngle(axis, (rng() - 0.5) * (lapis ? 0.6 : 1.4));
        q.multiply(qTilt);
        sc.set(rad * (0.85 + rng() * 0.4), rad * (0.85 + rng() * 0.4), rad * (0.85 + rng() * 0.4));
        m.compose(pos, q, sc);
        items.push({ m: m.clone(), kind: lapis ? 1 : 0, pick: rng(), ao: bodyAO(pos, v), shape: (lapis ? 3 : 0) + Math.floor(rng() * 3) });
      }
    }
    // air bubbles trapped in the resin
    const nb = 2 + Math.floor(rng() * 5);
    for (let b = 0; b < nb; b++) {
      const br = 0.0025 + rng() * rng() * 0.007;
      const d = P.tileH * (0.35 + rng() * 0.55);
      place(r, 0.12 + rng() * 0.76, 0.12 + rng() * 0.76, Math.min(d, P.tileH - br - 0.004), pos);
      m.compose(pos, q.identity(), sc.set(br, br, br));
      bubbles.push(m.clone());
    }
  });

  const group = new THREE.Group();
  shapes.forEach((s, si) => {
    const mine = items.filter((it) => it.shape === si);
    const mesh = new THREE.InstancedMesh(s.geo, s.mat, mine.length);
    const kind = new Float32Array(mine.length).fill(s.kind);
    const color = new THREE.Color();
    mine.forEach((it, i) => {
      mesh.setMatrixAt(i, it.m);
      color.setRGB(it.pick, it.ao, it.ao);
      mesh.setColorAt(i, color);
    });
    s.geo.setAttribute('aKind', new THREE.InstancedBufferAttribute(kind, 1));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  });

  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), bubbleMaterial, bubbles.length);
  bubbles.forEach((mm, i) => bub.setMatrixAt(i, mm));
  bub.instanceMatrix.needsUpdate = true;
  group.add(bub);
  return group;
}
