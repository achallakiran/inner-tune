// The clown for the clown stage: a big voxel-style juggler on a unicycle, facing the camera (+z). Built from a few merged, vertex-coloured meshes so the whole clown is about ten draw calls.
// Units: 1 = about a quarter of his height (he is ~4 tall). The world scales the whole rig.
import * as THREE from 'three';

function bake(parts) {
  const pos = [], nor = [], col = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), one = new THREE.Vector3(1, 1, 1);
  for (const p of parts) {
    const g = (p.geo.index ? p.geo.toNonIndexed() : p.geo.clone());
    m.compose(new THREE.Vector3(...p.pos), q.setFromEuler(e.set(...(p.rot ?? [0, 0, 0]))), p.scale ? new THREE.Vector3(...p.scale) : one); g.applyMatrix4(m);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); c.set(p.color);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const B = (w, h, d, color, x, y, z, rot) => ({ geo: new THREE.BoxGeometry(w, h, d), pos: [x, y, z], rot, color });
const mat = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const part = (parts, anchor) => { const m = new THREE.Mesh(bake(parts), mat()); m.position.set(...anchor); return m; };

export const ARM = { upper: .66, fore: .62, shoulder: [.62, 2.72], idle: [1.12, 3.55] };

export function buildClown() {
  const rig = new THREE.Group(), patch = ['#2f78d8', '#ff8a3d', '#4df08a', '#e83a3a', '#ffd34d', '#8a5cf0'];

  // wheel (turns when he rolls). Its axis is z: we see the wheel face-on, he faces us.
  const wheel = new THREE.Group(); wheel.position.set(0, .62, 0);
  { const p = [{ geo: new THREE.CylinderGeometry(.62, .62, .26, 14), pos: [0, 0, 0], rot: [Math.PI / 2, 0, 0], color: '#22202a' }, { geo: new THREE.CylinderGeometry(.44, .44, .3, 14), pos: [0, 0, 0], rot: [Math.PI / 2, 0, 0], color: '#e83a3a' }];
    for (let i = 0; i < 4; i++) p.push(B(1.08, .07, .32, '#f4efe0', 0, 0, 0, [0, 0, i * Math.PI / 4]));
    p.push(B(.22, .22, .4, '#ffd34d', 0, 0, 0)); wheel.add(part(p, [0, 0, 0])); }
  rig.add(wheel);

  // body, legs, head, hat: one mesh
  const p = [];
  p.push(B(.12, .95, .16, '#e83a3a', 0, 1.15, 0), B(.55, .12, .4, '#2a1a44', 0, 1.62, 0));                         // fork and saddle
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) p.push(B(.3, .34, .34, patch[(i + (s > 0 ? 3 : 0)) % 6], s * .32, 1.46 - i * .3, .02));
    p.push(B(.46, .22, .62, '#d8312c', s * .36, .66, .1));                                                           // shoes
  }
  p.push(B(.95, .85, .55, '#7a3fd0', 0, 2.25, 0), B(.42, .8, .08, '#fffdf4', 0, 2.25, .3));                         // jacket, shirt
  for (const x of [-.12, 0, .12]) p.push(B(.05, .8, .09, '#e83a3a', x, 2.25, .31));
  p.push(B(.3, .3, .1, '#ffd34d', -.32, 2.55, .29), B(.26, .26, .1, '#4df08a', .33, 2.3, .29), B(.24, .24, .1, '#2f78d8', -.34, 2.0, .29));
  p.push(B(.26, .26, .12, '#e83a3a', 0, 2.72, .33), B(.26, .2, .12, '#e83a3a', -.28, 2.72, .32, [0, 0, .3]), B(.26, .2, .12, '#e83a3a', .28, 2.72, .32, [0, 0, -.3]));
  for (const y of [2.5, 2.25, 2.0]) p.push(B(.09, .09, .1, '#ffd34d', 0, y, .35));
  p.push(B(.8, .4, .5, '#ffd34d', 0, 1.78, -.02), B(1.0, .1, .6, '#ffd34d', 0, 2.68, 0));
  p.push({ geo: new THREE.IcosahedronGeometry(.42, 0), pos: [0, 3.12, 0], color: '#f6e6d2' });                        // head
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.push(B(.3, .26, .3, '#ff7a1a', s * .46, 3.22 - i * .17, -.02 - i * .04));   // hair
  p.push(B(.2, .3, .2, '#ff7a1a', 0, 3.1, -.38), B(.72, .5, .12, '#ffffff', 0, 3.08, .3));                          // hair back, face paint
  p.push({ geo: new THREE.SphereGeometry(.12, 8, 6), pos: [0, 3.05, .44], color: '#e83a3a' });                         // nose
  for (const x of [-.24, .24]) p.push(B(.1, .08, .05, '#ff8aa8', x, 3.02, .37));                                       // cheeks
  p.push(B(.95, .1, .95, '#7a3fd0', 0, 3.44, 0), B(.62, .62, .62, '#8a4fe0', 0, 3.8, 0), B(.64, .12, .64, '#ffd34d', 0, 3.6, 0), B(.12, .12, .12, '#ffd34d', .22, 3.84, .3));
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; p.push(B(.16, .06, .1, '#ffffff', Math.cos(a) * .17 + .22, 3.84 + Math.sin(a) * .14, .3, [0, 0, a])); }
  const body = part(p, [0, 0, 0]); rig.add(body);

  // two faces, swapped on a miss
  const happy = part([B(.14, .1, .06, '#14110f', -.15, 3.17, .37), B(.14, .1, .06, '#14110f', .15, 3.17, .37), B(.16, .05, .06, '#2f78d8', -.15, 3.3, .37, [0, 0, .2]), B(.16, .05, .06, '#2f78d8', .15, 3.3, .37, [0, 0, -.2]),
    B(.3, .06, .06, '#e83a3a', 0, 2.93, .37), B(.07, .08, .06, '#e83a3a', -.17, 2.97, .37), B(.07, .08, .06, '#e83a3a', .17, 2.97, .37)], [0, 0, 0]);
  const oops = part([B(.16, .2, .06, '#14110f', -.15, 3.17, .37), B(.16, .2, .06, '#14110f', .15, 3.17, .37), B(.18, .05, .06, '#2f78d8', -.15, 3.38, .37, [0, 0, -.3]), B(.18, .05, .06, '#2f78d8', .15, 3.38, .37, [0, 0, .3]),
    B(.16, .18, .06, '#7a1a1a', 0, 2.93, .37)], [0, 0, 0]);
  oops.visible = false; rig.add(happy, oops);

  // arms: upper arm and forearm pivot at the shoulder / elbow, pointing up +y; a white glove at the end
  const arms = {};
  for (const [side, sx] of [['L', -1], ['R', 1]]) {
    const upper = part([B(.2, ARM.upper, .22, '#7a3fd0', 0, ARM.upper / 2, 0)], [0, 0, 0]), fore = part([B(.17, ARM.fore, .2, '#7a3fd0', 0, ARM.fore / 2, 0)], [0, 0, 0]);
    const glove = part([B(.3, .3, .28, '#ffffff', 0, .1, 0)], [0, 0, 0]);
    rig.add(upper, fore, glove); arms[side] = { upper, fore, glove, sx };
  }
  return { rig, wheel, body, happy, oops, arms };
}

/** Two-bone arm in the xy plane: shoulder (sx, sy) to a hand target, elbow bent outward. Local rig units. */
export function poseArm(a, tx, ty) {
  const [sx0, sy] = ARM.shoulder, sx = sx0 * a.sx, L1 = ARM.upper, L2 = ARM.fore;
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy); const dm = L1 + L2 - .02;
  if (d > dm) { dx *= dm / d; dy *= dm / d; d = dm; }
  const base = Math.atan2(dy, dx), cosA = Math.min(1, Math.max(-1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), ang = Math.acos(cosA);
  const a1 = base + ang * (a.sx > 0 ? -1 : 1);   // elbow bends outward, away from the body
  const e = [sx + Math.cos(a1) * L1, sy + Math.sin(a1) * L1], h = [sx + dx, sy + dy];
  const set = (m, x, y, x2, y2) => { m.position.set(x, y, 0); m.rotation.z = Math.atan2(-(x2 - x), y2 - y); };
  set(a.upper, sx, sy, e[0], e[1]); set(a.fore, e[0], e[1], h[0], h[1]);
  a.glove.position.set(h[0], h[1] - .1, 0.02);
  return h;
}

export function ballMesh(color) { return new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color, flatShading: true })); }
