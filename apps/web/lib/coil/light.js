import * as THREE from 'three';
import { P } from './params.js';

// ---------------------------------------------------------------------------------------------------------------
// Lighting programs for the LEDs.
// A program is a small set of numbers (colours, breathing, a travelling wave, sparkle, ember flicker...). The
// shader evaluates TWO programs (slot A and slot B) and crossfades between them with `mix`, so switching programs
// is a smooth blend and the scroll story can later blend any two programs by hand with `lighting.blend()`.
// The effects are computed from where a point sits on the torus: u = angle round the ring, v = angle round the
// tube. Stones evaluate it once per stone (vertex stage, with a per-stone random seed); the resin slabs per pixel.
// ---------------------------------------------------------------------------------------------------------------

// order of the numbers in `p`:
//  0 base      resting brightness
//  1 breath    how deep the slow breathing goes (0..1)
//  2 breathHz  breaths per second
//  3 wave      brightness of the travelling band
//  4 waveHz    laps per second (signed: direction)
//  5 cu        band cycles round the ring (integer, so it wraps cleanly)
//  6 cv        band cycles round the tube (integer)
//  7 sharp     band sharpness (1 = soft cosine, 6 = thin glint)
//  8 rainbow   0..1 how much the colour follows the band's phase as a hue (rainbow)
//  9 sparkle   per-stone twinkle
// 10 ember     per-stone slow flicker, like coals
// 11 vary      fixed stone-to-stone brightness variation
// 12 swing     colour drift between colour A and B (0..1)
// 13 swingHz   speed of that drift
// 14 swu       drift cycles round the ring (any value)
// 15 swv       drift cycles round the tube
export const PROGRAMS = {
  violet: {
    label: 'Stillness', color: '#8b5cff', color2: '#4f73ff',
    p: [0.62, 0.38, 0.11, 0, 0, 1, 1, 1, 0, 0.1, 0, 0.22, 0.85, 0.035, 1, 1],
  },
  green: {
    label: 'Flow', color: '#14d86c', color2: '#5cffa6', gain: 0.8,
    p: [0.16, 0.12, 0.14, 1.2, 0.17, 1, 1, 3.2, 0, 0.05, 0, 0.14, 0.15, 0.05, 1, 0],
  },
  red: {
    label: 'Ember', color: '#ff3a30', color2: '#ff9a3c',
    p: [0.4, 0.28, 0.07, 0.3, 0.04, 2, 0, 1.4, 0, 0.0, 0.95, 0.4, 0.6, 0.04, 2, 1],
  },
  cyan: {
    label: 'Shimmer', color: '#22d3ff', color2: '#8fe6ff', gain: 0.85,
    p: [0.4, 0.12, 0.2, 0.6, 0.3, 5, 3, 6, 0, 0.9, 0, 0.2, 0.2, 0.1, 1, 1],
  },
  magenta: {
    label: 'Drift', color: '#ff4fd8', color2: '#7a5cff',
    p: [0.55, 0.25, 0.08, 0.45, -0.05, 1, 0, 1, 0, 0.06, 0, 0.18, 1.0, 0.05, 1, 1],
  },
  rainbow: {
    label: 'Vortex', color: '#ffffff', color2: '#ffffff', gain: 0.85,
    p: [0.55, 0.12, 0.1, 0.32, 0.09, 1, 1, 1.2, 1, 0.1, 0, 0.12, 0, 0, 0, 0],
  },
};

export const led = {
  level: { value: 0 },   // master brightness 0..1 (also drives the room dimming in main.js)
};

export const fx = {
  time: { value: 0 },
  mix: { value: 1 },
  gain: { value: 1.45 },
  peel: { value: 0 },    // 0..1: stones and resin dissolve round the ring, leaving the copper bare (Winding beat)
  mute: { value: 0 },    // 0..1: stones, resin and shell dim and lose colour so the copper alone carries the picture (Winding beat)
  pulse: { value: 0 },   // 0..1: light pulses running along the copper
  p: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
  c: { value: Array.from({ length: 4 }, () => new THREE.Color()) },
};

// GLSL shared by the slabs and the stones. fxLight(u, v, seed) returns the LED colour * brightness for a point.
export const FX_GLSL = /* glsl */ `
uniform vec4 uFxP[8];
uniform vec3 uFxC[4];
uniform float uFxMix;
uniform float uFxTime;
uniform float uFxLevel;
uniform float uFxGain;
uniform float uPeel;
uniform float uMute;
#define FX_TAU 6.28318530718
#define FX_R ${P.R.toFixed(4)}
#define FX_A ${P.A.toFixed(4)}
#define FX_B ${P.B.toFixed(4)}

float fxH(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
float fxN(float x){ float i = floor(x); float f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(fxH(i), fxH(i + 1.0), f); }

// 0..1 position of a point round the ring, mixed with a per-piece seed so the dissolve front is ragged
float fxPeelGate(vec3 p, float seed){ return (atan(p.y, p.x) / FX_TAU + 0.5) * 0.82 + seed * 0.18; }

vec3 fxHue(float h){ return clamp(abs(mod(fract(h) * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }

vec3 fxSlot(int s, float u, float v, float seed) {
  vec4 a = uFxP[s * 4], b = uFxP[s * 4 + 1], c = uFxP[s * 4 + 2], d = uFxP[s * 4 + 3];
  vec3 c0 = uFxC[s * 2], c1 = uFxC[s * 2 + 1];
  float t = uFxTime;
  float ph = (b.y * u + b.z * v) / FX_TAU - t * b.x;
  float band = pow(0.5 + 0.5 * cos(ph * FX_TAU), b.w);
  float breath = sin(t * a.z * FX_TAU);
  float I = a.x * (1.0 + a.y * breath);
  I += a.w * band;
  // per-stone twinkle: a narrow bright peak at a random rate and phase
  float tw = pow(max(0.0, sin(t * (1.2 + 2.6 * fxH(seed * 3.7)) + seed * 40.0)), 14.0);
  I += c.y * tw;
  // ember: each stone drifts slowly between dim and hot on its own
  float em = fxN(t * (0.25 + 0.35 * fxH(seed * 5.1)) + seed * 30.0);
  I *= mix(1.0, 0.25 + 1.5 * em, c.z);
  I *= 1.0 + c.w * (fxH(seed * 11.0) - 0.5) * 1.4;
  // colour: drift between A and B, crests lean to B, optional hue follow
  float sw = d.x * (0.5 + 0.5 * sin(FX_TAU * (d.z * u + d.w * v) / FX_TAU + t * d.y * FX_TAU));
  vec3 col = mix(c0, c1, clamp(sw, 0.0, 1.0));
  col = mix(col, c1, clamp(a.w * band * 0.7, 0.0, 1.0));
  col = mix(col, fxHue(ph), c.x);
  return col * max(I, 0.0);
}

vec3 fxLight(float u, float v, float seed) {
  vec3 a = fxSlot(0, u, v, seed);
  vec3 b = fxSlot(1, u, v, seed);
  return mix(a, b, uFxMix) * uFxLevel * uFxGain;
}

// angles of a point of the coil in the ring's own frame
vec2 fxUV(vec3 p) {
  return vec2(atan(p.y, p.x), atan(p.z / FX_B, (length(p.xy) - FX_R) / FX_A));
}
`;

export function fxUniforms(sh) {
  sh.uniforms.uFxP = fx.p;
  sh.uniforms.uFxC = fx.c;
  sh.uniforms.uFxMix = fx.mix;
  sh.uniforms.uFxTime = fx.time;
  sh.uniforms.uFxLevel = led.level;
  sh.uniforms.uFxGain = fx.gain;
  sh.uniforms.uPeel = fx.peel;
  sh.uniforms.uMute = fx.mute;
}

// ---------------------------------------------------------------------------------------------------------------
// Controller: holds slot A / slot B and animates between them.
// ---------------------------------------------------------------------------------------------------------------
const tmpC = new THREE.Color();

function writeSlot(slot, prog) {
  for (let k = 0; k < 4; k++) {
    fx.p.value[slot * 4 + k].set(prog.p[k * 4], prog.p[k * 4 + 1], prog.p[k * 4 + 2], prog.p[k * 4 + 3]);
  }
  const g = prog.gain ?? 1;
  fx.c.value[slot * 2].set(prog.color).multiplyScalar(g);
  fx.c.value[slot * 2 + 1].set(prog.color2).multiplyScalar(g);
}

export class Lighting {
  constructor() {
    this.name = 'off';
    this.target = 0;            // master level target
    this.slotB = 'violet';
    this.fade = 1;              // 0..1 progress of the A -> B crossfade
    this.fadeSecs = 1.3;
    this.manual = false;
    writeSlot(0, PROGRAMS.violet);
    writeSlot(1, PROGRAMS.violet);
    fx.mix.value = 1;
    this.accent = new THREE.Color('#8b5cff');   // the colour the page should take (CSS --led)
  }

  // pick a program by name ('off' turns the light out). instant = no fade (screenshots)
  set(name, instant = false) {
    this.manual = false;
    if (name === 'off' || !PROGRAMS[name]) {
      this.name = 'off';
      this.target = 0;
      if (instant) led.level.value = 0;
      return;
    }
    const wasOff = this.target === 0 && led.level.value < 0.02;
    this.name = name;
    this.target = 1;
    if (name === this.slotB && this.fade >= 1) return;
    if (wasOff || instant) {
      writeSlot(0, PROGRAMS[name]);
      writeSlot(1, PROGRAMS[name]);
      this.fade = 1;
      fx.mix.value = 1;
    } else {
      // continue from what is on screen now: slot B becomes slot A
      for (let k = 0; k < 4; k++) fx.p.value[k].copy(fx.p.value[4 + k]);
      fx.c.value[0].copy(fx.c.value[2]);
      fx.c.value[1].copy(fx.c.value[3]);
      writeSlot(1, PROGRAMS[name]);
      this.fade = 0;
      fx.mix.value = 0;
    }
    this.slotB = name;
    if (instant) { led.level.value = 1; this.accent.set(PROGRAMS[name].color); }
  }

  // scroll-driven use: blend two programs by hand (t 0..1) and set the master level
  blend(nameA, nameB, t, level = 1) {
    this.manual = true;
    writeSlot(0, PROGRAMS[nameA] || PROGRAMS.violet);
    writeSlot(1, PROGRAMS[nameB] || PROGRAMS.violet);
    fx.mix.value = t;
    led.level.value = level;
    this.target = level;
  }

  update(dt, now) {
    fx.time.value = now;
    if (this.manual) return;
    if (this.fade < 1) {
      this.fade = Math.min(1, this.fade + dt / this.fadeSecs);
      const e = this.fade * this.fade * (3 - 2 * this.fade);
      fx.mix.value = e;
    }
    led.level.value += (this.target - led.level.value) * Math.min(1, dt * 4.2);
    if (Math.abs(this.target - led.level.value) < 0.0005) led.level.value = this.target;

    // accent colour for the page: the program's main colour, or a slowly turning hue for the rainbow
    const prog = PROGRAMS[this.slotB];
    if (prog) {
      if (this.slotB === 'rainbow') tmpC.setHSL((now * 0.09) % 1, 1, 0.6);
      else tmpC.set(prog.color);
      this.accent.lerp(tmpC, Math.min(1, dt * 3));
    }
  }
}
