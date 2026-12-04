import * as THREE from 'three';
import { P, TAU } from './params.js';
import { outline, rimHeight } from './baseShape.js';

// The pedestal, as on the real piece: a hollow "boat" cup (front panel as wide as the plate, rounded creases,
// facets angling back to sharp-cornered end faces) whose rim wraps round the underside of the ring.
// Dusty rose finish with horizontal brushing, the plate on the leaning front, a 5-pin port on the right end.

function brushedCanvas(vertical, size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 3400; i++) {
    const a = Math.random() * size, b = Math.random() * size, len = 40 + Math.random() * 300;
    const v = 70 + Math.random() * 130;
    g.strokeStyle = `rgba(${v},${v},${v},${0.12 + Math.random() * 0.3})`;
    g.lineWidth = 0.5 + Math.random() * 1.1;
    g.beginPath();
    if (vertical) { g.moveTo(a, b); g.lineTo(a + (Math.random() - 0.5) * 1.5, b + len); }
    else { g.moveTo(a, b); g.lineTo(a + len, b + (Math.random() - 0.5) * 1.5); }
    g.stroke();
  }
  return c;
}
function brushedTexture(vertical) {
  const t = new THREE.CanvasTexture(brushedCanvas(vertical));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

// plate artwork: colour map (black print on pale satin rose) and a matching bump.
// Layout measured off the real plate as fractions of its width/height; geometric sans (Poppins).
// Drawn once straight away and again when the webfont has loaded.
function plateArt() {
  const W = 1280, H = 640;
  const FONT = 'Poppins, "Segoe UI", Arial, sans-serif';
  const paint = (g, ink) => {
    g.strokeStyle = ink; g.fillStyle = ink;
    // seed-of-life mark: centre at 23% / 36%, outer circle ~39% of the plate height
    const cx = 0.23 * W, cy = 0.36 * H, rad = 0.098 * H;
    g.lineWidth = 6;
    const dots = [[0, 0]];
    for (let k = 0; k < 6; k++) dots.push([Math.cos((k * Math.PI) / 3 + Math.PI / 6) * rad, Math.sin((k * Math.PI) / 3 + Math.PI / 6) * rad]);
    dots.forEach(([dx, dy]) => { g.beginPath(); g.arc(cx + dx, cy + dy, rad, 0, TAU); g.stroke(); });
    g.beginPath(); g.arc(cx, cy, rad * 2, 0, TAU); g.stroke();

    // "Plasma THOR": from 36% to ~88% of the width, baseline at 39%
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    const x0 = 0.36 * W, base = 0.39 * H, span = 0.5 * W;
    g.font = `500 100px ${FONT}`; const pw100 = g.measureText('Plasma').width;
    g.font = `700 100px ${FONT}`; const tw100 = g.measureText('THOR').width;
    const size = (100 * span) / (pw100 + tw100 + 18);
    const k = size / 100, pw = pw100 * k, tw = tw100 * k, sp = 18 * k;
    g.font = `500 ${size}px ${FONT}`; g.fillText('Plasma', x0, base);
    g.font = `700 ${size}px ${FONT}`; g.fillText('THOR', x0 + pw + sp, base);
    // registered mark
    const rx = x0 + pw + sp + tw + size * 0.2, ry = base - size * 0.66, rr = size * 0.13;
    g.lineWidth = size * 0.035;
    g.beginPath(); g.arc(rx, ry, rr, 0, TAU); g.stroke();
    g.font = `700 ${size * 0.17}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('R', rx, ry + size * 0.01);
    g.textBaseline = 'alphabetic';

    // "— AKASHA Core —" centred under the wordmark
    // the whole "— AKASHA Core —" line spans ~43% of the plate width on the real piece
    const mid = x0 + (pw + sp + tw) / 2;
    const ak = size * 0.5;
    const ay = base + size * 0.68;
    g.font = `600 ${ak}px ${FONT}`;
    g.fillText('AKASHA Core', mid, ay);
    const aw = g.measureText('AKASHA Core').width;
    const dy = ay - ak * 0.36;
    g.fillRect(mid - aw / 2 - ak * 1.75, dy, ak * 1.35, Math.max(3, ak * 0.09));
    g.fillRect(mid + aw / 2 + ak * 0.4, dy, ak * 1.35, Math.max(3, ak * 0.09));

    // "Rodin Coil T6": 23%..78% of the width, baseline at 81%
    g.font = `500 100px ${FONT}`;
    const rw100 = g.measureText('Rodin Coil T6').width;
    const rs = (100 * 0.55 * W) / rw100;
    g.font = `500 ${rs}px ${FONT}`;
    g.textAlign = 'center';
    g.fillText('Rodin Coil T6', 0.505 * W, 0.81 * H);
  };

  const colorC = document.createElement('canvas'); colorC.width = W; colorC.height = H;
  const bumpC = document.createElement('canvas'); bumpC.width = W; bumpC.height = H;
  const brush = brushedCanvas(false, 512);
  const colorT = new THREE.CanvasTexture(colorC);
  colorT.colorSpace = THREE.SRGBColorSpace; colorT.anisotropy = 16;
  const bumpT = new THREE.CanvasTexture(bumpC);
  bumpT.colorSpace = THREE.NoColorSpace; bumpT.anisotropy = 16;

  const render = () => {
    const cg = colorC.getContext('2d');
    cg.globalCompositeOperation = 'source-over'; cg.globalAlpha = 1;
    const grad = cg.createLinearGradient(0, 0, W, H);
    // clean pale peach print surface (the real plate shows almost no brushing)
    grad.addColorStop(0, '#fde9df'); grad.addColorStop(0.5, '#f9e0d5'); grad.addColorStop(1, '#fce6dc');
    cg.fillStyle = grad; cg.fillRect(0, 0, W, H);
    cg.globalAlpha = 0.035; cg.drawImage(brush, 0, 0, W, H); cg.globalAlpha = 1;
    paint(cg, '#141418');
    colorT.needsUpdate = true;

    const bg = bumpC.getContext('2d');
    bg.fillStyle = '#ffffff'; bg.fillRect(0, 0, W, H);
    bg.globalAlpha = 0.3; bg.drawImage(brush, 0, 0, W, H);
    bg.globalAlpha = 0.85; paint(bg, '#000000'); bg.globalAlpha = 1;
    bumpT.needsUpdate = true;
  };
  render();
  if (document.fonts) {
    Promise.all(['500', '600', '700'].map((w) => document.fonts.load(`${w} 100px Poppins`))).then(render).catch(() => {});
  }
  return { colorT, bumpT, W, H };
}

export function buildBase() {
  const { Wt, Dt, Wb, Db, H } = P.base;
  const group = new THREE.Group();
  const RIM = 0.034;   // thickness of the cup wall at the rim
  const BEV = 0.012;   // small round-over on the outer edge of the rim
  const DEEP = 0.12;   // the hollow inside drops almost to the floor

  const top = outline(1), bot = outline(0);
  const UP = 14;

  // ---- outer walls: one smooth strip per segment (rounded creases), sharp where segments meet ----
  const wPos = [], wUv = [], wIdx = [];
  const loop = [];
  let run = 0;
  top.forEach((seg, si) => {
    const bseg = bot[si];
    const base = wPos.length / 3;
    for (let i = 0; i < seg.length; i++) {
      const t = seg[i], b = bseg[i];
      if (i > 0) run += Math.hypot(t[0] - seg[i - 1][0], t[1] - seg[i - 1][1]);
      const yTop = rimHeight(t, b);
      const f = yTop / H;
      if (i < seg.length - 1) loop.push({ x: b[0] + (t[0] - b[0]) * f, z: b[1] + (t[1] - b[1]) * f, y: yTop, t, b });
      for (let k = 0; k <= UP; k++) {
        const y = (yTop - BEV) * (k / UP);
        const ff = y / H;
        wPos.push(b[0] + (t[0] - b[0]) * ff, y, b[1] + (t[1] - b[1]) * ff);
        wUv.push(run * 0.7, y * 0.7);
      }
    }
    for (let i = 0; i < seg.length - 1; i++) {
      for (let k = 0; k < UP; k++) {
        const a = base + i * (UP + 1) + k, b = base + (i + 1) * (UP + 1) + k, c = a + 1, d = b + 1;
        wIdx.push(a, b, c, b, d, c);
      }
    }
  });
  const wall = new THREE.BufferGeometry();
  wall.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
  wall.setAttribute('uv', new THREE.Float32BufferAttribute(wUv, 2));
  wall.setIndex(wIdx);
  wall.computeVertexNormals();
  const orient = (g, test) => {
    const p = g.attributes.position, n = g.attributes.normal;
    let s = 0;
    for (let i = 0; i < p.count; i += 3) s += test(p, n, i);
    if (s < 0) {
      const idx = g.index;
      for (let i = 0; i < idx.count; i += 3) { const t = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, t); }
      g.computeVertexNormals();
    }
  };
  orient(wall, (p, n, i) => p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i));
  // studio falloff baked per vertex: faces turned towards the front-left softbox are lighter, faces turned
  // away go darker, the rounded creases roll between the two (as in the photos). Orbiting moves the camera,
  // not the coil, so this stays consistent with the real lights from every angle.
  {
    const p = wall.attributes.position, n = wall.attributes.normal;
    const Lb = new THREE.Vector3(-0.62, 0.15, 0.77).normalize();
    const nv = new THREE.Vector3();
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      nv.fromBufferAttribute(n, i);
      const lit = THREE.MathUtils.smoothstep(nv.dot(Lb), -0.35, 0.95);
      const f = (0.7 + 0.3 * lit) * (0.93 + 0.07 * Math.min(1, p.getY(i) / H));
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = f;
    }
    wall.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }

  // ---- rim: round-over, thin flat top, then a sheer inner wall down into a dark hollow ----
  const L = loop.length;
  const DROP = 8, FLOOR = 6;
  const cols = [], aos = [];
  for (let i = 0; i < L; i++) {
    const q = loop[i];
    const len = Math.max(0.3, Math.hypot(q.x, q.z));
    const col = [], ao = [];
    const at = (d, y, a) => { const s = Math.max(0.02, 1 - d / len); col.push([q.x * s, y, q.z * s]); ao.push(a); };
    at(0, q.y - BEV, 1);                    // outer edge, on the wall
    at(BEV * 0.35, q.y - BEV * 0.25, 1);    // round-over
    at(BEV, q.y, 1);                        // flat top of the rim
    at(RIM - 0.004, q.y, 0.85);
    at(RIM, q.y - 0.006, 0.55);             // inner edge
    // the inner wall: follows the lean of the outer wall, RIM inside it, and falls away into shadow
    let last = null;
    for (let k = 1; k <= DROP; k++) {
      const y = q.y - 0.006 - (q.y - 0.006 - DEEP) * (k / DROP);
      const f = y / H;
      const wx = q.b[0] + (q.t[0] - q.b[0]) * f, wz = q.b[1] + (q.t[1] - q.b[1]) * f;
      const wl = Math.max(0.3, Math.hypot(wx, wz)), s = 1 - (RIM + 0.004) / wl;
      col.push([wx * s, y, wz * s]);
      ao.push(0.08 + 0.3 * Math.pow(1 - k / DROP, 4));
      last = [wx * s, wz * s];
    }
    for (let k = 1; k <= FLOOR; k++) {
      const s = Math.max(0.02, 1 - k / FLOOR);
      col.push([last[0] * s, DEEP, last[1] * s]); ao.push(0.05);
    }
    cols.push(col); aos.push(ao);
  }
  const NR = cols[0].length;
  const rP = [], rUv = [], rC = [], rIdx = [], rInner = [];
  for (let i = 0; i < L; i++) {
    for (let k = 0; k < NR; k++) {
      const [x, y, z] = cols[i][k];
      rP.push(x, y, z);
      rUv.push(x * 0.7, z * 0.7);
      rC.push(aos[i][k], aos[i][k], aos[i][k]);
    }
  }
  for (let i = 0; i < L; i++) {
    const n = (i + 1) % L;
    for (let k = 0; k < NR - 1; k++) {
      const a = i * NR + k, b = n * NR + k, c = i * NR + k + 1, d = n * NR + k + 1;
      rIdx.push(a, b, c, b, d, c);
      rInner.push(k >= 4, k >= 4);   // one flag per triangle: the sheer inner wall and floor get their own, darker material
    }
  }
  const rim = new THREE.BufferGeometry();
  rim.setAttribute('position', new THREE.Float32BufferAttribute(rP, 3));
  rim.setAttribute('uv', new THREE.Float32BufferAttribute(rUv, 2));
  rim.setAttribute('color', new THREE.Float32BufferAttribute(rC, 3));
  rim.setIndex(rIdx);
  rim.computeVertexNormals();
  orient(rim, (p, n, i) => n.getY(i));
  // split into the rim top (rose finish) and the inside of the cup (dark, so the exploded view is not an empty pink box)
  const rimIn = new THREE.BufferGeometry();
  {
    const ix = rim.index, top = [], inn = [];
    for (let t = 0; t < ix.count / 3; t++) (rInner[t] ? inn : top).push(ix.getX(t * 3), ix.getX(t * 3 + 1), ix.getX(t * 3 + 2));
    rim.setIndex(top);
    rimIn.setAttribute('position', rim.attributes.position);
    rimIn.setAttribute('normal', rim.attributes.normal);
    rimIn.setAttribute('uv', rim.attributes.uv);
    rimIn.setAttribute('color', rim.attributes.color);
    rimIn.setIndex(inn);
  }

  // bottom plate so the cup is closed underneath
  const botPts = [];
  bot.forEach((seg) => seg.slice(0, -1).forEach(([x, z]) => botPts.push(new THREE.Vector2(x, -z))));
  const floor = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(botPts)), new THREE.MeshStandardMaterial({ color: 0x3a2a26 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.001;
  group.add(floor);

  const brushed = brushedTexture(false);
  const finish = () => new THREE.MeshPhysicalMaterial({
    // dusty pink; little metal so the faces in shade stay rose instead of going brown
    // greyish dusty rose (photo), not peach. Mostly diffuse and low env so the direct lights shape the faces
    // satin finish: the colour stays rose (low metalness) but a soft clearcoat sheen makes every face catch
    // the studio lights differently, which is what gives the real base its strong face-to-face shading
    color: 0xcfaeab,
    metalness: 0.12,
    roughness: 0.36,
    clearcoat: 0.7,
    clearcoatRoughness: 0.2,
    specularIntensity: 1,
    bumpMap: brushed,
    bumpScale: 0.3,
    envMapIntensity: 0.45,   // less even ambient: the key/rim lights and their satin highlights do the shaping
  });
  const matWall = finish();
  matWall.vertexColors = true;
  const matTop = finish();
  matTop.vertexColors = true;
  matTop.side = THREE.DoubleSide;
  const matInner = new THREE.MeshStandardMaterial({ color: 0x3a2c30, roughness: 0.62, metalness: 0.2, vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.5 });
  [[wall, matWall], [rim, matTop], [rimIn, matInner]].forEach(([g, mat]) => {
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  });

  // ---- plate: pale satin rose with real thickness, on a thin black pad, on the leaning front panel ----
  const art = plateArt();
  const tilt = Math.atan((Dt - Db) / H);
  const plateW = 1.34, plateH = plateW * (art.H / art.W);
  const yPlate = 0.065 + plateH / 2;          // sits just above the bottom edge, as on the real piece
  const zPlate = THREE.MathUtils.lerp(Db, Dt, yPlate / H);
  const plateGroup = new THREE.Group();
  plateGroup.position.set(0, yPlate, zPlate);
  plateGroup.rotation.x = tilt;

  // the real plate (user-marked photo, confirmed): straight top, sides vertical for only the top ~10%, then
  // ONE long straight cut in to a bottom ~70% as wide; small rounded corners. Do not change without asking.
  const plaqueShape = (w, h, r) => {
    const s = new THREE.Shape();
    const bw = w * 0.7, knee = h / 2 - h * 0.1, rb = r * 0.8;
    const ang = Math.atan2((w - bw) / 2, knee + h / 2);
    s.moveTo(-bw / 2 + rb, -h / 2);
    s.lineTo(bw / 2 - rb, -h / 2);
    s.quadraticCurveTo(bw / 2, -h / 2, bw / 2 + rb * Math.sin(ang), -h / 2 + rb * Math.cos(ang));
    s.lineTo(w / 2, knee);
    s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, knee);
    s.lineTo(-bw / 2 - rb * Math.sin(ang), -h / 2 + rb * Math.cos(ang));
    s.quadraticCurveTo(-bw / 2, -h / 2, -bw / 2 + rb, -h / 2);
    return s;
  };

  // thin dark adhesive layer under the plate, visible as a black edge
  const backing = new THREE.Mesh(
    new THREE.ExtrudeGeometry(plaqueShape(plateW - 0.012, plateH - 0.012, 0.035), { depth: 0.008, bevelEnabled: false, curveSegments: 8 }),
    new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.7 })
  );
  backing.castShadow = true;
  plateGroup.add(backing);

  const plateGeo = new THREE.ExtrudeGeometry(plaqueShape(plateW, plateH, 0.04), {
    depth: 0.02, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3, curveSegments: 10,
  });
  {
    const p = plateGeo.attributes.position, uv = plateGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / plateW + 0.5, p.getY(i) / plateH + 0.5);
  }
  const plate = new THREE.Mesh(
    plateGeo,
    new THREE.MeshPhysicalMaterial({
      map: art.colorT, bumpMap: art.bumpT, bumpScale: 0.9, metalness: 0.06, roughness: 0.45,
      clearcoat: 0.2, clearcoatRoughness: 0.35, envMapIntensity: 0.9,
    })
  );
  plate.position.z = 0.008;
  plate.castShadow = true; plate.receiveShadow = true;
  plateGroup.add(plate);
  group.add(plateGroup);

  // ---- 5-pin connector on the right-hand end face ----
  const beta = Math.atan((Wt - Wb) / H);
  const fPort = 0.36;
  const port = new THREE.Group();
  port.position.set(THREE.MathUtils.lerp(Wb, Wt, fPort), H * fPort, 0.0);
  port.rotation.z = -(Math.PI / 2 + beta);   // local +Y -> outward normal of the end face
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xb9b6b2, metalness: 1, roughness: 0.28, envMapIntensity: 1.3 });
  const black = new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.55 });
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xd7b25a, metalness: 1, roughness: 0.25 });
  const addCyl = (rt, rb, h, y, mat, seg = 40) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.y = y; m.castShadow = true; m.receiveShadow = true; port.add(m); return m;
  };
  addCyl(0.1, 0.1, 0.014, 0.007, black);
  addCyl(0.085, 0.085, 0.034, 0.025, steel);
  addCyl(0.07, 0.07, 0.04, 0.03, black);
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.014, 6), steel);
  nut.position.y = 0.012; nut.castShadow = true; port.add(nut);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU + 0.3;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.032, 10), brass);
    pin.position.set(Math.cos(a) * 0.045, 0.048, Math.sin(a) * 0.045);
    port.add(pin);
  }
  group.add(port);

  // ---- inside the cup (seen when the layers pull apart): a dark driver board with a few parts. Illustrative. ----
  {
    const boardMat = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.55, metalness: 0.3 });
    const partMat = new THREE.MeshStandardMaterial({ color: 0x2b2d33, roughness: 0.4, metalness: 0.6 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xb8923c, roughness: 0.35, metalness: 0.9 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 0.5), boardMat);
    board.position.set(0.02, DEEP + 0.02, 0.02);
    board.castShadow = board.receiveShadow = true;
    group.add(board);
    const addPart = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, DEEP + 0.04 + y, z); m.castShadow = true; group.add(m); return m; };
    for (let k = 0; k < 4; k++) addPart(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 20), partMat, -0.62 + k * 0.13, 0.07, -0.12);
    addPart(new THREE.BoxGeometry(0.3, 0.05, 0.2), partMat, 0.12, 0.025, 0.08);
    addPart(new THREE.BoxGeometry(0.16, 0.04, 0.16), partMat, 0.42, 0.02, -0.1);
    addPart(new THREE.BoxGeometry(0.5, 0.012, 0.012), gold, -0.2, 0.006, 0.17);
    addPart(new THREE.BoxGeometry(0.012, 0.012, 0.22), gold, -0.45, 0.006, 0.07);
    addPart(new THREE.BoxGeometry(0.3, 0.012, 0.012), gold, 0.3, 0.006, -0.2);
  }

  // ---- the cable and its 5-pin plug: slides onto the connector in the Power beat ----
  const axis = new THREE.Vector3(Math.cos(beta), -Math.sin(beta), 0);      // out of the end face
  const P0 = new THREE.Vector3(THREE.MathUtils.lerp(Wb, Wt, fPort), H * fPort, 0);
  const plug = new THREE.Group();
  plug.visible = false;
  {
    const rubber = new THREE.MeshPhysicalMaterial({ color: 0x0d0d10, roughness: 0.5, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.5 });
    const anod = new THREE.MeshPhysicalMaterial({ color: 0x25262b, roughness: 0.34, metalness: 1, envMapIntensity: 1.4 });
    // body of the plug in the port frame (local +Y = out of the face): sleeve, knurled coupling ring, tapering boot
    const prof = [[0, 0.052], [0.108, 0.052], [0.108, 0.012], [0.122, 0.012], [0.122, 0.07], [0.118, 0.2], [0.1, 0.206], [0.1, 0.236], [0.082, 0.246], [0.062, 0.275], [0.04, 0.31]];
    const lathe = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 64), anod);
    lathe.material.side = THREE.DoubleSide;
    lathe.castShadow = true;
    const boot = new THREE.Mesh(new THREE.LatheGeometry([[0.092, 0.236], [0.072, 0.26], [0.054, 0.32], [0.043, 0.38], [0.04, 0.44]].map(([r, y]) => new THREE.Vector2(r, y)), 48), rubber);
    boot.material.side = THREE.DoubleSide;
    boot.castShadow = true;
    // knurled coupling ring: a cylinder whose radius ripples with 28 flutes
    const kg = new THREE.CylinderGeometry(0.13, 0.13, 0.13, 144, 1, true);
    {
      const p = kg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i));
        const r = 0.13 * (1 + 0.016 * Math.max(-1, Math.min(1, Math.sin(a * 36) * 1.3)));
        p.setX(i, Math.cos(a) * r); p.setZ(i, Math.sin(a) * r);
      }
      kg.computeVertexNormals();
    }
    const knurl = new THREE.Mesh(kg, anod);
    knurl.position.y = 0.135;
    knurl.castShadow = true;
    const body = new THREE.Group();
    body.add(lathe, boot, knurl);
    body.position.copy(P0);
    body.rotation.z = -(Math.PI / 2 + beta);
    plug.add(body);
    // the cable: from the boot, out and down, then along the floor and away
    const e0 = P0.clone().addScaledVector(axis, 0.43);
    const pts = [
      e0.clone(),
      P0.clone().addScaledVector(axis, 0.62).add(new THREE.Vector3(0, -0.02, 0)),
      new THREE.Vector3(2.0, 0.2, -0.1),
      new THREE.Vector3(2.35, 0.06, -0.42),
      new THREE.Vector3(2.8, 0.04, -0.95),
      new THREE.Vector3(3.6, 0.04, -1.2),
      new THREE.Vector3(5.5, 0.04, -0.9),
    ];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.04, 14, false), rubber);
    cable.castShadow = true;
    plug.add(cable);
  }
  group.add(plug);
  group.userData.plug = plug;
  group.userData.axis = axis;
  group.userData.port = P0;

  return group;
}
