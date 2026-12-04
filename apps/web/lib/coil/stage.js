import * as THREE from 'three';
import { P } from './params.js';
import { makeStudioEnvironment } from './env.js';
import { buildSurface } from './surface.js';
import { led, Lighting } from './light.js';
import { Post } from './post.js';
import { buildChips, chipMaterials } from './chips.js';
import { buildWires } from './wires.js';
import { buildBase } from './base.js';

// The Rodin Coil T6 on its own, for the store: the showcase's hero (05_website-showcase/src/main.js) without the
// scroll story, desk photos or exploded view. The other files in this folder are copies of 05_website-showcase/src/coil.
// The light cycles through the programs (onAccent reports its colour, for the page glow). Nobody drives it: the coil
// swings slowly a little to each side and tilts, never so far that the name plate on the base leaves the front.
const ORDER = ['violet', 'magenta', 'cyan', 'green', 'red', 'rainbow'];
const HOLD_MS = 6500;
const VIEW = { az: 0.12, pol: 1.42 };
const SWING = { az: 0.42, azHz: 0.035, pol: 0.06, polHz: 0.023 }; // radians and cycles per second: one swing ~30 s
const TARGET_Y = (P.ringY + P.R + P.A + 0.1) / 2;

// frame: how much bigger the canvas is than the box the coil should fill (the canvas overflows it so the light can
// fade out softly instead of stopping at an edge).
export function createCoilStage(canvas, { reduceMotion = false, frame: frameScale = 1, onFirstFrame, onAccent } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // true product colours (ACES turns the copper pink)
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.environment = makeStudioEnvironment(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const post = new Post(renderer);

  const coil = new THREE.Group();
  const ring = new THREE.Group();
  ring.position.y = P.ringY;
  ring.add(buildSurface(), buildChips(), buildWires());
  coil.add(buildBase(), ring);
  scene.add(coil);

  const target = new THREE.Vector3(0, TARGET_Y, 0);
  const key = new THREE.DirectionalLight(0xfff9f6, 2.6);
  key.position.set(-6.5, 4.6, 8.5); // front-left and low, so every face of the base reads
  key.target.position.copy(target);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 3;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 34 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  const fill = new THREE.DirectionalLight(0xfff4f4, 0.8);
  fill.position.set(6, 2.5, -2);
  fill.target.position.copy(target);
  // the LEDs spill their colour onto the base
  const glow = new THREE.PointLight(0x8b5cff, 0, 0, 2);
  glow.position.set(0, P.ringY - 1.4, 2.2);
  scene.add(key, key.target, fill, fill.target, glow);

  /* size: keep the whole coil in view whatever the box shape */
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  let fitDist = 9;
  function fit() {
    const W = canvas.clientWidth || 1, H = canvas.clientHeight || 1;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(W, H, false);
    post.setSize(W, H, pixelRatio);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    const vf = THREE.MathUtils.degToRad(camera.fov);
    const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    fitDist = Math.max((5.2 * frameScale) / 2 / Math.tan(vf / 2), (4.1 * frameScale) / 2 / Math.tan(hf / 2));
  }
  fit();
  const resizeObserver = new ResizeObserver(fit);
  resizeObserver.observe(canvas);

  /* light programs: start violet, then cycle (reduced motion: stay violet) */
  const lighting = new Lighting();
  let program = 0;
  lighting.set(ORDER[program]);
  let nextChange = performance.now() + HOLD_MS;

  /* loop: only runs while the band is on screen */
  const sph = new THREE.Spherical();
  let raf = 0, running = false, lastNow = 0, slow = 16, slowFrames = 0, first = true, lastAccent = '';

  function frame(now) {
    const dt = Math.min(0.1, (now - lastNow) / 1000);
    slow = slow * 0.95 + Math.min(100, now - lastNow) * 0.05;
    lastNow = now;
    // slow machine: lower the resolution a step at a time
    if (slow > 26 && pixelRatio > 1 && ++slowFrames > 20) { pixelRatio = Math.max(1, pixelRatio - 0.25); slow = 16; slowFrames = 0; fit(); }

    if (!reduceMotion && now > nextChange) {
      program = (program + 1) % ORDER.length;
      lighting.set(ORDER[program]);
      nextChange = now + HOLD_MS;
    }
    lighting.update(dt, now / 1000);

    const sec = reduceMotion ? 0 : now / 1000;
    sph.set(
      fitDist,
      VIEW.pol + SWING.pol * Math.sin(sec * SWING.polHz * 2 * Math.PI),
      VIEW.az + SWING.az * Math.sin(sec * SWING.azHz * 2 * Math.PI)
    );
    camera.position.setFromSpherical(sph).add(target);
    camera.lookAt(target);

    // lit look from the showcase: less studio light, the program colour on the base, bloom on the crystals
    const L = led.level.value;
    scene.environmentIntensity = 0.52 * (1 - 0.7 * L);
    key.intensity = 3.8 - 3.6 * L;
    fill.intensity = 1.1 * (1 - L);
    glow.color.copy(lighting.accent);
    glow.intensity = 7 * L;
    renderer.toneMappingExposure = 1 + 0.2 * L;
    post.strength = 1.15 * L;
    chipMaterials.forEach((m) => m.color.setScalar(1 - 0.72 * L));

    post.render(scene, camera);
    const hex = lighting.accent.getHexString();
    if (hex !== lastAccent) { lastAccent = hex; onAccent?.('#' + hex); }
    if (first) { first = false; onFirstFrame?.(); }
    raf = requestAnimationFrame(frame);
  }

  return {
    setActive(on) {
      if (on === running) return;
      running = on;
      if (on) { lastNow = performance.now(); raf = requestAnimationFrame(frame); }
      else cancelAnimationFrame(raf);
    },
    dispose() {
      cancelAnimationFrame(raf);
      running = false;
      resizeObserver.disconnect();
      renderer.dispose();
    },
  };
}
