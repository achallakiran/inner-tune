// The voxel ballerina: an articulated rig of voxel meshes (hidden faces removed) plus a library of ballet moves as keyframe poses.
// Units: 1 voxel = 1 cell; the whole rig is scaled by V, so she stands about 3.3 world units tall, facing +z.
import * as THREE from 'three';

export const V = 0.1;
const FACES = [
  [1, 0, 0, [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [-1, 0, 0, [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
  [0, 1, 0, [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [0, -1, 0, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [0, 0, 1, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [0, 0, -1, [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
];

export class Vox {
  constructor() { this.m = new Map(); }
  set(x, y, z, c) { this.m.set(`${x},${y},${z}`, [x, y, z, c]); return this; }
  box(x0, y0, z0, x1, y1, z1, c) { for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) this.set(x, y, z, c); return this; }
  geometry() {
    const pos = [], nor = [], col = [], idx = [], c = new THREE.Color();
    for (const [x, y, z, hex] of this.m.values()) {
      const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453, j = 1 + ((h - Math.floor(h)) - .5) * .09;
      c.set(hex); c.multiplyScalar(j);
      for (const [dx, dy, dz, q] of FACES) {
        if (this.m.has(`${x + dx},${y + dy},${z + dz}`)) continue;
        const b = pos.length / 3;
        for (const [a, bb, cc] of q) { pos.push(x + a, y + bb, z + cc); nor.push(dx, dy, dz); col.push(c.r, c.g, c.b); }
        idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    return g;
  }
}
export const voxMat = new THREE.MeshLambertMaterial({ vertexColors: true }); const mat = voxMat;
const mesh = vox => new THREE.Mesh(vox.geometry(), mat);
const joint = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

export const PALETTES = {
  prima: { skin: '#f9d9c0', hair: '#b5532a', hair2: '#d27a45', bodice: '#f06fa6', bodice2: '#ff9fc6', tutuA: '#ffc2dc', tutuB: '#fff2f8', shoe: '#ffb3d1' },
  lilac: { skin: '#f4cfb4', hair: '#4a3022', hair2: '#6b4630', bodice: '#9b82ee', bodice2: '#c8b6ff', tutuA: '#c8b6ff', tutuB: '#efe9ff', shoe: '#e4d9ff' },
  mint: { skin: '#e9bf9f', hair: '#e0b24a', hair2: '#f1cb6e', bodice: '#3fc4a2', bodice2: '#8fe6cf', tutuA: '#9fe9d3', tutuB: '#f0fffa', shoe: '#c9f5e8' },
};

export function buildDancer(pal = PALETTES.prima) {
  const root = new THREE.Group(), pivot = joint(root); pivot.scale.setScalar(V);
  const body = joint(pivot, 0, 15, 0), torso = joint(body), head = joint(torso, 0, 7, 0);

  // pelvis: leotard and tutu
  const hips = new Vox().box(-3, -2, -2, 3, 0, 2, pal.tutuB);
  for (let x = -10; x < 10; x++) for (let z = -10; z < 10; z++) {
    const d = Math.hypot(x + .5, z + .5), sector = Math.floor((Math.atan2(z + .5, x + .5) + Math.PI) / (Math.PI / 6)) % 2;
    if (d >= 3 && d < 3.8) hips.set(x, 0, z, pal.bodice);
    if (d >= 3.4 && d < 7.6) hips.set(x, -1 - (d > 6 ? 1 : 0), z, pal.tutuA);
    if (d >= 4 && d < 9.4) hips.set(x, -2 - (d > 6.5 ? 1 : 0) - (d > 8.4 ? 1 : 0), z, sector ? pal.tutuB : pal.tutuA);
    if (d >= 6.2 && d < 9.8) hips.set(x, -3 - (d > 7.8 ? 1 : 0) - (d > 9 ? 1 : 0), z, sector ? pal.tutuA : pal.tutuB);
  }
  body.add(mesh(hips));

  // torso: bodice, neck, straps
  const tv = new Vox().box(-3, 0, -2, 3, 6, 2, pal.bodice).box(-3, 0, -2, 3, 1, 2, pal.bodice2).box(-1, 6, -1, 1, 7, 1, pal.skin)
    .box(-3, 6, -1, -1, 7, 1, pal.bodice).box(1, 6, -1, 3, 7, 1, pal.bodice);
  for (const y of [2, 4]) tv.box(-1, y, 2, 1, y + 1, 3, '#fff3f9');
  tv.set(-2, 3, 2, pal.bodice2).set(1, 3, 2, pal.bodice2);
  torso.add(mesh(tv));

  // head: skin, hair, bun, headband
  const hv = new Vox().box(-5, 0, -4, 5, 9, 4, pal.skin)
    .box(-5, 9, -4, 5, 11, 4, pal.hair).box(-5, 1, -5, 5, 9, -4, pal.hair).box(-6, 3, -4, -5, 9, 4, pal.hair).box(5, 3, -4, 6, 9, 4, pal.hair)
    .box(-5, 8, 4, 5, 9, 5, pal.hair).box(-5, 6, 4, -3, 8, 5, pal.hair).box(3, 6, 4, 5, 8, 5, pal.hair).box(-6, 9, -4, 6, 10, 4, pal.hair)
    .box(-3, 11, -5, 3, 12, 1, pal.bodice2).box(-2, 12, -4, 2, 15, 0, pal.hair).box(-1, 14, -3, 1, 15, -1, pal.hair2);
  for (let i = 0; i < 6; i++) hv.set(-4 + i * 2, 10, -3 + (i % 3), pal.hair2);
  head.add(mesh(hv));
  const faceBase = new Vox().box(-5, 2, 4, -3, 3, 5, '#ff9fb5').box(3, 2, 4, 5, 3, 5, '#ff9fb5');
  const happy = new Vox().box(-4, 3, 4, -2, 6, 5, '#1c8f8f').box(2, 3, 4, 4, 6, 5, '#1c8f8f').box(-4, 6, 4, -2, 7, 5, '#3a2a22').box(2, 6, 4, 4, 7, 5, '#3a2a22')
    .set(-4, 5, 4, '#ffffff').set(2, 5, 4, '#ffffff').box(-1, 1, 4, 1, 2, 5, '#d94a5a').set(-2, 2, 4, '#d94a5a').set(1, 2, 4, '#d94a5a');
  const angry = new Vox().box(-4, 3, 4, -2, 5, 5, '#1c8f8f').box(2, 3, 4, 4, 5, 5, '#1c8f8f').set(-4, 7, 4, '#7a1f1f').set(-3, 6, 4, '#7a1f1f').set(-2, 5, 4, '#7a1f1f')
    .set(3, 7, 4, '#7a1f1f').set(2, 6, 4, '#7a1f1f').set(1, 5, 4, '#7a1f1f').box(-1, 2, 4, 1, 3, 5, '#a02828').set(-2, 1, 4, '#a02828').set(1, 1, 4, '#a02828')
    .box(-5, 2, 4, -3, 3, 5, '#ff5a4d').box(3, 2, 4, 5, 3, 5, '#ff5a4d');
  head.add(mesh(faceBase)); const faceHappy = mesh(happy), faceAngry = mesh(angry); faceAngry.visible = false; head.add(faceHappy, faceAngry);

  // arms: shoulder -> elbow
  const arm = side => {
    const sh = joint(torso, side * 4, 5, 0), el = joint(sh, 0, -4, 0);
    sh.add(mesh(new Vox().box(-1, -4, -1, 1, 1, 1, pal.skin).box(-1, 0, -1, 1, 1, 1, pal.bodice)));
    el.add(mesh(new Vox().box(-1, -5, -1, 1, 0, 1, pal.skin).box(-1, -2, -1, 1, 0, 1, pal.skin)));
    return { sh, el, side };
  };
  const armL = arm(-1), armR = arm(1);

  // legs: hip -> knee -> ankle, shoe with ribbon
  const leg = side => {
    const hip = joint(body, side, -2, 0), knee = joint(hip, 0, -6, 0), foot = joint(knee, 0, -6, 0);
    hip.add(mesh(new Vox().box(-1, -6, -1, 1, 0, 1, pal.skin)));
    knee.add(mesh(new Vox().box(-1, -6, -1, 1, 0, 1, pal.skin).box(-1, -3, -1, 1, -1, 1, pal.skin)));
    knee.add(mesh(new Vox().box(-1, -5, -1, 1, -4, 1, pal.bodice2)));
    foot.add(mesh(new Vox().box(-1, -1, -1, 1, 1, 3, pal.shoe).box(-1, -1, 3, 1, 1, 4, pal.tutuB).box(-1, 1, -1, 1, 2, 1, pal.bodice2)));
    return { hip, knee, foot, side };
  };
  const legL = leg(-1), legR = leg(1);
  return { root, pivot, body, torso, head, armL, armR, legL, legR, faceHappy, faceAngry };
}

// ---- poses ----------------------------------------------------------------------------------
// Angles in radians, offsets in voxels. Arm/leg "z" is outward-positive for both sides; "x" is forward-negative for arms and legs (back-positive).
export const REST = { ox: 0, oy: 0, oz: 0, ry: 0, pl: 0, pf: 0, py: 0, tx: 0, tz: 0, ty: 0, hx: 0, hz: 0, hy: 0,
  Lsx: 0, Lsz: .12, Lex: -.12, Lez: 0, Rsx: 0, Rsz: .12, Rex: -.12, Rez: 0, Lhx: 0, Lhz: 0, Lkx: 0, Lfx: 0, Rhx: 0, Rhz: 0, Rkx: 0, Rfx: 0 };

export function applyPose(d, p) {
  d.root.position.set(p.ox * V, p.oy * V, p.oz * V); d.root.rotation.y = p.ry;
  d.body.rotation.set(p.pf, p.py, p.pl); d.torso.rotation.set(p.tx, p.ty, p.tz); d.head.rotation.set(p.hx, p.hy, p.hz);
  for (const [a, k] of [[d.armL, 'L'], [d.armR, 'R']]) { a.sh.rotation.set(p[k + 'sx'], 0, a.side * p[k + 'sz']); a.el.rotation.set(p[k + 'ex'], 0, a.side * p[k + 'ez']); }
  for (const [l, k] of [[d.legL, 'L'], [d.legR, 'R']]) { l.hip.rotation.set(p[k + 'hx'], 0, l.side * p[k + 'hz']); l.knee.rotation.set(p[k + 'kx'], 0, 0); l.foot.rotation.set(p[k + 'fx'], 0, 0); }
}

const R = (o = {}) => ({ ...REST, ...o });
const PO = 2.9, PT = 1.38;   // raise (voxels) and foot angle for standing on pointe
const OVAL = { Rsz: 2.55, Lsz: 2.55, Rex: -.1, Lex: -.1, Rez: -.75, Lez: -.75 };   // arms in fifth, rounded overhead
const LOW = { Rsx: -.55, Lsx: -.55, Rsz: .3, Lsz: .3, Rex: -.7, Lex: -.7 };          // arms rounded low in front
const SIDE = { Rsz: 1.45, Lsz: 1.45, Rex: -.12, Lex: -.12 };
const PLIE = { Lhx: -.62, Rhx: -.62, Lkx: 1.2, Rkx: 1.2, Lhz: .3, Rhz: .3, oy: -3.4 };
const UP = { Lfx: PT, Rfx: PT, oy: PO };

export const MOVES = [
  { id: 'portdebras', name: 'Port de bras', dur: 2.6, keys: [
    { t: 0, ...R() }, { t: .6, ...R(LOW), hx: .1 }, { t: 1.3, ...R({ ...OVAL, hx: -.2, hz: .15, tz: -.1 }) }, { t: 2.0, ...R({ ...SIDE, tz: .08, hz: -.1, hx: -.1 }) }, { t: 2.6, ...R() }] },
  { id: 'arabesque', name: 'Arabesque', dur: 2.4, keys: [
    { t: 0, ...R() }, { t: .5, ...R({ Rfx: PT, Lfx: PT, oy: PO, ...LOW }) },
    { t: 1.0, ...R({ Rfx: PT, oy: PO, Lhx: 1.5, Lfx: 1.35, tx: .55, hx: -.5, Rsx: -1.5, Rsz: .15, Rex: -.05, Lsz: 1.55, Lsx: .35, Lex: -.05, pf: .1, tz: .05 }) },
    { t: 1.7, ...R({ Rfx: PT, oy: PO, Lhx: 1.62, Lfx: 1.35, tx: .6, hx: -.55, Rsx: -1.6, Rsz: .1, Rex: -.05, Lsz: 1.65, Lsx: .45, Lex: -.05, pf: .1 }) },
    { t: 2.4, ...R() }] },
  { id: 'pirouette', name: 'Pirouette', dur: 2.4, keys: [
    { t: 0, ...R() }, { t: .4, ...R({ ...PLIE, ...LOW, oy: -3.4 }) },
    { t: .8, ...R({ Rfx: PT, oy: PO, Lhx: -.95, Lhz: 1.05, Lkx: 2.2, Lfx: 1.0, ...OVAL, ry: .5 }) },
    { t: 1.5, ...R({ Rfx: PT, oy: PO, Lhx: -.95, Lhz: 1.05, Lkx: 2.2, Lfx: 1.0, ...OVAL, ry: Math.PI * 2 + .2, hx: -.1 }) },
    { t: 1.9, ...R({ ...PLIE, ...LOW, ry: Math.PI * 2, oy: -2.4 }) }, { t: 2.4, ...R({ ry: Math.PI * 2 }) }] },
  { id: 'plie', name: 'Plié and relevé', dur: 2.4, keys: [
    { t: 0, ...R() }, { t: .7, ...R({ ...PLIE, ...LOW, tx: .08 }) }, { t: 1.3, ...R({ ...UP, ...OVAL, hx: -.15, Lhz: .12, Rhz: .12 }) }, { t: 1.9, ...R({ ...UP, ...OVAL, hx: -.2 }) }, { t: 2.4, ...R() }] },
  { id: 'jete', name: 'Grand jeté', dur: 2.2, keys: [
    { t: 0, ...R() }, { t: .45, ...R({ ...PLIE, ...LOW, tx: .2, oz: -6, oy: -3.6 }) },
    { t: .85, ...R({ oy: 11, oz: 0, Lhx: -1.62, Rhx: 1.55, Lfx: 1.25, Rfx: 1.3, Rsz: 1.95, Lsz: 1.95, Rex: -.1, Lex: -.1, hx: -.25, tx: .05 }) },
    { t: 1.25, ...R({ oy: 3, oz: 6, Lhx: -.5, Rhx: .5, Lfx: 1, Rfx: 1, ...LOW, Lkx: .5, Rkx: .4 }) },
    { t: 1.5, ...R({ ...PLIE, ...LOW, oz: 6, oy: -3 }) }, { t: 2.2, ...R({ oz: 0 }) }] },
  { id: 'attitude', name: 'Attitude', dur: 2.4, keys: [
    { t: 0, ...R() }, { t: .5, ...R({ Rfx: PT, Lfx: PT, oy: PO, ...OVAL }) },
    { t: 1.0, ...R({ Rfx: PT, oy: PO, Lhx: 1.15, Lkx: 1.75, Lfx: 1.25, Lhz: .3, Rsz: 2.55, Rez: -.8, Rex: -.1, Lsz: 1.5, Lex: -.1, tz: .16, hz: -.16, hx: -.15, tx: .12 }) },
    { t: 1.7, ...R({ Rfx: PT, oy: PO, Lhx: 1.2, Lkx: 1.8, Lfx: 1.25, Lhz: .3, Rsz: 2.6, Rez: -.8, Rex: -.1, Lsz: 1.55, Lex: -.1, tz: .2, hz: -.2, hx: -.15, tx: .14 }) }, { t: 2.4, ...R() }] },
  { id: 'developpe', name: 'Développé', dur: 2.6, keys: [
    { t: 0, ...R() }, { t: .5, ...R({ Rfx: PT, Lfx: PT, oy: PO, ...LOW }) },
    { t: 1.0, ...R({ Rfx: PT, oy: PO, Lhz: .9, Lhx: -.25, Lkx: 1.7, Lfx: 1.1, ...SIDE, tz: -.05 }) },
    { t: 1.5, ...R({ Rfx: PT, oy: PO, Lhz: 1.62, Lhx: -.12, Lkx: .05, Lfx: 1.3, Rsz: 1.55, Lsz: 1.55, tz: -.16, hz: .12, hx: -.1 }) },
    { t: 2.0, ...R({ Rfx: PT, oy: PO, Lhz: 1.66, Lhx: -.12, Lkx: .05, Lfx: 1.3, Rsz: 1.6, Lsz: 1.6, tz: -.18, hz: .14, hx: -.12 }) }, { t: 2.6, ...R() }] },
  { id: 'reverence', name: 'Révérence', dur: 2.8, keys: [
    { t: 0, ...R() }, { t: .5, ...R({ Rhx: .55, Rfx: 1.2, Lhx: -.4, Lkx: .9, oy: -1.8, Rsz: 1.0, Lsz: 1.0, Rsx: -.3, Lsx: -.3, tx: .12 }) },
    { t: 1.2, ...R({ Rhx: .85, Rfx: 1.2, Lhx: -.7, Lkx: 1.4, oy: -4, tx: .72, hx: .35, Rsz: .7, Lsz: .7, Rsx: -.75, Lsx: -.75, Rex: -.6, Lex: -.6 }) },
    { t: 1.9, ...R({ Rhx: .85, Rfx: 1.2, Lhx: -.7, Lkx: 1.4, oy: -4, tx: .78, hx: .4, Rsz: .75, Lsz: .75, Rsx: -.8, Lsx: -.8, Rex: -.6, Lex: -.6 }) },
    { t: 2.8, ...R() }] },
];

const smooth = t => t * t * (3 - 2 * t);
export function poseAt(move, time) {
  const k = move.keys, t = Math.min(Math.max(time, 0), move.dur);
  let i = 0; while (i < k.length - 2 && t > k[i + 1].t) i++;
  const a = k[i], b = k[i + 1], u = b.t === a.t ? 1 : smooth(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)))), out = {};
  for (const key in REST) out[key] = a[key] + (b[key] - a[key]) * u;
  return out;
}

export const STUMBLE_DUR = 0.9;   // seconds: a stumble is quick, so it never outlasts the next key

/** The same step danced after a wrong key: it starts like the move, loses its balance, wobbles, drops off pointe and ends cross. */
export function stumbledPose(move, time) {
  const u = Math.min(1, time / STUMBLE_DUR), p = poseAt(move, u * move.dur * .42), tip = smooth(Math.min(1, Math.max(0, (u - .12) / .3)));
  const wob = Math.sin(u * 17) * Math.exp(-Math.max(0, u - .35) * 3) * tip, rec = smooth(Math.min(1, Math.max(0, (u - .72) / .28)));
  const k = tip * (1 - rec);
  p.pl += (.34 * wob + .22 * k); p.tz += -.3 * wob; p.tx += .25 * k; p.hz += .22 * wob;
  p.Rsz = p.Rsz * (1 - k) + (1.6 + wob * .9) * k; p.Lsz = p.Lsz * (1 - k) + (1.3 - wob * .9) * k; p.Rsx = p.Rsx * (1 - k) + wob * .7 * k; p.Lsx = p.Lsx * (1 - k) + -wob * .7 * k;
  p.Rfx *= 1 - k; p.Lfx *= 1 - k * .8; p.oy = p.oy * (1 - k) + (-1.2 + Math.abs(wob) * 1.5) * k;
  p.Lhx = p.Lhx * (1 - k * .6) + .6 * k * Math.max(0, wob); p.Lkx += .9 * k * Math.max(0, -wob);
  p.ox += wob * 3;
  return p;
}

/** Bake a posed dancer into one mesh (one draw call) for NPCs and set dressing. */
export function bakeDancer(pal, pose = {}) {
  const d = buildDancer(pal); applyPose(d, { ...REST, ...pose }); d.root.updateMatrixWorld(true);
  const pos = [], nor = [], col = [], idx = [];
  d.root.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld), b = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); col.push(...g.attributes.color.array);
    for (const i of g.index.array) idx.push(i + b);
    g.dispose();
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

/** A voxel prop baked to one geometry, scaled to world units. kind: 'pedestal' (vase with plant) or 'pillar'. */
export function bakeProp(kind) {
  const v = new Vox();
  if (kind === 'pillar') { v.box(-4, 0, -4, 4, 2, 4, '#e2d3b8').box(-3, 2, -3, 3, 22, 3, '#cbb89a').box(-4, 22, -4, 4, 24, 4, '#e2d3b8'); for (let y = 4; y < 22; y += 4) v.box(-3, y, 3, 3, y + 1, 4, '#b8a584'); }
  else { v.box(-4, 0, -4, 4, 2, 4, '#e2d3b8').box(-3, 2, -3, 3, 12, 3, '#cbb89a').box(-4, 12, -4, 4, 14, 4, '#e2d3b8').box(-3, 14, -3, 3, 19, 3, '#c8683a').box(-4, 19, -4, 4, 20, 4, '#d9794a')
    .box(-1, 20, -1, 1, 26, 1, '#3e8f4e').box(-4, 22, -1, 4, 25, 1, '#4fae60').box(-1, 22, -4, 1, 25, 4, '#4fae60').box(-2, 26, -2, 2, 28, 2, '#6cc47a').set(3, 25, 0, '#ff7ab8').set(-4, 24, 0, '#ff7ab8').set(0, 28, 0, '#ffd34d'); }
  const g = v.geometry(); g.scale(V, V, V); return g;
}

export function lerpPose(a, b, k) { const o = {}; for (const key in REST) o[key] = a[key] + (b[key] - a[key]) * k; return o; }
