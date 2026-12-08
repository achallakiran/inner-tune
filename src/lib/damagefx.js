// Visible vehicle damage, shared by every stage: smoke (and later flames) rising from the player's vehicle.
// level 0 = clean, 1 = light smoke, 2 = heavy dark smoke and embers, 3 = broken down: thick black smoke and fire.
import * as THREE from 'three';

export function createDamageFx(scene, getPos) {
  const N = 56, mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ fog: true }), N);
  mesh.frustumCulled = false; mesh.count = N; scene.add(mesh);
  const P = Array.from({ length: N }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, fire: false }));
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  const GREY = ['#8a8a92', '#6a6a72', '#4a4a50'], DARK = ['#3a3a40', '#26262b', '#17171a'], FIRE = ['#ffd34d', '#ff8a2a', '#ff5a1a'];
  let level = 0, acc = 0, next = 0;
  const rate = () => [0, 7, 17, 34][level], fireRate = () => [0, 0, 3, 14][level];

  function spawn(fire) {
    const p = P[next]; next = (next + 1) % N; const o = getPos(); if (!o) return;
    p.life = p.max = fire ? .45 + Math.random() * .3 : .9 + Math.random() * .8; p.fire = fire;
    p.x = o.x + (Math.random() - .5) * .8; p.y = o.y + Math.random() * .3; p.z = o.z + (Math.random() - .5) * .8;
    p.vx = (Math.random() - .5) * .9; p.vy = fire ? 1.6 + Math.random() * 1.4 : 1.1 + Math.random() * 1.3; p.vz = (fire ? .5 : 1.4) + Math.random() * 1.4;
    p.s = fire ? .22 + Math.random() * .24 : .26 + Math.random() * .3 + level * .1;
    col.set(fire ? FIRE[Math.floor(Math.random() * 3)] : (level >= 2 ? DARK : GREY)[Math.floor(Math.random() * 3)]); mesh.setColorAt(next === 0 ? N - 1 : next - 1, col);
  }

  return {
    set(l) { level = Math.max(0, Math.min(3, l)); if (!level) for (const p of P) p.life = 0; },
    get level() { return level; },
    update(dt) {
      dt = Math.min(.05, dt);
      if (level) { acc += dt; const r = rate(), f = fireRate(); let a = r * dt, b = f * dt; a += Math.random() < a % 1 ? 1 : 0; b += Math.random() < b % 1 ? 1 : 0; for (let i = 0; i < Math.floor(a); i++) spawn(false); for (let i = 0; i < Math.floor(b); i++) spawn(true); }
      for (let i = 0; i < N; i++) {
        const p = P[i];
        if (p.life > 0) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy += (p.fire ? -1.5 : .5) * dt; }
        const u = p.life > 0 ? p.life / p.max : 0, k = p.fire ? u : Math.sin(Math.min(1, (1 - u) * 3) * 1.57) * (u < .4 ? u / .4 : 1) * (1 + (1 - u) * .6);
        dummy.position.set(p.x, p.y, p.z); dummy.scale.setScalar(p.life > 0 ? Math.max(.001, p.s * k) : 0.0001); dummy.rotation.set(0, i, 0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    dispose() { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); },
  };
}
