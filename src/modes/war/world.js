// The tank war track: the tank is one of the vehicles. Rows from the engine are read with FIVE lanes: lanes 0, 2, 4 are the three white keys
// (drive: a move step with one clear lane, obstacles in the others) and lanes 1, 3 are the two black keys (cannon: a fire step, left or right,
// at the enemy tank or helicopter on that flank). A wrong key crashes into an obstacle or lets the enemy hit you with a missile.
// Same world API as the road and stage worlds, so the shared rows mode drives it. One press is one step; nothing scrolls on its own.
import * as THREE from 'three';
import { registerSkin } from '../../engine/skins.js';
import { HARD } from '../../lane/engine.js';
import { Vox } from '../../lib/vox.js';

registerSkin({ id: 'war', label: 'Tank', weather: [] });

const LW = 5, HW = 7.5, ROW = 9, SEG = 120;
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), damp = (k, dt) => 1 - Math.exp(-k * dt), C = s => new THREE.Color(s);

export function createWarWorld(canvas, { seed = 7 } = {}) {
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#dfb67e', 60, 235);
const cam = new THREE.PerspectiveCamera(52, 1, .5, 700);
scene.add(new THREE.HemisphereLight('#fff0d0', '#a8825a', 1.6)); const sun = new THREE.DirectionalLight('#fff0cc', 1.9); sun.position.set(-25, 35, 12); scene.add(sun);
const flashL = new THREE.PointLight('#ffa050', 0, 110, 1.4); scene.add(flashL);
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = rng(seed * 17 + 11), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), damp = (k, dt) => 1 - Math.exp(-k * dt), C = s => new THREE.Color(s);
const LW = 5, HW = 7.5, ROW = 9, SEG = 120;

// sky: hazy desert dusk, low sun, far mountains and plumes of smoke
{ const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#5f86b8'); gr.addColorStop(.5, '#a9c0cc'); gr.addColorStop(.72, '#f0cf96'); gr.addColorStop(.88, '#f6d9a0'); gr.addColorStop(1, '#d9a868'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.add(new THREE.Mesh(new THREE.SphereGeometry(420, 16, 12), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false }))); }
{ const sunD = new THREE.Mesh(new THREE.CircleGeometry(26, 28), new THREE.MeshBasicMaterial({ color: '#fff6d8', fog: false })); sunD.position.set(-90, 62, -340); sunD.lookAt(0, 20, 0); scene.add(sunD);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(60, 28), new THREE.MeshBasicMaterial({ color: '#ffe3a8', transparent: true, opacity: .35, fog: false, depthWrite: false })); halo.position.copy(sunD.position).multiplyScalar(1.01); halo.lookAt(0, 20, 0); scene.add(halo);
  for (let i = 0; i < 9; i++) { const h = 40 + R() * 55, m = new THREE.Mesh(new THREE.ConeGeometry(50 + R() * 40, h, 5), new THREE.MeshLambertMaterial({ color: ['#b08a62', '#a07a56', '#c29a6e'][i % 3], flatShading: true })); m.position.set(-300 + i * 75 + R() * 30, h / 2 - 2, -290 - R() * 40); scene.add(m); }
  for (const [x, z] of [[-70, -220], [95, -250], [10, -280]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(7, 20, 150, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#5a4a40', transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(x, 75, z); scene.add(m); } }
const beams = [];

// ground and the war track (the track texture scrolls one row per key press)
const gtex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#caa46a'; g.fillRect(0, 0, 256, 256);
  const r = rng(5); for (let i = 0; i < 70; i++) { g.fillStyle = ['#b88f55', '#d8b57c', '#c09a60'][Math.floor(r() * 3)]; g.fillRect(r() * 256, r() * 256, 6 + r() * 26, 6 + r() * 26); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshLambertMaterial({ map: gtex })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.03, -120); scene.add(ground);
const PW = 3 * LW + 2, ttex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), u = 128 / PW; g.fillStyle = '#b8935c'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#6c635e'; g.fillRect(u, 0, 3 * LW * u, 128);
  const r = rng(9); for (let i = 0; i < 40; i++) { g.fillStyle = r() < .5 ? '#5c544f' : '#7a716b'; g.fillRect(u + r() * 3 * LW * u, r() * 128, 3 + r() * 10, 2 + r() * 6); }
  g.fillStyle = '#e8c34a'; g.fillRect(u - 2, 0, 3, 128); g.fillRect(u + 3 * LW * u - 1, 0, 3, 128); g.fillStyle = '#f2ead0'; for (const k of [1, 2]) for (let y = 4; y < 128; y += 64) g.fillRect(u + k * LW * u - 1.5, y, 3, 40);
  g.strokeStyle = '#3a302c'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(u + 20, 90); g.lineTo(u + 36, 100); g.lineTo(u + 33, 116); g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 400 / (2 * ROW)); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const track = new THREE.Mesh(new THREE.PlaneGeometry(PW, 400), new THREE.MeshLambertMaterial({ map: ttex })); track.rotation.x = -Math.PI / 2; track.position.set(0, 0, -140); scene.add(track);

// the deserted flanks: Iranian desert town in mud brick, domes, minarets and wind towers, shelled and burning. One voxel tile, three copies that wrap as the tank drives.
const CELL = .8, cityV = new Vox(), fires = [], smokes = [];
const SAND = ['#d9b98a', '#c9a373', '#e2c79b', '#bf9565'], SOOT = '#4a3a30', DARKW = '#3a2c22', TURQ = ['#2f9e9a', '#46b8b0'];
const hsh = (x, y, z) => { const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return h - Math.floor(h); };
function hole(x0, z0, w, d, H) { const f = R() < .5, hx = f ? x0 + Math.floor(R() * w) : (R() < .5 ? x0 : x0 + w - 1), hz = f ? (R() < .5 ? z0 : z0 + d - 1) : z0 + Math.floor(R() * d), hy = 2 + Math.floor(R() * Math.max(1, H - 5)); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) { cityV.m.delete(`${hx + a},${hy + b},${hz + c}`); } }
function house(x, z, side) {
  const w = 5 + Math.floor(R() * 5), d = 5 + Math.floor(R() * 5), H = 6 + Math.floor(R() * 7), x0 = Math.round(x / CELL), z0 = Math.round(z / CELL), c = SAND[Math.floor(R() * 4)], ruin = R() < .75;
  for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) { const h = ruin ? Math.max(3, H - Math.floor(R() * R() * H * .8)) : H; for (let y = 0; y < h; y++) { const edge = i === 0 || k === 0 || i === w - 1 || k === d - 1; let col = c;
    if (edge && (y === H - 4 || y === H - 3) && (i + k) % 3 === 0 && y < h - 1) col = DARKW;                      // arched windows, dark
    else if (edge && y >= h - 2 && R() < .5 && ruin) col = SOOT;                                                   // soot on broken tops
    else if (hsh(x0 + i, y, z0 + k) < .08) col = SOOT;
    cityV.set(x0 + i, y, z0 + k, col); }
    if (!ruin) cityV.set(x0 + i, H, z0 + k, c); }
  if (!ruin) for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) if (i === 0 || k === 0 || i === w - 1 || k === d - 1) cityV.set(x0 + i, H + 1, z0 + k, c);   // flat roof with a parapet
  for (let n = 0; n < 2; n++) hole(x0, z0, w, d, H);
  const topY = H * CELL; if (R() < .4) fires.push([x0 * CELL + w * CELL / 2, topY, z0 * CELL + d * CELL / 2]); else if (R() < .7) smokes.push([x0 * CELL + w * CELL / 2, topY, z0 * CELL + d * CELL / 2]);
}
function mosque(x, z) {
  const x0 = Math.round(x / CELL), z0 = Math.round(z / CELL), c = SAND[2], r = 4;
  for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) for (let y = 0; y < 7; y++) if (Math.abs(i) === r || Math.abs(k) === r || y < 1) { const door = k === r && Math.abs(i) < 2 && y < 4; if (!door) cityV.set(x0 + i, y, z0 + k, (y === 3 || y === 4) && (i + k) % 3 === 0 ? DARKW : c); }
  for (let dy = 0; dy < 6; dy++) { const rad = Math.sqrt(Math.max(0, 25 - dy * dy * 1.1)); for (let i = -5; i <= 5; i++) for (let k = -5; k <= 5; k++) if (i * i + k * k <= rad * rad && i * i + k * k >= (rad - 1.3) * (rad - 1.3)) cityV.set(x0 + i, 7 + dy, z0 + k, TURQ[dy % 2]); }
  cityV.box(x0, 13, z0, x0 + 1, 15, z0 + 1, '#e8c34a');
  for (let a = 0; a < 5; a++) { const hx = x0 + 2 + Math.floor(R() * 3), hy = 8 + Math.floor(R() * 3), hz = z0 + 2 + Math.floor(R() * 3); for (let q = 0; q < 3; q++) for (let w = 0; w < 2; w++) cityV.m.delete(`${hx + q},${hy + w},${hz + q % 2}`); }   // shell damage in the dome
  smokes.push([x0 * CELL + 3, 13 * CELL, z0 * CELL + 3]);
}
function minaret(x, z) { const x0 = Math.round(x / CELL), z0 = Math.round(z / CELL), H = 22 + Math.floor(R() * 8), cut = R() < .6 ? H - 3 - Math.floor(R() * 6) : H;
  for (let y = 0; y < cut; y++) for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) cityV.set(x0 + i, y, z0 + k, y % 8 > 5 ? TURQ[0] : SAND[2]);
  if (cut === H) { cityV.box(x0 - 1, H - 6, z0 - 1, x0 + 4, H - 5, z0 + 4, SAND[1]); cityV.box(x0, H, z0, x0 + 3, H + 2, z0 + 3, TURQ[1]); } else fires.push([x0 * CELL + 1.2, cut * CELL, z0 * CELL + 1.2]); }
function windTower(x, z) { const x0 = Math.round(x / CELL), z0 = Math.round(z / CELL), H = 12 + Math.floor(R() * 5);
  for (let y = 0; y < H; y++) for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { if (y > H - 5 && i > 0 && i < 3 && k > 0 && k < 3) continue; cityV.set(x0 + i, y, z0 + k, y > H - 5 && (i + k) % 2 === 0 ? DARKW : SAND[Math.floor(hsh(i, y, k) * 4)]); }
  smokes.push([x0 * CELL + 1.6, H * CELL, z0 * CELL + 1.6]); }
for (let b = 0; b < 24; b++) { const side = b % 2 ? 1 : -1, z = -(R() * (SEG - 14)) - 6, x = side * (13 + R() * 32), r = R(); if (r < .62) house(x, z, side); else if (r < .74) mosque(x, z); else if (r < .86) minaret(x, z); else windTower(x, z); }
for (let i = 0; i < 16; i++) { const side = R() < .5 ? -1 : 1, x = Math.round(side * (11 + R() * 40) / CELL), z = Math.round(-(R() * SEG) / CELL), w = 4 + Math.floor(R() * 6); for (let y = 0; y < 5; y++) cityV.box(x + y, y, z + y, x + w - y, y + 1, z + w - y, y % 2 ? '#d8b57c' : '#cfa96e'); }   // dunes
for (let i = 0; i < 12; i++) { const side = R() < .5 ? -1 : 1, x = Math.round(side * (9.5 + R() * 6) / CELL), z = Math.round(-(R() * SEG) / CELL), len = 6 + Math.floor(R() * 10); cityV.box(x, 0, z, x + 1, 4, z + len, SAND[1]); if (R() < .5) cityV.box(x, 0, z + 3, x + 1, 1, z + 5, SAND[1]); }   // low courtyard walls with gaps
for (let i = 0; i < 40; i++) { const side = R() < .5 ? -1 : 1, x = Math.round(side * (10 + R() * 30) / CELL), z = Math.round(-(R() * SEG) / CELL), sz = 1 + Math.floor(R() * 2); cityV.box(x, 0, z, x + sz, 1 + Math.floor(R() * 2), z + sz, hsh(i, 1, 2) < .5 ? '#b88f55' : '#8a6a4a'); }   // rubble
const cityG = cityV.geometry(); cityG.scale(CELL, CELL, CELL); const cityMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const tiles = [0, 1, 2].map(() => { const m = new THREE.Mesh(cityG, cityMat); scene.add(m); return m; });

// voxel builders: the player tank (one turret, one barrel), enemy tank, helicopter, obstacles
const TS = .3, vmat = new THREE.MeshLambertMaterial({ vertexColors: true });
const vm = (v, s = TS) => { const g = v.geometry(); g.scale(s, s, s); return new THREE.Mesh(g, vmat); };
function buildTank(pal) {
  const root = new THREE.Group(), v = new Vox().box(-10, 0, -9, -6, 3, 9, pal.track).box(6, 0, -9, 10, 3, 9, pal.track).box(-10, 3, -9, -6, 4, 9, pal.track2).box(6, 3, -9, 10, 4, 9, pal.track2).box(-6, 1, -8, 6, 5, 8, pal.hull).box(-5, 5, -7, 5, 6, 7, pal.hull2).box(-4, 6, 5, 4, 7, 7, pal.hull);
  for (let z = -8; z < 9; z += 3) v.box(-10, 1, z, -9, 2, z + 1, pal.track2).box(9, 1, z, 10, 2, z + 1, pal.track2); root.add(vm(v));
  const turret = new THREE.Group(); turret.position.y = 6.2 * TS; root.add(turret);
  turret.add(vm(new Vox().box(-5, 0, -4, 5, 3, 5, pal.tur).box(-4, 3, -3, 4, 4, 4, pal.tur2).box(-1, 4, 1, 1, 9, 3, pal.track).box(-1, 9, 1, 1, 10, 3, '#ff3a2a')));
  const barrel = new THREE.Group(); barrel.position.set(0, 1.6 * TS, -4 * TS); turret.add(barrel);
  barrel.add(vm(new Vox().box(-2, -2, -4, 2, 2, 1, pal.hull).box(-1, -1, -15, 1, 1, -4, pal.track2).box(-2, -2, -17, 2, 2, -15, pal.track)));
  return { root, turret, barrel };
}
const PLAYER = { track: '#4a4234', track2: '#5c5340', hull: '#8a9a5a', hull2: '#9dae6a', tur: '#a2b370', tur2: '#b8c784' }, ENEMY = { track: '#3a2a22', track2: '#4a382c', hull: '#b0784a', hull2: '#c28a58', tur: '#c8905e', tur2: '#d9a470' };
const player = buildTank(PLAYER); player.root.scale.setScalar(.8); scene.add(player.root);
function buildHeli() { const g = new THREE.Group(), v = new Vox().box(-4, 0, -6, 4, 5, 6, '#55613e').box(-3, 5, -4, 3, 6, 4, '#66744a').box(-2, 2, 6, 2, 4, 16, '#55613e').box(-1, 2, 16, 1, 7, 18, '#66744a').box(-1, 6, 16, 1, 7, 17, '#d9503a').box(-5, -1, -5, -4, 0, 5, '#2a2218').box(4, -1, -5, 5, 0, 5, '#2a2218').box(-4, 2, -7, 4, 4, -6, '#bfe6ff').box(-4, 3, -1, 4, 4, 1, '#d9503a'); g.add(vm(v));
  const rot = new THREE.Group(); rot.position.y = 7 * TS; rot.add(vm(new Vox().box(-1, 0, -1, 1, 1, 1, '#2a2218').box(-16, 0, -1, 16, 1, 1, '#2a2218').box(-1, 0, -16, 1, 1, 16, '#2a2218'))); g.add(rot); g.rot = rot; g.scale.setScalar(1.5); return g; }
const obsG = { barrier: vm(new Vox().box(-7, 0, -2, 7, 5, 2, '#cfc6b4').box(-7, 3, -2, 7, 5, 2, '#d9503a').box(-5, 5, -1, -3, 6, 1, '#cfc6b4').box(3, 5, -1, 5, 6, 1, '#cfc6b4')).geometry,
  wreck: vm(new Vox().box(-6, 1, -9, 6, 4, 9, '#8a5a3a').box(-5, 4, -4, 5, 7, 5, '#3a2a22').box(-7, 0, -8, -5, 2, -4, '#1a1412').box(5, 0, -8, 7, 2, -4, '#1a1412').box(-7, 0, 4, -5, 2, 8, '#1a1412')).geometry,
  mine: vm(new Vox().box(-5, 0, -5, 5, 1, 5, '#7a7448').box(-4, 1, -4, 4, 2, 4, '#8a8458').box(-1, 2, -1, 1, 3, 1, '#e0443a')).geometry };

// particles: one instanced cube mesh for fire, smoke, debris, sparks
const N = 4800, pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), N); pm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); pm.frustumCulled = false; scene.add(pm);
const zero = new THREE.Matrix4().makeScale(0, 0, 0), tmpM = new THREE.Matrix4(), tmpC = new THREE.Color(); for (let i = 0; i < N; i++) { pm.setMatrixAt(i, zero); pm.setColorAt(i, tmpC.set('#fff')); }
const P = Array.from({ length: N }, () => ({ a: false, t: 0, T: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, s0: 1, s1: 0, c0: C('#fff'), c1: C('#000'), bounce: false, shrink: true })); let pi = 0;
const HOT = ['#fffbe8', '#fff3c4', '#ffd36b', '#ffb02e'].map(C), ORANGE = C('#ff7a1a'), EMBER = C('#7a1a0a'), SMOKE0 = C('#8a786a'), SMOKE1 = C('#4a3e36'), DUST0 = C('#e0c08a'), DUST1 = C('#a88860'), DEB = ['#8a6a4a', '#d9503a', '#3a2c22', '#cfa96e'].map(C);
function emit(o) { const p = P[pi]; pi = (pi + 1) % N; p.a = true; p.t = 0; p.vx = p.vy = p.vz = 0; p.g = 0; p.drag = 0; p.bounce = false; p.shrink = true; p.cm = null; Object.assign(p, o); }
const rv = () => { const a = R() * 6.283, b = Math.acos(2 * R() - 1); return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; };
const fx = [], ringPool = [], bubblePool = []; let flash = 0, shake = 0;
const mkRing = () => { const m = new THREE.Mesh(new THREE.RingGeometry(.88, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffb25a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; };
const mkBubble = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); scene.add(m); return m; };
const decals = [], decalPool = [];
function boom(pos, size = 1, ground = false) {
  const low = ground || pos.y < 4, big = Math.min(size, 2.2);
  for (let i = 0, n = Math.round(44 * size); i < n; i++) { const [dx, dy, dz] = rv(), sp = (2 + R() * 6.5) * size;   // fireball: billowing cubes, white-hot to orange to red
    emit({ x: pos.x + dx * .4 * size, y: pos.y + Math.abs(dy) * .3 * size, z: pos.z + dz * .4 * size, vx: dx * sp, vy: dy * sp * .6 + (2 + R() * 3.5) * size, vz: dz * sp, drag: 2.4, g: -5, T: .55 + R() * .8, s0: (1 + R() * 1.1) * size, s1: (1.8 + R() * 1.2) * size, c0: HOT[Math.floor(R() * 4)], cm: ORANGE, c1: EMBER }); }
  for (let i = 0; i < 6; i++) { const [dx, dy, dz] = rv(); emit({ x: pos.x + dx * .5 * size, y: pos.y + Math.abs(dy) * .5 * size, z: pos.z + dz * .5 * size, T: .2 + R() * .08, s0: 2 * size, s1: 3.2 * size, c0: HOT[0], c1: HOT[1], shrink: false }); }   // white-hot core flash
  for (let j = 0, n = Math.round(11 * big); j < n; j++) emit({ x: pos.x + (R() - .5) * size, y: pos.y + j * .45 * size, z: pos.z + (R() - .5) * size, vx: .8 + R() * 1.2, vy: (2.6 + R() * 3) * (1 + j * .05), vz: (R() - .5), drag: .35, T: 3 + R() * 1.8, s0: (.9 + R() * .8) * big, s1: (1.8 + R() * 1.1) * big, c0: SMOKE0, c1: SMOKE1 });   // smoke column
  if (low) for (let i = 0, n = Math.round(24 * big); i < n; i++) { const a = i / n * 6.283 + R() * .3, sp = (7 + R() * 5) * big; emit({ x: pos.x, y: .4, z: pos.z, vx: Math.cos(a) * sp, vy: .6 + R(), vz: Math.sin(a) * sp, drag: 2.4, T: 1 + R() * .5, s0: .8, s1: (2.2 + R() * 1.4) * big, c0: DUST0, c1: DUST1 }); }   // sand dust ring
  for (let i = 0, n = Math.round(30 * size); i < n; i++) { const [dx, dy, dz] = rv(), sp = 10 + R() * 14; emit({ x: pos.x, y: pos.y, z: pos.z, vx: dx * sp, vy: Math.abs(dy) * sp + 5, vz: dz * sp, g: 22, T: .6 + R() * .7, s0: .22, s1: .1, c0: HOT[0], c1: ORANGE }); }   // sparks
  for (let i = 0, n = Math.round(14 * size); i < n; i++) { const [dx, dy, dz] = rv(), sp = 6 + R() * 10; emit({ x: pos.x, y: pos.y, z: pos.z, vx: dx * sp, vy: Math.abs(dy) * sp + 4, vz: dz * sp, g: 26, T: 1.4 + R() * .8, s0: .3 + R() * .35, s1: .25, c0: DEB[Math.floor(R() * 4)], c1: DEB[Math.floor(R() * 4)], bounce: true, shrink: false }); }   // chunks
  { const m = bubblePool.pop() ?? mkBubble(); m.visible = true; m.position.copy(pos); m.material.color.set('#fff3c4'); fx.push({ m, t: 0, T: .28, r0: .5, r1: 4.5 * size, o0: .8, ring: false }); }   // flash
  if (low) { const m = ringPool.pop() ?? mkRing(); m.visible = true; m.position.set(pos.x, .08, pos.z); fx.push({ m, t: 0, T: .8, r0: .6, r1: 11 * big, o0: .9, ring: true });
    const d = decalPool.pop() ?? (() => { const q = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: '#1a1410', transparent: true, depthWrite: false })); q.rotation.x = -Math.PI / 2; scene.add(q); return q; })();
    d.visible = true; d.position.set(pos.x, .04, pos.z); d.scale.setScalar(2.4 * big); decals.push({ m: d, t: 0, T: 6 }); }
  flash = Math.max(flash, 60 * size); flashL.position.copy(pos).setY(Math.max(pos.y, 3)); shake = Math.max(shake, clamp(.3 * size * (1.4 - Math.hypot(pos.x - S.x, pos.z) / 60), 0, 1.2));
}


  let steps = []; const listeners = [], contact = ev => listeners.forEach(fn => fn(ev)), later = [];
  const S = { index: 0, P: 0, vP: 0, lane: 1, x: 0, vx: 0, yaw: 0, yawT: 0, pitch: .15, look: 3, sinceShot: 9, dmg: 0, hold: 0, camYaw: 0, fit: { W: 390, H: 844, KH: 200 } };
const laneX = l => (l - 1) * LW, objs = new Map(), shells = [], missiles = [];
const missileM = (() => { const g = new THREE.Group(), metal = new THREE.MeshLambertMaterial({ color: '#c9ccd1' }), red = new THREE.MeshLambertMaterial({ color: '#d93a2e' });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, 3, 8), metal); b.rotation.x = Math.PI / 2; g.add(b); const n = new THREE.Mesh(new THREE.ConeGeometry(.34, 1.1, 8), red); n.rotation.x = Math.PI / 2; n.position.z = 2.05; g.add(n);
  const f = new THREE.Mesh(new THREE.ConeGeometry(.3, 1.8, 8), new THREE.MeshBasicMaterial({ color: '#ffb25a', blending: THREE.AdditiveBlending, transparent: true, opacity: .9 })); f.rotation.x = -Math.PI / 2; f.position.z = -2.4; g.add(f); return g; })();
const lockTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = '#3fe0ff'; g.lineWidth = 4; for (const [x, y, dx, dy] of [[6, 6, 1, 1], [58, 6, -1, 1], [6, 58, 1, -1], [58, 58, -1, -1]]) { g.beginPath(); g.moveTo(x + dx * 16, y); g.lineTo(x, y); g.lineTo(x, y + dy * 16); g.stroke(); } return new THREE.CanvasTexture(c); })();
const locks = Array.from({ length: 5 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lockTex, depthTest: false, transparent: true })); s.renderOrder = 10; s.visible = false; scene.add(s); return s; });

function ensureRow(r) {
  if (r < 0 || r >= steps.length || objs.has(r)) return; const st = steps[r], list = [];
  if (st.kind === 'move') for (let l = 0; l < 3; l++) { if (l === st.clear) continue; const m = new THREE.Mesh(obsG[st.obs[l]], vmat); m.userData.kind = st.obs[l]; scene.add(m); list.push({ mesh: m, lane: l, x: laneX(l), kick: null }); }
  else { const side = st.side === 'L' ? -1 : 1, m = st.heli ? buildHeli() : buildTank(ENEMY).root; if (!st.heli) { m.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2; m.scale.setScalar(.8); } scene.add(m); list.push({ mesh: m, enemy: true, heli: st.heli, side, x: side * (st.heli ? 8.5 : 11.5), alive: true, ph: R() * 6 }); }
  objs.set(r, list);
}
function dropRow(r) { for (const o of objs.get(r) ?? []) scene.remove(o.mesh); objs.delete(r); }
const enemyOf = r => objs.get(r)?.find(o => o.enemy);
const rowZ = r => -ROW * (r + 1 - S.P);
function muzzle() { const sc = .8, th = S.yaw, p = S.pitch, h = (1.2 + 5.1 * Math.cos(p)) * sc, y = (2.3 + 5.1 * Math.sin(p)) * sc; return new THREE.Vector3(S.x - Math.sin(th) * h, y, -Math.cos(th) * h); }
function fireAt(getPos, onHit, delay = .12) { shells.push({ delay, t: 0, T: .6, getPos, onHit, p0: null, apex: 6 }); }

  const toSteps = rows => rows.map((row, r) => {
    if (row.clear % 2 === 0) return { kind: 'move', clear: row.clear / 2, obs: [0, 1, 2].map(l => { const k = row.haz[l * 2]; return !k ? 'mine' : HARD.includes(k) ? (k === 'car' || k === 'log' ? 'wreck' : 'barrier') : 'mine'; }) };
    return { kind: 'fire', side: row.clear === 1 ? 'L' : 'R', heli: rng(seed * 31 + r * 7)() < .6 };
  });
  function clearObjs() { for (const r of [...objs.keys()]) dropRow(r); }
  function stream() { for (let r = Math.max(0, S.index - 3); r <= S.index + 6; r++) ensureRow(r); for (const r of [...objs.keys()]) if (r < S.index - 3 || r > S.index + 7) dropRow(r); }
  const whiteLane = l => clamp(Math.round(l / 2), 0, 2);

  const api = {
    scene, camera: cam, defaultWeather: [], get lanes() { return 5; }, get rowLength() { return ROW; },
    setRows(rows) { steps = toSteps(rows); clearObjs(); stream(); },
    layout(W, H, KH) { S.fit = { W, H, KH }; const RH = H - KH; renderer.setSize(W, RH, false); canvas.style.width = W + 'px'; canvas.style.height = RH + 'px'; cam.aspect = W / RH; cam.fov = cam.aspect < 1 ? 66 : 50; cam.updateProjectionMatrix(); },
    drive({ index, lane, clearLane, kind = null, outcome = 'clear' }) {
      const r = index - 1, st = steps[r]; if (!st) return; S.index = index; S.sinceShot = 0; S.hold = .8;
      const fireKey = lane === 1 || lane === 3, side = lane === 1 ? 'L' : 'R', ok = outcome === 'clear', hard = outcome === 'hard';
      if (!fireKey) S.lane = whiteLane(lane); else { S.yawT = side === 'L' ? 1.2 : -1.2; S.pitch = .6; }
      if (st.kind === 'move') {
        if (!ok) {
          if (!fireKey) { const o = objs.get(r)?.find(o => o.lane === whiteLane(lane)); if (o) o.kick = { vx: (R() - .5) * 18, vy: 9, t: 0, rz: (R() - .5) * 6 }; later.push({ t: .22, fn: () => { boom(new THREE.Vector3(laneX(whiteLane(lane)), 1.5, -1), hard ? 1.3 : .9, true); S.dmg = 1; } }); }
          else { S.dmg = .6; shake = Math.max(shake, .4); }
        }
        if (fireKey) fireAt(() => new THREE.Vector3((side === 'L' ? -1 : 1) * 14, .4, rowZ(r) - 8), p => boom(p, .6, true));
      } else {
        const en = enemyOf(r);
        if (ok && en) fireAt(() => en.mesh.position.clone().setY(en.heli ? en.mesh.position.y : 1.4), p => { en.alive = false; en.mesh.visible = false; boom(p, en.heli ? 1.7 : 1.9, !en.heli); });
        else {
          if (fireKey) fireAt(() => new THREE.Vector3((side === 'L' ? -1 : 1) * 14, .4, rowZ(r) - 8), p => boom(p, .6, true));
          if (en) { const mm = missileM.clone(); scene.add(mm); missiles.push({ mesh: mm, en, t: -.35, T: .95, p0: null, big: hard }); }
        }
      }
      if (!ok) contact({ kind, hard, strength: hard ? 1.2 : .5 });
      stream();
    },
    teleport(index, lane) { S.index = index; S.P = index; S.vP = 0; if (lane % 2 === 0) S.lane = whiteLane(lane); S.x = laneX(S.lane); S.vx = 0; S.yaw = S.yawT = 0; S.pitch = .15; clearObjs(); stream(); },
    onContact(fn) { listeners.push(fn); },
    damageAnchor() { return new THREE.Vector3(player.root.position.x, 1.8, player.root.position.z + .8); },
    setPixelRatio(r) { renderer.setPixelRatio(r); },
    stats() { return { ...renderer.info.render, rows: objs.size }; },
    update(now = performance.now()) {
      const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now; if (!steps.length) return;
      for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) { later[i].fn(); later.splice(i, 1); } }
      S.sinceShot += dt; S.hold -= dt; if (S.hold <= 0) { S.yawT = 0; S.pitch = .15; }
      S.vP += ((S.index - S.P) * 60 - S.vP * 2 * Math.sqrt(60)) * dt; S.P += S.vP * dt;
      S.vx += ((laneX(S.lane) - S.x) * 70 - S.vx * 2 * Math.sqrt(70)) * dt; S.x += S.vx * dt;
      stream();
  // player tank: wheels over the road, turret swings to the flank, barrel lifts and recoils
  S.yaw += (S.yawT - S.yaw) * damp(14, dt); player.turret.rotation.y = S.yaw; player.barrel.rotation.x += (S.pitch - player.barrel.rotation.x) * damp(10, dt);
  player.root.position.set(S.x, Math.sin(t * 22) * .015 * (1 + S.dmg * 3), 0); player.root.rotation.z = -S.vx * .012; player.root.rotation.x = clamp(S.vP * .004, -.05, .05);
  S.dmg = Math.max(0, S.dmg - dt * .35); if (S.dmg > 0 && R() < dt * 30) emit({ x: S.x + (R() - .5) * 2, y: 2, z: (R() - .5) * 2, vy: 2 + R() * 2, vx: (R() - .5), vz: (R() - .5), T: 1.6, s0: .7, s1: 1.8, c0: SMOKE0, c1: SMOKE1 });
  // scrolling world
  const off = S.P * ROW; ttex.offset.y = off / (2 * ROW); tiles.forEach((m, i) => { m.position.z = ((i * SEG + off) % (3 * SEG)) - 2 * SEG + SEG; });
  for (const tl of tiles) { const tz = tl.position.z;
    for (const f of fires) { const z = f[2] + tz; if (z < -175 || z > 14) continue;
      if (R() < dt * 10) emit({ x: f[0] + (R() - .5) * 1.6, y: f[1], z, vx: (R() - .5), vy: 3 + R() * 2.5, vz: (R() - .5), drag: .5, T: .55 + R() * .4, s0: 1.2, s1: .15, c0: HOT[2], cm: ORANGE, c1: EMBER });
      if (R() < dt * 7) emit({ x: f[0], y: f[1] + 1, z, vx: 1 + R(), vy: 3 + R() * 2, vz: (R() - .5), drag: .3, T: 3.4, s0: 1, s1: 2.6, c0: SMOKE0, c1: SMOKE1 }); }
    for (const f of smokes) { const z = f[2] + tz; if (z < -175 || z > 14) continue; if (R() < dt * 5) emit({ x: f[0], y: f[1] + .5, z, vx: 1 + R(), vy: 2.5 + R() * 2, vz: (R() - .5), drag: .3, T: 3.6, s0: .9, s1: 3.4, c0: SMOKE0, c1: SMOKE1 }); } }
  // row objects
  for (const [r, list] of objs) { const dz = rowZ(r); for (const o of list) { const m = o.mesh;
    if (o.enemy) { m.visible = o.alive && dz < 12; m.position.set(o.x, o.heli ? 6.5 + Math.sin(t * 1.7 + o.ph) * .6 : 0, dz); if (o.heli) { o.mesh.rot.rotation.y = t * 22; m.rotation.y = o.side < 0 ? Math.PI / 2 : -Math.PI / 2; m.rotation.z = Math.sin(t * 1.3 + o.ph) * .06; } else { m.rotation.y = o.side < 0 ? -Math.PI / 2 : Math.PI / 2; } }
    else { m.visible = dz < 4; if (o.kick) { o.kick.t += dt; o.kick.vy -= 30 * dt; o.x += o.kick.vx * dt; m.position.set(o.x, Math.max(0, (m.position.y || 0) + o.kick.vy * dt), dz); m.rotation.z += o.kick.rz * dt; } else m.position.set(o.x, 0, dz);
      if (m.userData.kind === 'wreck' && R() < dt * 6) emit({ x: o.x, y: 2, z: dz, vy: 2, T: 1.4, s0: .5, s1: 1.4, c0: SMOKE0, c1: SMOKE1 }); if (m.userData.kind === 'mine') m.children[0]; } } }
  // shells and enemy missiles
  for (let i = shells.length - 1; i >= 0; i--) { const s = shells[i]; s.delay -= dt; if (s.delay > 0) continue; if (!s.p0) { s.p0 = muzzle(); flash = Math.max(flash, 20); flashL.position.copy(s.p0); for (let k = 0; k < 14; k++) { const [dx, dy, dz] = rv(); emit({ x: s.p0.x, y: s.p0.y, z: s.p0.z, vx: dx * 5, vy: dy * 4 + 2, vz: dz * 5 - 6, drag: 3, T: .3 + R() * .2, s0: .5, s1: .1, c0: HOT[k % 3], c1: EMBER }); } shake = Math.max(shake, .15); }
    s.t += dt; const u = Math.min(1, s.t / s.T), tp = s.getPos(), p = new THREE.Vector3().lerpVectors(s.p0, tp, u); p.y += 4 * s.apex * u * (1 - u);
    if (!s.mesh) { s.mesh = new THREE.Mesh(new THREE.SphereGeometry(.38, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff0b0' })); scene.add(s.mesh); } s.mesh.position.copy(p); emit({ x: p.x, y: p.y, z: p.z, T: .3, s0: .4, s1: .08, c0: HOT[0], c1: EMBER });
    if (u >= 1) { scene.remove(s.mesh); shells.splice(i, 1); s.onHit(tp); } }
  for (let i = missiles.length - 1; i >= 0; i--) { const m = missiles[i]; m.t += dt; if (m.t < 0) { m.mesh.visible = false; continue; } m.mesh.visible = true; if (!m.p0) m.p0 = m.en.mesh.position.clone().setY(Math.max(3, m.en.mesh.position.y));
    const u = Math.min(1, m.t / m.T), tp = new THREE.Vector3(S.x, 2.4, 0), p = new THREE.Vector3().lerpVectors(m.p0, tp, u * u); m.mesh.position.copy(p); m.mesh.lookAt(tp);
    emit({ x: p.x, y: p.y, z: p.z, vx: (R() - .5), vy: .5, vz: (R() - .5), T: 1, s0: .5, s1: 1.1, c0: SMOKE0, c1: SMOKE1 }); emit({ x: p.x, y: p.y, z: p.z, T: .2, s0: .5, s1: .1, c0: HOT[1], c1: EMBER });
    if (u >= 1) { scene.remove(m.mesh); missiles.splice(i, 1); boom(new THREE.Vector3(S.x, 2.6, 0), 2.6, true); S.dmg = 1; shake = Math.max(shake, 1); } }
  // particles, rings
  for (let i = 0; i < N; i++) { const p = P[i]; if (!p.a) continue; p.t += dt; if (p.t >= p.T) { p.a = false; pm.setMatrixAt(i, zero); continue; }
    const k = p.t / p.T; p.vy -= p.g * dt; if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; p.vz *= f; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.bounce && p.y < .15) { p.y = .15; p.vy = -p.vy * .45; p.vx *= .7; p.vz *= .7; }
    let s = p.s0 + (p.s1 - p.s0) * k; if (p.shrink) s *= 1 - k * k * k; tmpM.makeScale(s, s, s); tmpM.setPosition(p.x, p.y, p.z); pm.setMatrixAt(i, tmpM); if (p.cm) { if (k < .4) tmpC.copy(p.c0).lerp(p.cm, k / .4); else tmpC.copy(p.cm).lerp(p.c1, (k - .4) / .6); } else tmpC.copy(p.c0).lerp(p.c1, k); pm.setColorAt(i, tmpC); }
  pm.instanceMatrix.needsUpdate = true; pm.instanceColor.needsUpdate = true;
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; const u = f.t / f.T; if (u >= 1) { f.m.visible = false; (f.ring ? ringPool : bubblePool).push(f.m); fx.splice(i, 1); continue; } f.m.scale.setScalar(f.r0 + (f.r1 - f.r0) * (1 - Math.pow(1 - u, 2))); f.m.material.opacity = f.o0 * (1 - u); }
  { const dP = S.P - (S.prevP ?? S.P); S.prevP = S.P; for (let i = decals.length - 1; i >= 0; i--) { const d = decals[i]; d.t += dt; d.m.position.z += ROW * dP; const u = d.t / d.T; if (u >= 1) { d.m.visible = false; decalPool.push(d.m); decals.splice(i, 1); } else d.m.material.opacity = .6 * (1 - u * u); } for (const f of fx) f.m.position.z += ROW * dP; }
  flash *= Math.exp(-7 * dt); flashL.intensity = flash; shake = Math.max(0, shake - dt * 1.6);
  // lock-on markers on the next steps: the enemy on a flank, or the clear lane
  locks.forEach((s, k) => { const stp = steps[S.index + k]; s.visible = !!stp && k < S.look && stp.kind === 'fire'; if (!s.visible) return; const r = S.index + k;
    { const e = enemyOf(r); s.visible = !!e && e.alive; if (s.visible) s.position.set(e.x, e.heli ? 6.5 : 2.5, rowZ(r)); } s.scale.setScalar(k ? 3 : 4); s.material.opacity = k ? .6 : 1; });
  beams.forEach((b, i) => { b.rotation.z = Math.sin(t * .35 + i * 2) * .5 + (i ? -.4 : .4); b.rotation.x = Math.cos(t * .27 + i) * .25; });
  const asp = cam.aspect, sh = shake * .5, cy = S.camYaw; cam.position.set(S.x * .45 + Math.sin(cy) * 22 + (R() - .5) * sh, asp < 1 ? 15 : 11, (asp < 1 ? 20 : 17) * Math.cos(cy) + (R() - .5) * sh); cam.lookAt(S.x * .3, 2.5, -14);
    },
    render() { renderer.render(scene, cam); },
    dispose() { renderer.dispose(); },
  };
  let last = performance.now();
  return api;
}
