import * as THREE from 'three';
import { P, TAU, mulberry32 } from './params.js';
import { surfaceNormal } from './lattice.js';
import { bodyAO } from './surface.js';
import { fx } from './light.js';

// Enamelled copper wire. Each band is a flat bundle of about nine fine round strands that lean slightly
// along the band. The strands come from a generated normal map (every strand is a little cylinder that
// catches its own highlight), the colour is the deep orange-brown of enamelled copper, and the band weaves
// over and under every band it crosses.
const STRANDS_PER_TILE = 4;   // strands in one repeat of the texture
const STRAND_D = 0.0085;      // strand diameter in scene units
const TWIST = 4;              // strands are laid like a loose rope: 4 strand-widths of lean per repeat

function strandMaps() {
  const W = 128, H = 256;                 // x along the wire, y across it (4 strands)
  const rng = mulberry32(77);
  const jitter = Array.from({ length: STRANDS_PER_TILE }, () => ({
    amp: 0.88 + rng() * 0.2, tone: 0.9 + rng() * 0.22, phase: rng() * TAU, warm: rng(),
  }));
  const height = new Float32Array(W * H);
  const tone = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      // one strand lean per repeat keeps the seam invisible
      const yy = (y / H) * STRANDS_PER_TILE + TWIST * (x / W);
      const k = Math.floor(yy) % STRANDS_PER_TILE;
      const f = yy - Math.floor(yy);
      const j = jitter[(k + STRANDS_PER_TILE) % STRANDS_PER_TILE];
      const c = 2 * f - 1;
      const round = Math.sqrt(Math.max(0, 1 - c * c * 0.96));
      // a slow ripple so no strand is perfectly straight
      const ripple = 0.045 * Math.sin(TAU * (x / W) + j.phase);
      height[y * W + x] = round * j.amp + ripple;
      // dark seam between strands, a little warm/cool variation per strand
      tone[y * W + x] = j.tone * (0.34 + 0.66 * Math.pow(round, 0.55));
    }
  }
  const nData = new Uint8Array(W * H * 4);
  const cData = new Uint8Array(W * H * 4);
  const rData = new Uint8Array(W * H * 4);
  const at = (x, y) => height[((y + H) % H) * W + ((x + W) % W)];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 0.5;
      const dy = (at(x, y + 1) - at(x, y - 1)) * 0.5;
      const s = 9;
      let nx = -dx * s, ny = -dy * s, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l; ny /= l; nz /= l;
      const i = (y * W + x) * 4;
      nData[i] = Math.round((nx * 0.5 + 0.5) * 255);
      nData[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nData[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nData[i + 3] = 255;
      // enamelled copper: deep red-orange, brighter on the crown of each strand
      const t = tone[y * W + x];
      const k = Math.floor((y / H) * STRANDS_PER_TILE + TWIST * (x / W)) % STRANDS_PER_TILE;
      const warm = jitter[(k + STRANDS_PER_TILE) % STRANDS_PER_TILE].warm;
      // saturated bright orange copper (photos), not brown
      cData[i] = Math.min(255, Math.round((242 + warm * 13) * t));
      cData[i + 1] = Math.min(255, Math.round((100 + warm * 18) * t));
      cData[i + 2] = Math.min(255, Math.round(32 * t));
      cData[i + 3] = 255;
      // glossy on the crown, rougher in the seam
      const rough = Math.round(255 * (0.55 - 0.3 * Math.pow(Math.max(0, height[y * W + x]), 1.5)));
      rData[i] = rData[i + 1] = rData[i + 2] = Math.max(40, Math.min(255, rough));
      rData[i + 3] = 255;
    }
  }
  const mk = (data, srgb) => {
    const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 16;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  };
  return { normal: mk(nData, false), color: mk(cData, true), rough: mk(rData, false) };
}

const maps = strandMaps();
export const wireMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  map: maps.color,
  normalMap: maps.normal,
  normalScale: new THREE.Vector2(0.9, 0.9),
  roughnessMap: maps.rough,
  roughness: 1,
  metalness: 1,
  clearcoat: 0,
  envMapIntensity: 1.7,   // the scene env is dimmer now; metal lives on reflections, so it gets more
  vertexColors: true,
});

// light pulses running along the wire (Winding beat): a bright head with a fading tail, a few per wire,
// every wire with its own phase. uv.x runs 0..LENR along the wire, aPh is the wire's phase.
let LENR = 1;
wireMaterial.onBeforeCompile = (sh) => {
  sh.uniforms.uFxTime = fx.time;
  sh.uniforms.uPulse = fx.pulse;
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying float vAng;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAng = atan(position.y, position.x) / 6.2831853 + 0.5;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vAng;\nuniform float uFxTime;\nuniform float uPulse;')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (uPulse > 0.001) {
        // two bands of warm light circling the ring: the copper lights up as a band passes and cools behind it
        float h = uFxTime * 0.11;
        float x1 = fract(vAng - h + 0.5) - 0.5;
        float x2 = fract(vAng - h + 1.0) - 0.5;
        float band = exp(-x1 * x1 * 170.0) + 0.5 * exp(-x2 * x2 * 170.0);
        vec3 warm = mix(vec3(0.95, 0.34, 0.07), vec3(1.0, 0.72, 0.38), clamp(band, 0.0, 1.0));
        totalEmissiveRadiance += warm * (0.015 + 1.5 * band) * uPulse;
      }`);
};

// rounded-rectangle cross-section: flat top where the strands show, rounded sides
function sectionPoint(phi, W, T) {
  const c = Math.cos(phi), s = Math.sin(phi);
  const n = 3.2;
  return [Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * W, Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * T];
}

export function buildWires() {
  const group = new THREE.Group();
  const S = 900;   // samples along one wire
  const M = 22;    // points round the cross-section
  const { NA, NB, ka, kb, R, A, B } = P;
  const lapMul = ka + kb;

  const c = new THREE.Vector3(), prev = new THREE.Vector3(), next = new THREE.Vector3();
  const Tg = new THREE.Vector3(), nrm = new THREE.Vector3(), Bi = new THREE.Vector3(), Nn = new THREE.Vector3();

  function centre(u, v, h, out) {
    const d = P.wireLift + h;
    const cv = Math.cos(v), sv = Math.sin(v);
    let nr = cv / A, nz = sv / B;
    const l = Math.hypot(nr, nz);
    nr /= l; nz /= l;
    const rho = R + A * cv + d * nr;
    out.set(rho * Math.cos(u), rho * Math.sin(u), B * sv + d * nz);
    return out;
  }

  // arc length of the cross-section, for the strand texture
  const secLen = [0];
  let prevPt = sectionPoint(0, P.wireW, P.wireT);
  for (let k = 1; k <= M; k++) {
    const p = sectionPoint((TAU * k) / M, P.wireW, P.wireT);
    secLen.push(secLen[k - 1] + Math.hypot(p[0] - prevPt[0], p[1] - prevPt[1]));
    prevPt = p;
  }
  const perimeter = secLen[M];
  const repeatsAround = Math.round(perimeter / STRAND_D / STRANDS_PER_TILE);

  for (let fam = 0; fam < 2; fam++) {
    const count = fam === 0 ? NA : NB;
    for (let i = 0; i < count; i++) {
      const base0 = (TAU * i) / count;
      const vOf = (u) => (fam === 0 ? ka * u + base0 : -kb * u + base0);
      // over / under: alternating along the wire so every crossing has one band on top
      const hOf = (u) => {
        if (fam === 0) {
          const t = base0 + lapMul * u;
          return P.wireWeave * (i % 2 ? -1 : 1) * Math.cos((NB * t) / 2);
        }
        const s = base0 - lapMul * u;
        return -P.wireWeave * (i % 2 ? -1 : 1) * Math.cos((NA * s) / 2);
      };

      const cols = M + 1;
      const pos = new Float32Array((S + 1) * cols * 3);
      const nor = new Float32Array((S + 1) * cols * 3);
      const uv = new Float32Array((S + 1) * cols * 2);
      const col = new Float32Array((S + 1) * cols * 3);
      const du = TAU / S;
      // texture repeats along the band; whole number so the seam where the loop closes is invisible
      const lenRepeats = Math.round((TAU * (R + A) * 0.85) / (STRAND_D * STRANDS_PER_TILE * 2.4));
      LENR = lenRepeats;

      for (let j = 0; j <= S; j++) {
        const u = j * du;
        const v = vOf(u);
        const hh = hOf(u);
        centre(u, v, hh, c);
        centre(u - du, vOf(u - du), hOf(u - du), prev);
        centre(u + du, vOf(u + du), hOf(u + du), next);
        Tg.subVectors(next, prev).normalize();
        surfaceNormal(P, u, v, nrm);
        Bi.crossVectors(Tg, nrm).normalize();
        Nn.crossVectors(Bi, Tg).normalize();
        // darker where the band dips under a crossing one (bounce light cannot reach it)
        const under = THREE.MathUtils.smoothstep(-hh / P.wireWeave, -0.9, 0.7);
        const shade = (1 - 0.5 * under) * bodyAO(c, v);

        for (let k = 0; k <= M; k++) {
          const phi = (TAU * k) / M;
          const [px, py] = sectionPoint(phi, P.wireW, P.wireT);
          const o = (j * cols + k) * 3;
          pos[o] = c.x + Bi.x * px + Nn.x * py;
          pos[o + 1] = c.y + Bi.y * px + Nn.y * py;
          pos[o + 2] = c.z + Bi.z * px + Nn.z * py;
          // outward normal of the rounded rectangle (gradient of the superellipse)
          const n = 3.2;
          const gx = Math.sign(px) * Math.pow(Math.abs(px) / P.wireW, n - 1) / P.wireW;
          const gy = Math.sign(py) * Math.pow(Math.abs(py) / P.wireT, n - 1) / P.wireT;
          const nx = Bi.x * gx + Nn.x * gy, ny = Bi.y * gx + Nn.y * gy, nz = Bi.z * gx + Nn.z * gy;
          const l = Math.hypot(nx, ny, nz) || 1;
          nor[o] = nx / l; nor[o + 1] = ny / l; nor[o + 2] = nz / l;
          const uo = (j * cols + k) * 2;
          uv[uo] = (j / S) * lenRepeats;
          uv[uo + 1] = (secLen[k] / perimeter) * repeatsAround;
          // the underside of the band never sees light
          const side = 0.55 + 0.45 * Math.max(0, Math.sin(phi));
          col[o] = col[o + 1] = col[o + 2] = shade * side;
        }
      }

      const idx = new Uint32Array(S * M * 6);
      let w = 0;
      for (let j = 0; j < S; j++) {
        for (let k = 0; k < M; k++) {
          const a = j * cols + k, b = (j + 1) * cols + k, d = j * cols + k + 1, e = (j + 1) * cols + k + 1;
          idx[w++] = a; idx[w++] = d; idx[w++] = b;
          idx[w++] = b; idx[w++] = d; idx[w++] = e;
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('aPh', new THREE.BufferAttribute(new Float32Array((S + 1) * cols).fill((i * 0.6180339 + fam * 0.31) % 1), 1));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      const mesh = new THREE.Mesh(geo, wireMaterial);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
