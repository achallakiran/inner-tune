// The tank war track: the tank is one of the vehicles. Rows from the engine are read with FIVE lanes: lanes 0, 2, 4 are the three white keys
// (drive: a move step with one clear lane, obstacles in the others) and lanes 1, 3 are the two black keys (cannon: a fire step, left or right,
// at the enemy tank or helicopter on that flank). A wrong key crashes into an obstacle or lets the enemy hit you with a missile.
// Same world API as the road and stage worlds, so the shared rows mode drives it. One press is one step; nothing scrolls on its own.
import * as THREE from 'three';
import { registerSkin } from '../../engine/skins.js';
import { HARD } from '../../lane/engine.js';
import { Vox } from '../ballet/dancer.js';

registerSkin({ id: 'war', label: 'Tank', weather: [] });

const LW = 5, HW = 7.5, ROW = 9, SEG = 120;
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), damp = (k, dt) => 1 - Math.exp(-k * dt), C = s => new THREE.Color(s);

export function createWarWorld(canvas, { seed = 7 } = {}) {
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#5a2216', 55, 190);
const cam = new THREE.PerspectiveCamera(52, 1, .5, 700);
scene.add(new THREE.HemisphereLight('#ffb48a', '#2a1620', 1.1)); const sun = new THREE.DirectionalLight('#ff9a5a', 1.2); sun.position.set(-20, 30, 10); scene.add(sun);
const flashL = new THREE.PointLight('#ffa050', 0, 110, 1.4); scene.add(flashL);
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = rng(seed * 17 + 11), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), damp = (k, dt) => 1 - Math.exp(-k * dt), C = s => new THREE.Color(s);
const LW = 5, HW = 7.5, ROW = 9, SEG = 120;

// sky, searchlights
{ const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#0e060a'); gr.addColorStop(.45, '#3a1219'); gr.addColorStop(.7, '#8a2f17'); gr.addColorStop(.86, '#e0661f'); gr.addColorStop(1, '#6a2614'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.add(new THREE.Mesh(new THREE.SphereGeometry(420, 16, 12), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false }))); }
const beams = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.ConeGeometry(7, 140, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: .09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.geometry.translate(0, -70, 0); m.position.set(i ? 60 : -60, 0, -80); scene.add(m); return m; });

// ground and the war track (the track texture scrolls one row per key press)
const gtex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#2f2327'; g.fillRect(0, 0, 256, 256);
  const r = rng(5); for (let i = 0; i < 70; i++) { g.fillStyle = r() < .5 ? '#261b1f' : '#3a2c30'; g.fillRect(r() * 256, r() * 256, 6 + r() * 26, 6 + r() * 26); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshLambertMaterial({ map: gtex })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.03, -120); scene.add(ground);
const PW = 3 * LW + 2, ttex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), u = 128 / PW; g.fillStyle = '#2a1c1f'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#3d3537'; g.fillRect(u, 0, 3 * LW * u, 128);
  const r = rng(9); for (let i = 0; i < 40; i++) { g.fillStyle = r() < .5 ? '#342c2e' : '#463d40'; g.fillRect(u + r() * 3 * LW * u, r() * 128, 3 + r() * 10, 2 + r() * 6); }
  g.fillStyle = '#e8761f'; g.fillRect(u - 2, 0, 3, 128); g.fillRect(u + 3 * LW * u - 1, 0, 3, 128); g.fillStyle = '#9a9093'; for (const k of [1, 2]) for (let y = 4; y < 128; y += 64) g.fillRect(u + k * LW * u - 1.5, y, 3, 40);
  g.strokeStyle = '#ff6a1a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(u + 20, 90); g.lineTo(u + 36, 100); g.lineTo(u + 33, 116); g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 400 / (2 * ROW)); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const track = new THREE.Mesh(new THREE.PlaneGeometry(PW, 400), new THREE.MeshLambertMaterial({ map: ttex })); track.rotation.x = -Math.PI / 2; track.position.set(0, 0, -140); scene.add(track);

// the ruined flanks: one voxel tile, three copies that wrap as the tank drives
const CELL = .8, cityV = new Vox(), fires = [];
for (let b = 0; b < 26; b++) {
  const side = b % 2 ? 1 : -1, z = -(R() * (SEG - 12)) - 4, x = side * (14 + R() * 40), w = 4 + Math.floor(R() * 4), d = 4 + Math.floor(R() * 4), H = 7 + Math.floor(R() * 20), x0 = Math.round(x / CELL), z0 = Math.round(z / CELL), col = ['#2b2427', '#332a2d', '#3a2f33'][b % 3];
  for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) { const h = Math.max(3, H - Math.floor(R() * R() * H * .7)); for (let y = 0; y < h; y++) { const edge = i === 0 || k === 0 || i === w - 1 || k === d - 1, win = edge && y % 3 === 1 && R() < .45; cityV.set(x0 + i, y, z0 + k, win ? (R() < .6 ? '#ff8a2a' : '#ffc66b') : col); } }
  if (b % 3 === 0) fires.push([x, H * CELL + 1, z]);
}
for (let i = 0; i < 50; i++) { const side = R() < .5 ? -1 : 1, x = Math.round(side * (11 + R() * 30) / CELL), z = Math.round(-(R() * SEG) / CELL), s = 1 + Math.floor(R() * 3); cityV.box(x, 0, z, x + s, 1 + Math.floor(R() * 2), z + s, '#3a2f33'); }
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
const PLAYER = { track: '#2e3834', track2: '#3c4a45', hull: '#6f8a7b', hull2: '#86a091', tur: '#8aa596', tur2: '#a3bbad' }, ENEMY = { track: '#2a1a18', track2: '#3a2622', hull: '#7a4a3a', hull2: '#8f5a46', tur: '#9a5a48', tur2: '#b06a54' };
const player = buildTank(PLAYER); player.root.scale.setScalar(.8); scene.add(player.root);
function buildHeli() { const g = new THREE.Group(), v = new Vox().box(-4, 0, -6, 4, 5, 6, '#5a3030').box(-3, 5, -4, 3, 6, 4, '#6a3a3a').box(-2, 2, 6, 2, 4, 16, '#5a3030').box(-1, 2, 16, 1, 7, 18, '#6a3a3a').box(-5, -1, -5, -4, 0, 5, '#2a1a18').box(4, -1, -5, 5, 0, 5, '#2a1a18').box(-4, 2, -7, 4, 4, -6, '#9fd3ff'); g.add(vm(v));
  const rot = new THREE.Group(); rot.position.y = 7 * TS; rot.add(vm(new Vox().box(-1, 0, -1, 1, 1, 1, '#2a1a18').box(-16, 0, -1, 16, 1, 1, '#1a1214').box(-1, 0, -16, 1, 1, 16, '#1a1214'))); g.add(rot); g.rot = rot; return g; }
const obsG = { barrier: vm(new Vox().box(-7, 0, -2, 7, 5, 2, '#8a8083').box(-7, 4, -2, 7, 5, 2, '#ffb02e').box(-5, 5, -1, -3, 6, 1, '#8a8083').box(3, 5, -1, 5, 6, 1, '#8a8083')).geometry,
  wreck: vm(new Vox().box(-6, 1, -9, 6, 4, 9, '#3a2a26').box(-5, 4, -4, 5, 7, 5, '#2a1e1c').box(-7, 0, -8, -5, 2, -4, '#141012').box(5, 0, -8, 7, 2, -4, '#141012').box(-7, 0, 4, -5, 2, 8, '#141012')).geometry,
  mine: vm(new Vox().box(-5, 0, -5, 5, 1, 5, '#4a4f3c').box(-4, 1, -4, 4, 2, 4, '#5a6048').box(-1, 2, -1, 1, 3, 1, '#e0443a')).geometry };

// particles: one instanced cube mesh for fire, smoke, debris, sparks
const N = 3000, pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), N); pm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); pm.frustumCulled = false; scene.add(pm);
const zero = new THREE.Matrix4().makeScale(0, 0, 0), tmpM = new THREE.Matrix4(), tmpC = new THREE.Color(); for (let i = 0; i < N; i++) { pm.setMatrixAt(i, zero); pm.setColorAt(i, tmpC.set('#fff')); }
const P = Array.from({ length: N }, () => ({ a: false, t: 0, T: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, s0: 1, s1: 0, c0: C('#fff'), c1: C('#000'), bounce: false, shrink: true })); let pi = 0;
const HOT = ['#fff3c4', '#ffd36b', '#ffb02e', '#ff8a2a'].map(C), EMBER = C('#6a1a0a'), SMOKE0 = C('#4a3e40'), SMOKE1 = C('#171214'), DEB = ['#5a4a46', '#ff8a2a', '#2a2326', '#7a6a66'].map(C);
function emit(o) { const p = P[pi]; pi = (pi + 1) % N; p.a = true; p.t = 0; p.vx = p.vy = p.vz = 0; p.g = 0; p.drag = 0; p.bounce = false; p.shrink = true; Object.assign(p, o); }
const rv = () => { const a = R() * 6.283, b = Math.acos(2 * R() - 1); return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; };
const fx = [], ringPool = [], bubblePool = []; let flash = 0, shake = 0;
const mkRing = () => { const m = new THREE.Mesh(new THREE.RingGeometry(.88, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffb25a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; };
const mkBubble = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); scene.add(m); return m; };
function boom(pos, size = 1, ground = false) {
  for (let i = 0, n = Math.round(34 * size); i < n; i++) { const [dx, dy, dz] = rv(), sp = (3 + R() * 9) * size; emit({ x: pos.x, y: pos.y, z: pos.z, vx: dx * sp, vy: dy * sp + 1.5, vz: dz * sp, drag: 2.2, T: .5 + R() * .7, s0: (.6 + R() * .9) * size, s1: .15 * size, c0: HOT[Math.floor(R() * 4)], c1: EMBER }); }
  for (let i = 0; i < Math.round(7 * Math.min(size, 1.6)); i++) { const [dx, , dz] = rv(); emit({ x: pos.x + dx * size, y: pos.y + R() * size, z: pos.z + dz * size, vx: dx * 1.6, vy: 1.5 + R() * 3, vz: dz * 1.6, drag: .5, T: 2.2 + R() * 1.6, s0: (.6 + R() * .6) * Math.min(size, 1.4), s1: (1.3 + R() * .9) * Math.min(size, 1.4), c0: SMOKE0, c1: SMOKE1 }); }
  for (let i = 0; i < Math.round(16 * size); i++) { const [dx, dy, dz] = rv(), sp = 6 + R() * 10; emit({ x: pos.x, y: pos.y, z: pos.z, vx: dx * sp, vy: Math.abs(dy) * sp + 4, vz: dz * sp, g: 26, T: 1.4 + R() * .8, s0: .25 + R() * .3, s1: .2, c0: DEB[Math.floor(R() * 4)], c1: DEB[Math.floor(R() * 4)], bounce: true, shrink: false }); }
  if (ground || pos.y < 4) { const m = ringPool.pop() ?? mkRing(); m.visible = true; m.position.set(pos.x, .08, pos.z); fx.push({ m, t: 0, T: .75, r0: .6, r1: 9 * size, o0: .9, ring: true }); }
  else { const m = bubblePool.pop() ?? mkBubble(); m.visible = true; m.position.copy(pos); fx.push({ m, t: 0, T: .45, r0: .5, r1: 6.5 * size, o0: .55, ring: false }); }
  flash = Math.max(flash, 55 * size); flashL.position.copy(pos).setY(Math.max(pos.y, 3)); shake = Math.max(shake, clamp(.3 * size * (1.4 - Math.hypot(pos.x - S.x, pos.z) / 60), 0, 1.2));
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
  else { const side = st.side === 'L' ? -1 : 1, m = st.heli ? buildHeli() : buildTank(ENEMY).root; if (!st.heli) { m.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2; m.scale.setScalar(.8); } scene.add(m); list.push({ mesh: m, enemy: true, heli: st.heli, side, x: side * (st.heli ? 9 : 11.5), alive: true, ph: R() * 6 }); }
  objs.set(r, list);
}
function dropRow(r) { for (const o of objs.get(r) ?? []) scene.remove(o.mesh); objs.delete(r); }
const enemyOf = r => objs.get(r)?.find(o => o.enemy);
const rowZ = r => -ROW * (r + 1 - S.P);
function muzzle() { const sc = .8, th = S.yaw, p = S.pitch, h = (1.2 + 5.1 * Math.cos(p)) * sc, y = (2.3 + 5.1 * Math.sin(p)) * sc; return new THREE.Vector3(S.x - Math.sin(th) * h, y, -Math.cos(th) * h); }
function fireAt(getPos, onHit, delay = .12) { shells.push({ delay, t: 0, T: .6, getPos, onHit, p0: null, apex: 6 }); }

  const toSteps = rows => rows.map((row, r) => {
    if (row.clear % 2 === 0) return { kind: 'move', clear: row.clear / 2, obs: [0, 1, 2].map(l => { const k = row.haz[l * 2]; return !k ? 'mine' : HARD.includes(k) ? (k === 'car' || k === 'log' ? 'wreck' : 'barrier') : 'mine'; }) };
    return { kind: 'fire', side: row.clear === 1 ? 'L' : 'R', heli: rng(seed * 31 + r * 7)() < .5 };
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
  if (R() < dt * 14) { const i = Math.floor(R() * tiles.length), f = fires[Math.floor(R() * fires.length)]; if (f) { const z = f[2] + tiles[i].position.z; if (z > -150 && z < 10) { emit({ x: f[0] + (R() - .5), y: f[1], z, vy: 3 + R() * 2, T: .5, s0: .8, s1: .1, c0: HOT[2], c1: EMBER }); emit({ x: f[0], y: f[1] + 1, z, vy: 2.5, T: 2.2, s0: .8, s1: 2.2, c0: SMOKE0, c1: SMOKE1 }); } } }
  // row objects
  for (const [r, list] of objs) { const dz = rowZ(r); for (const o of list) { const m = o.mesh;
    if (o.enemy) { m.visible = o.alive && dz < 12; m.position.set(o.x, o.heli ? 7.5 + Math.sin(t * 1.7 + o.ph) * .6 : 0, dz); if (o.heli) { o.mesh.rot.rotation.y = t * 22; m.rotation.y = o.side < 0 ? Math.PI / 2 : -Math.PI / 2; m.rotation.z = Math.sin(t * 1.3 + o.ph) * .06; } else { m.rotation.y = o.side < 0 ? -Math.PI / 2 : Math.PI / 2; } }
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
    let s = p.s0 + (p.s1 - p.s0) * k; if (p.shrink) s *= 1 - k * k * k; tmpM.makeScale(s, s, s); tmpM.setPosition(p.x, p.y, p.z); pm.setMatrixAt(i, tmpM); tmpC.copy(p.c0).lerp(p.c1, k); pm.setColorAt(i, tmpC); }
  pm.instanceMatrix.needsUpdate = true; pm.instanceColor.needsUpdate = true;
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; const u = f.t / f.T; if (u >= 1) { f.m.visible = false; (f.ring ? ringPool : bubblePool).push(f.m); fx.splice(i, 1); continue; } f.m.scale.setScalar(f.r0 + (f.r1 - f.r0) * (1 - Math.pow(1 - u, 2))); f.m.material.opacity = f.o0 * (1 - u); }
  flash *= Math.exp(-7 * dt); flashL.intensity = flash; shake = Math.max(0, shake - dt * 1.6);
  // lock-on markers on the next steps: the enemy on a flank, or the clear lane
  locks.forEach((s, k) => { const stp = steps[S.index + k]; s.visible = !!stp && k < S.look; if (!s.visible) return; const r = S.index + k;
    if (stp.kind === 'fire') { const e = enemyOf(r); s.visible = !!e && e.alive; if (s.visible) s.position.set(e.x, e.heli ? 7.5 : 2.5, rowZ(r)); } else s.position.set(laneX(stp.clear), 1.4, rowZ(r)); s.scale.setScalar(k ? 3 : 4); s.material.opacity = k ? .6 : 1; });
  beams.forEach((b, i) => { b.rotation.z = Math.sin(t * .35 + i * 2) * .5 + (i ? -.4 : .4); b.rotation.x = Math.cos(t * .27 + i) * .25; });
  const asp = cam.aspect, sh = shake * .5, cy = S.camYaw; cam.position.set(S.x * .45 + Math.sin(cy) * 22 + (R() - .5) * sh, asp < 1 ? 15 : 11, (asp < 1 ? 20 : 17) * Math.cos(cy) + (R() - .5) * sh); cam.lookAt(S.x * .3, 2.5, -14);
    },
    render() { renderer.render(scene, cam); },
    dispose() { renderer.dispose(); },
  };
  let last = performance.now();
  return api;
}
