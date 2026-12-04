import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Real bloom for the lit coil, with the alpha channel kept: the canvas floats over the page (which changes
// colour and later scrolls through white and black sections), so the glow has to be part of the canvas itself.
//   1. the scene is rendered (MSAA, half-float, linear HDR) into a render target
//   2. a dual-filter mip chain (soft threshold + Karis average on the first step, so tiny specular glints do not
//      flicker) blurs the bright parts, upsampling additively back to the top
//   3. the composite adds the glow to the scene, tone-maps (Neutral, same as before) and writes premultiplied
//      colour whose alpha also covers the glow, so it lights the page behind the canvas
const VERT = /* glsl */ `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const DOWN = /* glsl */ `
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uFirst;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
vec3 s(vec2 o) { return texture2D(tSrc, vUv + o * uTexel).rgb; }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 thresh(vec3 c) {
  float br = max(c.r, max(c.g, c.b));
  float rq = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  rq = rq * rq / (4.0 * uKnee + 1e-4);
  return c * (max(rq, br - uThreshold) / max(br, 1e-4));
}
void main() {
  vec3 a = s(vec2(-2.0, 2.0)), b = s(vec2(0.0, 2.0)), c = s(vec2(2.0, 2.0));
  vec3 d = s(vec2(-2.0, 0.0)), e = s(vec2(0.0, 0.0)), f = s(vec2(2.0, 0.0));
  vec3 g = s(vec2(-2.0, -2.0)), h = s(vec2(0.0, -2.0)), i = s(vec2(2.0, -2.0));
  vec3 j = s(vec2(-1.0, 1.0)), k = s(vec2(1.0, 1.0)), l = s(vec2(-1.0, -1.0)), m = s(vec2(1.0, -1.0));
  vec3 o;
  if (uFirst > 0.5) {
    a = thresh(a); b = thresh(b); c = thresh(c); d = thresh(d); e = thresh(e); f = thresh(f);
    g = thresh(g); h = thresh(h); i = thresh(i); j = thresh(j); k = thresh(k); l = thresh(l); m = thresh(m);
    vec3 g0 = (a + b + d + e) * 0.25, g1 = (b + c + e + f) * 0.25, g2 = (d + e + g + h) * 0.25, g3 = (e + f + h + i) * 0.25, g4 = (j + k + l + m) * 0.25;
    float w0 = 1.0 / (1.0 + lum(g0)), w1 = 1.0 / (1.0 + lum(g1)), w2 = 1.0 / (1.0 + lum(g2)), w3 = 1.0 / (1.0 + lum(g3)), w4 = 1.0 / (1.0 + lum(g4));
    o = (g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3) * 0.125 + g4 * w4 * 0.5;
    o /= (w0 + w1 + w2 + w3) * 0.125 + w4 * 0.5;
  } else {
    o = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  }
  gl_FragColor = vec4(o, 1.0);
}`;

const UP = /* glsl */ `
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uScatter;
varying vec2 vUv;
vec3 s(vec2 o) { return texture2D(tSrc, vUv + o * uTexel).rgb; }
void main() {
  vec3 c = s(vec2(0.0)) * 4.0
         + (s(vec2(-1.0, 0.0)) + s(vec2(1.0, 0.0)) + s(vec2(0.0, -1.0)) + s(vec2(0.0, 1.0))) * 2.0
         + (s(vec2(-1.0, -1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0)) + s(vec2(1.0, 1.0)));
  gl_FragColor = vec4(c * (uScatter / 16.0), 1.0);
}`;

const COMPOSITE = /* glsl */ `
precision highp float;
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform float uBloom;
uniform vec4 uFocus;     // xy = focus point (uv), z = sharp radius (in heights), w = max blur radius in pixels (0 = off)
uniform vec2 uRes;
#include <tonemapping_pars_fragment>
#include <colorspace_pars_fragment>
varying vec2 vUv;
void main() {
  vec4 sc = texture2D(tScene, vUv);
  if (uFocus.w > 0.01) {
    // focus pull: sharp round the focus point, a golden-angle disc blur that grows with the distance from it
    vec2 d = (vUv - uFocus.xy) * vec2(uRes.x / uRes.y, 1.0);
    float k = smoothstep(uFocus.z, uFocus.z + 0.42, length(d));
    float rad = k * uFocus.w;
    if (rad > 0.4) {
      vec4 acc = sc;
      float wsum = 1.0;
      for (int i = 0; i < 40; i++) {
        float fi = float(i) + 0.5;
        float r = sqrt(fi / 40.0) * rad;
        float a = fi * 2.39996323;
        vec4 t = texture2D(tScene, vUv + vec2(cos(a), sin(a)) * r / uRes);
        acc += t; wsum += 1.0;
      }
      sc = acc / wsum;
    }
  }
  vec3 glow = texture2D(tBloom, vUv).rgb * uBloom;
  vec3 c = NeutralToneMapping(sc.rgb + glow);
  c = clamp(c, 0.0, 1.0);
  c = sRGBTransferOETF(vec4(c, 1.0)).rgb;
  // alpha also covers the glow so it adds light to whatever is behind the canvas
  float a = clamp(max(sc.a, max(c.r, max(c.g, c.b))), 0.0, 1.0);
  gl_FragColor = vec4(c, a);
}`;

export class Post {
  // levels: bloom blur steps; samples: MSAA on the scene render (phones use fewer of both).
  constructor(renderer, { levels = 6, samples = 4 } = {}) {
    this.renderer = renderer;
    this.levels = levels;
    this.strength = 0;     // bloom amount, driven by the LED level
    this.focus = new THREE.Vector4(0.5, 0.5, 0.2, 0);   // see COMPOSITE: x, y (uv), sharp radius, max blur (css px); w = 0 is off
    this.threshold = 0.75;
    this.knee = 0.5;
    this.scatter = 0.85;

    const rtOpts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.scene = new THREE.WebGLRenderTarget(4, 4, { ...rtOpts, depthBuffer: true, samples });
    this.mips = Array.from({ length: levels }, () => new THREE.WebGLRenderTarget(4, 4, rtOpts));

    const mk = (frag, uniforms, extra = {}) => new THREE.RawShaderMaterial({
      vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...extra,
    });
    this.downMat = mk(DOWN, {
      tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 },
      uThreshold: { value: this.threshold }, uKnee: { value: this.knee },
    });
    this.upMat = mk(UP, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uScatter: { value: this.scatter } },
      { blending: THREE.AdditiveBlending });
    this.compMat = mk(COMPOSITE, {
      tScene: { value: null }, tBloom: { value: null }, uBloom: { value: 1 },
      uFocus: { value: new THREE.Vector4(0.5, 0.5, 0.2, 0) }, uRes: { value: new THREE.Vector2(1, 1) }, toneMappingExposure: { value: 1 },
    }, { blending: THREE.NoBlending });
    this.compMat.defines = { NEUTRAL_TONE_MAPPING: '', SRGB_TRANSFER: '' };
    this.quad = new FullScreenQuad(this.downMat);
  }

  setSize(w, h, pr) {
    const W = Math.max(2, Math.floor(w * pr)), H = Math.max(2, Math.floor(h * pr));
    this.scene.setSize(W, H);
    this.pr = pr;
    this.mips.forEach((m, i) => m.setSize(Math.max(2, W >> (i + 1)), Math.max(2, H >> (i + 1))));
  }

  _run(mat, target) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.quad.render(this.renderer);
  }

  render(scene, camera) {
    const r = this.renderer;
    r.setRenderTarget(this.scene);
    r.clear();
    r.render(scene, camera);

    const on = this.strength > 0.002;
    if (on) {
      // down
      let src = this.scene;
      this.mips.forEach((m, i) => {
        this.downMat.uniforms.tSrc.value = src.texture;
        this.downMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
        this.downMat.uniforms.uFirst.value = i === 0 ? 1 : 0;
        this.downMat.uniforms.uThreshold.value = this.threshold;
        this.downMat.uniforms.uKnee.value = this.knee;
        this._run(this.downMat, m);
        src = m;
      });
      // up (additive into the next larger level)
      this.upMat.uniforms.uScatter.value = this.scatter;
      for (let i = this.levels - 1; i > 0; i--) {
        const from = this.mips[i], to = this.mips[i - 1];
        this.upMat.uniforms.tSrc.value = from.texture;
        this.upMat.uniforms.uTexel.value.set(1 / from.width, 1 / from.height);
        this._run(this.upMat, to);
      }
    }

    this.compMat.uniforms.tScene.value = this.scene.texture;
    this.compMat.uniforms.tBloom.value = this.mips[0].texture;
    this.compMat.uniforms.uBloom.value = on ? this.strength : 0;
    this.compMat.uniforms.uFocus.value.set(this.focus.x, this.focus.y, this.focus.z, this.focus.w * (this.pr || 1));
    this.compMat.uniforms.uRes.value.set(this.scene.width, this.scene.height);
    this.compMat.uniforms.toneMappingExposure.value = r.toneMappingExposure;
    this._run(this.compMat, null);
  }
}
