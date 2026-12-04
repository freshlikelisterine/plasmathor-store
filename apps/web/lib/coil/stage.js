import * as THREE from 'three';
import { P } from './params.js';
import { makeStudioEnvironment } from './env.js';
import { buildSurface } from './surface.js';
import { led, Lighting } from './light.js';
import { Post } from './post.js';
import { buildChips, chipMaterials } from './chips.js';
import { buildWires } from './wires.js';
import { buildBase } from './base.js';

// The Rodin Coil T6 on its own, for the store: the showcase page's hero without the
// scroll story, desk photos or exploded view. The other files in this folder are copies of the showcase's coil code.
// The light cycles through the programs (onAccent reports its colour, for the page glow). Nobody drives it: the coil
// swings slowly a little to each side and tilts, never so far that the name plate on the base leaves the front.
const ORDER = ['violet', 'magenta', 'cyan', 'green', 'red', 'rainbow'];
const HOLD_MS = 6500;
const VIEW = { az: 0.12, pol: 1.42 };
const SWING = { az: 0.42, azHz: 0.035, pol: 0.06, polHz: 0.023 }; // radians and cycles per second: one swing ~30 s
const TARGET_Y = (P.ringY + P.R + P.A + 0.1) / 2;

// frame: how much bigger the canvas is than the box the coil should fill (the canvas overflows it so the light can
// fade out softly instead of stopping at an edge).
// lite (phones and tablets): lower resolution, 2x MSAA, 5 bloom steps, a smaller shadow map and 30 fps. The swing is
// so slow that 30 fps looks the same. If even the lowest setting cannot hold ~20 fps, onGiveUp is called and the page
// shows the photo instead.
export function createCoilStage(canvas, { reduceMotion = false, frame: frameScale = 1, lite = false, onFirstFrame, onAccent, onGiveUp } = {}) {
  // antialias off on the canvas itself: the scene is drawn into Post's own MSAA target, the canvas only gets the composite
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // true product colours (ACES turns the copper pink)
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.environment = makeStudioEnvironment(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const post = new Post(renderer, lite ? { levels: 5, samples: 2 } : {});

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
  key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  // nothing in the scene moves (only the camera swings), so the shadow is drawn once, not every frame
  key.shadow.autoUpdate = false;
  key.shadow.needsUpdate = true;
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
  let pixelRatio = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2);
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
  // budget: ms between drawn frames (lite = 30 fps); "too slow" = averaging well over it
  const budget = lite ? 1000 / 30 : 1000 / 60;
  const tooSlow = lite ? 45 : 26;
  let raf = 0, running = false, lastNow = 0, startedAt = 0, slow = budget, slowFrames = 0, first = true, lastAccent = '';

  function frame(now) {
    raf = requestAnimationFrame(frame);
    // lite: skip screen refreshes until a 30 fps frame is due (the margin keeps 60 Hz screens at every 2nd refresh)
    if (lite && !first && now - lastNow < budget - 5) return;
    const dt = Math.min(0.1, (now - lastNow) / 1000);
    slow = slow * 0.9 + Math.min(150, now - lastNow) * 0.1;
    lastNow = now;
    // slow device: lower the resolution a step at a time; at the floor and still slow for ~2 s, hand back to the photo.
    // Not in the first 1.5 s after (re)starting: shader compiles and the page still loading would read as slow.
    const atFloor = pixelRatio <= 1;
    if (now - startedAt < 1500) slowFrames = 0;
    else if (slow > tooSlow && ++slowFrames > (atFloor ? 45 : lite ? 12 : 20)) {
      slowFrames = 0;
      if (!atFloor) { pixelRatio = Math.max(1, pixelRatio - 0.25); slow = budget; fit(); }
      else if (lite && onGiveUp) { cancelAnimationFrame(raf); running = false; onGiveUp(); return; }
    } else if (slow <= tooSlow) slowFrames = 0;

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
  }

  return {
    setActive(on) {
      if (on === running) return;
      running = on;
      if (on) { lastNow = startedAt = performance.now(); slow = budget; slowFrames = 0; raf = requestAnimationFrame(frame); }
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
