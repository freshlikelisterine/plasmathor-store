import * as THREE from 'three';

// A procedural photo studio, baked to an environment map.
// Big soft boxes give the glossy resin and the copper long, believable highlights.
export function makeStudioEnvironment(renderer) {
  const scene = new THREE.Scene();

  const room = new THREE.Mesh(
    new THREE.BoxGeometry(40, 26, 40),
    new THREE.MeshBasicMaterial({ color: 0x24212a, side: THREE.BackSide, toneMapped: false })
  );
  room.position.y = 8;
  scene.add(room);

  // bright floor bounce
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xd9d2c4).multiplyScalar(0.55), toneMapped: false })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4.9;
  scene.add(floor);

  function panel(w, h, x, y, z, intensity, color = 0xffffff) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 2, 0);
    scene.add(m);
    return m;
  }

  panel(12, 7, 0, 14, 2, 4.2);          // overhead soft box
  panel(6, 13, -13, 5, 9, 5.5, 0xfff1e0); // key, warm, front left
  panel(3, 13, 14, 4, 5, 5, 0xe8f0ff);  // strip, cool, right
  panel(10, 6, 0, 5, -16, 3.5);         // back light
  panel(16, 1.8, 0, 1.5, 17, 2.2);      // low front strip
  panel(4, 4, 11, 12, -8, 6, 0xffe8f5); // rim accent

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.035);
  pmrem.dispose();
  scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return rt.texture;
}
