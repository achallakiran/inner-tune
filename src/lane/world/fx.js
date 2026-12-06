// Voxel effects, set off by physics contact events: splash, mud, dust, gravel, debris.
// All particles live in one instanced mesh (one draw call). Each is a little cube with gravity, spin and a lifetime.
import * as THREE from 'three';

const WAT = ['#ffffff', '#e3f4ff', '#bfe3ff', '#8fcdf5', '#5aaee6', '#3d94d6'];
const MUD = ['#4d3a2a', '#6b5239', '#3a2a1d', '#7a5b34'];
const DUS = ['#e9d3a0', '#d9bd86', '#f1e0b8', '#c9a96d'];
const GRV = ['#6b7088', '#585d72', '#8c92ad', '#a0a5bd'];
const DEB = ['#ff7a2b', '#f4efe0', '#2a8fa0', '#ffd28a', '#444a66'];
// n = count, size, up = launch speed range, out = sideways speed, g = gravity (negative: rises), life = seconds
const SPEC = {
  splash: { n: 80, cols: WAT, size: [.12, .5], up: [3, 7.5], out: 3.4, g: 16, life: [.7, 1.1], bounce: 0 },
  mud:    { n: 60, cols: MUD, size: [.14, .42], up: [2, 5.5], out: 3, g: 14, life: [.8, 1.2], bounce: .15 },
  dust:   { n: 36, cols: DUS, size: [.35, 1.0], up: [.8, 2.4], out: 2.6, g: -.4, life: [.9, 1.5], bounce: 0, grow: true },
  gravel: { n: 44, cols: GRV, size: [.08, .22], up: [2.5, 5], out: 3.5, g: 16, life: [.6, 1], bounce: .35 },
  debris: { n: 60, cols: DEB, size: [.14, .45], up: [2.5, 7], out: 4.2, g: 16, life: [.9, 1.4], bounce: .3 },
};

export function createFx(scene, max = 700) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }), max);
  mesh.frustumCulled = false; scene.add(mesh);
  const P = Array.from({ length: max }, () => ({ alive: false, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), age: 0, life: 1, size: 0, g: 0, bounce: 0, grow: false }));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), col = new THREE.Color(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < max; i++) mesh.setMatrixAt(i, zero);
  mesh.instanceMatrix.needsUpdate = true;
  let next = 0, seed = 12345;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rnd();

  return {
    mesh,
    /** A contact event from the physics body: { fx, strength, x, y, z, vx, vz }. */
    emit(ev) {
      const sp = SPEC[ev.fx]; if (!sp) return;
      const n = Math.round(sp.n * (.55 + .6 * Math.min(1.6, ev.strength)));
      for (let i = 0; i < n; i++) {
        const p = P[next]; const idx = next; next = (next + 1) % max;
        const side = rnd() < .5 ? -1 : 1, a = rnd();
        p.alive = true; p.age = 0; p.life = rr(...sp.life); p.size = rr(...sp.size); p.g = sp.g; p.bounce = sp.bounce; p.grow = !!sp.grow;
        p.p.set(ev.x + side * rr(.5, 1.2), .25, ev.z + rr(-1.4, 1.2));
        p.v.set(side * sp.out * (.25 + a * .85) + (ev.vx ?? 0) * .3, rr(...sp.up) * (.7 + .3 * ev.strength), rr(-1.6, 1.6) + (ev.vz ?? 0) * .35);
        p.r.set(rnd() * 6, rnd() * 6, rnd() * 6); p.w.set(rr(-6, 6), rr(-6, 6), rr(-6, 6));
        mesh.setColorAt(idx, col.set(sp.cols[Math.floor(rnd() * sp.cols.length)]));
      }
      mesh.instanceColor.needsUpdate = true;
    },
    update(dt) {
      let any = false;
      for (let i = 0; i < max; i++) {
        const p = P[i]; if (!p.alive) continue;
        any = true; p.age += dt;
        if (p.age >= p.life) { p.alive = false; mesh.setMatrixAt(i, zero); continue; }
        p.v.y -= p.g * dt; p.p.addScaledVector(p.v, dt);
        if (p.p.y < .06 && p.g > 0) { p.p.y = .06; p.v.y = -p.v.y * p.bounce; p.v.x *= .6; p.v.z *= .6; p.w.multiplyScalar(.5); }
        p.r.x += p.w.x * dt; p.r.y += p.w.y * dt; p.r.z += p.w.z * dt;
        const k = 1 - p.age / p.life, s = p.grow ? p.size * (1 + p.age * 1.6) * k : p.size * Math.sqrt(k);
        q.setFromEuler(p.r); sc.set(s, s, s); m.compose(p.p, q, sc); mesh.setMatrixAt(i, m);
      }
      if (any) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
