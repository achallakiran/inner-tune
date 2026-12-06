// Bangalore in the rain: your bike threads a jam of autos, cars, bikes and water tankers on a wet road, with the odd pothole and muddy puddle (fewer than the traffic).
// Big towers and shopfronts on both sides, an elevated metro line with a train, and a small underpass (the Panathur one) now and then.
// Rows from the engine are read with THREE lanes (the white keys). Same world API as the other stage worlds, so the shared rows mode drives it.
// One press is one step; nothing scrolls on its own.
import * as THREE from 'three';
import { registerSkin } from '../../engine/skins.js';
import { HARD } from '../../lane/engine.js';
import { Vox } from '../../lib/vox.js';

registerSkin({ id: 'bangalore', label: 'Bangalore', weather: [] });

const LW = 4, ROW = 12, SEG = 160, PW = 3 * LW + 4;
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), damp = (k, dt) => 1 - Math.exp(-k * dt), C = s => new THREE.Color(s);
const hsh = (a, b, c = 0) => { const h = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return h - Math.floor(h); };

export function createBangaloreWorld(canvas, { seed = 7 } = {}) {
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#8f949c', 45, 215);
const cam = new THREE.PerspectiveCamera(52, 1, .5, 700);
const R = rng(seed * 17 + 11);
scene.add(new THREE.HemisphereLight('#cfd8e4', '#4a4640', 1.7)); const sun = new THREE.DirectionalLight('#ffd9a8', 1.2); sun.position.set(-20, 30, -40); scene.add(sun);

// sky: a rainy evening, grey cloud with the low sun glowing orange at the horizon
{ const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#3c4757'); gr.addColorStop(.45, '#7d8a98'); gr.addColorStop(.7, '#c3b39e'); gr.addColorStop(.85, '#eab27a'); gr.addColorStop(1, '#c98e63'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.add(new THREE.Mesh(new THREE.SphereGeometry(420, 16, 12), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false })));
  const glow = new THREE.Mesh(new THREE.CircleGeometry(110, 32), new THREE.MeshBasicMaterial({ color: '#ffcf8a', transparent: true, opacity: .45, fog: false, depthWrite: false })); glow.position.set(25, 40, -380); glow.lookAt(0, 20, 0); scene.add(glow);
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 34), new THREE.MeshBasicMaterial({ color: ['#5c6676', '#6b7686', '#4d5766'][i % 3], transparent: true, opacity: .55, fog: false, depthWrite: false })); m.position.set(-250 + i * 85, 120 + (i % 3) * 22, -330); m.lookAt(0, 80, 0); scene.add(m); } }

// ground (wet mud and grass) and the road: asphalt with footpaths and lane dashes that scrolls one row per key press, with a wet sheen
const gtex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#5a5648'; g.fillRect(0, 0, 256, 256);
  const r = rng(5); for (let i = 0; i < 80; i++) { g.fillStyle = ['#4e4a3e', '#66604f', '#4a5a3c'][Math.floor(r() * 3)]; g.fillRect(r() * 256, r() * 256, 6 + r() * 30, 6 + r() * 30); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshLambertMaterial({ map: gtex })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.04, -140); scene.add(ground);
const ttex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), u = 128 / PW; g.fillStyle = '#8a857b'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#383b42'; g.fillRect(2 * u, 0, 3 * LW * u, 128);
  const r = rng(9); for (let i = 0; i < 70; i++) { g.fillStyle = r() < .5 ? '#2e3138' : '#454850'; g.fillRect(2 * u + r() * 3 * LW * u, r() * 128, 3 + r() * 14, 2 + r() * 8); }
  g.fillStyle = '#d8d2c0'; g.fillRect(2 * u - 2, 0, 3, 128); g.fillRect(2 * u + 3 * LW * u - 1, 0, 3, 128); for (const k of [1, 2]) for (let y = 4; y < 128; y += 42) g.fillRect(2 * u + k * LW * u - 1.5, y, 3, 22);
  g.fillStyle = '#c9423a'; for (let y = 0; y < 128; y += 16) { g.fillRect(2 * u - 5, y, 3, 8); g.fillRect(2 * u + 3 * LW * u + 3, y, 3, 8); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 400 / (2 * ROW)); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const track = new THREE.Mesh(new THREE.PlaneGeometry(PW, 400), new THREE.MeshPhongMaterial({ map: ttex, shininess: 110, specular: '#9aa6b8' })); track.rotation.x = -Math.PI / 2; track.position.set(0, 0, -140); scene.add(track);

// the city: one tile of towers, apartments, shopfronts, trees, lamps, umbrellas, hoardings, the elevated metro and the underpass. Three copies wrap as the bike moves on.
const big = new Vox(), det = new Vox(), CB = 2, CD = .8;
const TOWER = ['#5f7f9a', '#4a6d86', '#8aa0b4', '#6b7d8c', '#7a8c9a'], PASTEL = ['#d9a38c', '#cfc3a0', '#b9c9b0', '#e0b0a0', '#c7b2d0', '#e3c98a'];
function tower(ox, oz, w, d, h, base) {
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) for (let y = 0; y < h; y++) { const edge = x === 0 || z === 0 || x === w - 1 || z === d - 1; let c = base;
    if (edge && y > 1 && y % 2 === 1 && (x + z) % 2 === 0) c = hsh(ox + x, y, oz + z) < .22 ? '#ffd98a' : '#a9c8de'; big.set(ox + x, y, oz + z, c); }
  big.box(ox + 1, h, oz + 1, ox + w - 1, h + 1, oz + d - 1, '#5a6672').box(ox + Math.floor(w / 2), h + 1, oz + Math.floor(d / 2), ox + Math.floor(w / 2) + 1, h + 5, oz + Math.floor(d / 2) + 1, '#9aa2aa').set(ox + Math.floor(w / 2), h + 5, oz + Math.floor(d / 2), '#ff3030');
}
function apartment(ox, oz, w, d, h, c, face) {
  det.box(ox, 0, oz, ox + w, h, oz + d, c); const fx = face > 0 ? ox + w : ox - 1;
  for (let y = 3; y < h - 1; y += 4) { det.box(ox, y, oz, ox + w, y + 1, oz + d, '#b0a898'); for (let z = oz + 1; z < oz + d - 2; z += 3) { det.box(fx, y, z, fx + 1, y + 1, z + 2, '#8a8478'); det.box(face > 0 ? ox + w - 1 : ox, y + 1, z, face > 0 ? ox + w : ox + 1, y + 3, z + 2, hsh(ox, y, z) < .3 ? '#ffd98a' : '#3a4650'); } }
  det.box(ox + 1, h, oz + 1, ox + 4, h + 3, oz + 4, '#2f6fb0'); det.box(ox + w - 5, h, oz + d - 5, ox + w - 2, h + 3, oz + d - 2, '#2f6fb0');
}
function shop(ox, oz, w, d, face) {
  const c = PASTEL[Math.floor(R() * 6)], aw = ['#d9302a', '#2b6fb8', '#e8a21a', '#2f8f4a', '#8a3a9a'][Math.floor(R() * 5)], fx = face > 0 ? ox + w - 1 : ox;
  det.box(ox, 0, oz, ox + w, 6, oz + d, c); det.box(fx, 1, oz + 1, fx + 1, 4, oz + d - 1, '#2a2f38'); det.box(face > 0 ? ox + w : ox - 2, 4, oz, face > 0 ? ox + w + 2 : ox, 5, oz + d, aw); det.box(ox, 6, oz, ox + w, 7, oz + d, '#7a766c');
  det.box(face > 0 ? ox + w - 1 : ox, 5, oz + 1, face > 0 ? ox + w : ox + 1, 6, oz + d - 1, aw);
}
function blob(v, cx, cy, cz, rx, ry, rz, c) { for (let x = -rx; x <= rx; x++) for (let y = -ry; y <= ry; y++) for (let z = -rz; z <= rz; z++) if ((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2 <= 1) v.set(cx + x, cy + y, cz + z, c); }
function tree(x, z) { const h = 7 + Math.floor(R() * 4); det.box(x, 0, z, x + 1, h, z + 1, '#5a4430'); blob(det, x, h + 2, z, 4, 3, 4, ['#3d6b3a', '#4a7a42', '#2f5a34'][Math.floor(R() * 3)]); blob(det, x + 2, h + 1, z - 1, 3, 2, 3, '#4a7a42'); }
function lamp(x, z) { det.box(x, 0, z, x + 1, 12, z + 1, '#2a2a30').box(x - 3, 12, z, x + 1, 13, z + 1, '#2a2a30').box(x - 3, 11, z - 1, x - 1, 12, z + 2, '#ffcf80'); }
function umbrella(x, z) { const c = ['#d9302a', '#f2c230', '#2b6fb8', '#e86aa8', '#2f9f5a', '#8a3a9a'][Math.floor(R() * 6)]; det.box(x, 0, z, x + 1, 4, z + 1, '#2a2a33'); det.box(x - 2, 5, z - 2, x + 3, 6, z + 3, c); det.box(x - 1, 6, z - 1, x + 2, 7, z + 2, c); }
for (let side of [-1, 1]) {
  for (let z = -4; z > -SEG; z -= 16) { const sx = side * 9.5 / CD; if (R() < .8) tree(Math.round(sx), Math.round((z - R() * 6) / CD)); if (R() < .85) lamp(Math.round(side * 8.4 / CD), Math.round((z - 8) / CD)); if (R() < .6) umbrella(Math.round((side * 8.9) / CD), Math.round((z - 3 - R() * 10) / CD)); }
  for (let z = -6; z > -SEG + 10; z -= 14 + Math.floor(R() * 6)) { const w = 7 + Math.floor(R() * 3), d = 9 + Math.floor(R() * 4); shop(Math.round(side * 14.5 / CD) - (side < 0 ? w : 0), Math.round(z / CD), w, d, side < 0 ? 1 : -1); }
}
for (let z = -8; z > -SEG + 14; z -= 40) apartment(Math.round(-19 / CD) - 12, Math.round(z / CD), 12, 12, 20 + Math.floor(R() * 8), PASTEL[Math.floor(R() * 6)], 1);
for (let z = -4; z > -SEG + 16; z -= 38) tower(Math.round(-34 / CB), Math.round((z - R() * 8) / CB), 7 + Math.floor(R() * 3), 7, 22 + Math.floor(R() * 20), TOWER[Math.floor(R() * 5)]);
for (let z = -10; z > -SEG + 16; z -= 34) tower(Math.round(32 / CB), Math.round((z - R() * 8) / CB), 7 + Math.floor(R() * 3), 7, 24 + Math.floor(R() * 24), TOWER[Math.floor(R() * 5)]);
for (let z = -20; z > -SEG + 16; z -= 56) apartment(Math.round(30 / CD), Math.round(z / CD), 12, 12, 16 + Math.floor(R() * 8), PASTEL[Math.floor(R() * 6)], -1);
const bigG = big.geometry(); bigG.scale(CB, CB, CB); const detG = det.geometry(); detG.scale(CD, CD, CD);
const cityMat = new THREE.MeshLambertMaterial({ vertexColors: true }), flat = (c, o = 1) => new THREE.MeshLambertMaterial({ color: c, transparent: o < 1, opacity: o });
const sign = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 48; const g = c.getContext('2d'); g.fillStyle = '#1f4f9a'; g.fillRect(0, 0, 256, 48); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(3, 3, 250, 42); g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('PANATHUR UNDERPASS', 128, 31); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const hoardG = [0, 1, 2].map(k => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'), p = [['#f2c230', '#d9302a'], ['#2b6fb8', '#ffffff'], ['#2f9f5a', '#f2c230']][k]; g.fillStyle = p[0]; g.fillRect(0, 0, 128, 64); g.fillStyle = p[1]; g.fillRect(0, 40, 128, 24); g.beginPath(); g.arc(34, 22, 14, 0, 6.3); g.fill(); g.fillRect(60, 12, 56, 8); g.fillRect(60, 26, 40, 6); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map: t }); });
const girderM = new THREE.MeshLambertMaterial({ color: '#b9b5c8' }), stripeM = new THREE.MeshLambertMaterial({ color: '#7a3fa0' }), pillarM = new THREE.MeshLambertMaterial({ color: '#a8a4b4' });
const wallM = flat('#8c8a84'), ribM = flat('#4a4a52'), lightM = new THREE.MeshBasicMaterial({ color: '#ffb04a' }), roofM = new THREE.MeshBasicMaterial({ color: '#3a3a40', transparent: true, opacity: .2, depthWrite: false }), darkM = new THREE.MeshBasicMaterial({ color: '#0e0e16', transparent: true, opacity: .38, depthWrite: false });
const tiles = [0, 1, 2].map(() => {
  const g = new THREE.Group(); g.add(new THREE.Mesh(bigG, cityMat), new THREE.Mesh(detG, cityMat));
  const gird = new THREE.Mesh(new THREE.BoxGeometry(6, 2.2, SEG), girderM); gird.position.set(21, 15, -SEG / 2); g.add(gird); const st = new THREE.Mesh(new THREE.BoxGeometry(6.2, .5, SEG), stripeM); st.position.set(21, 13.8, -SEG / 2); g.add(st);
  const par = new THREE.Mesh(new THREE.BoxGeometry(.4, 1, SEG), girderM); par.position.set(18.2, 16.6, -SEG / 2); g.add(par); const par2 = par.clone(); par2.position.x = 23.8; g.add(par2);
  const pil = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 15, 2), pillarM, 8), mm = new THREE.Matrix4(); for (let i = 0; i < 8; i++) { mm.makeTranslation(21, 7.5, -10 - i * 20); pil.setMatrixAt(i, mm); } g.add(pil);
  for (let k = 0; k < 3; k++) { const h = new THREE.Mesh(new THREE.PlaneGeometry(11, 5.5), hoardG[k]); h.position.set(k % 2 ? -14.5 : 14.5, 9.5, -22 - k * 50); h.rotation.y = k % 2 ? Math.PI / 2.4 : -Math.PI / 2.4; g.add(h); const pole = new THREE.Mesh(new THREE.BoxGeometry(.5, 7, .5), girderM); pole.position.set(h.position.x, 3.5, h.position.z); g.add(pole); }
  // the underpass: low walls, a see-through roof with ribs and orange lights, a darker floor and a sign
  const T0 = -100, TL = 30, tz = T0 + TL / 2;
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.5, TL), wallM); w.position.set(sx * 8.3, 2.75, tz); g.add(w); const ln = new THREE.Mesh(new THREE.BoxGeometry(.3, .4, TL), lightM); ln.position.set(sx * 5, 6.2, tz); g.add(ln); }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(18, .8, TL), roofM); roof.position.set(0, 7, tz); g.add(roof);
  const ribs = new THREE.InstancedMesh(new THREE.BoxGeometry(18, .6, .7), ribM, 7); for (let i = 0; i < 7; i++) { mm.makeTranslation(0, 6.8, T0 + i * 5); ribs.setMatrixAt(i, mm); } g.add(ribs);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(12, TL), darkM); dark.rotation.x = -Math.PI / 2; dark.position.set(0, .06, tz); g.add(dark);
  const head = new THREE.Mesh(new THREE.BoxGeometry(18, 1.4, 1.2), wallM); head.position.set(0, 6.2, T0 + TL); g.add(head); const board = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: sign })); board.position.set(0, 8.2, T0 + TL + .7); g.add(board);
  const bp = [-3.5, 3.5].map(x => { const p = new THREE.Mesh(new THREE.BoxGeometry(.3, 2.4, .3), girderM); p.position.set(x, 7.2, T0 + TL + .4); g.add(p); });
  scene.add(g); return g; });

// the metro train, running along the elevated line
const train = new THREE.Group(); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3, 12), new THREE.MeshLambertMaterial({ color: '#e8e4f0' })); b.position.z = -i * 12.4; train.add(b);
  const band = new THREE.Mesh(new THREE.BoxGeometry(3.5, .7, 12.02), stripeM); band.position.set(0, -.5, -i * 12.4); train.add(band); const win = new THREE.Mesh(new THREE.BoxGeometry(3.52, 1, 11), new THREE.MeshBasicMaterial({ color: '#ffe9b0' })); win.position.set(0, .6, -i * 12.4); train.add(win); }
train.position.set(21, 18.6, 0); scene.add(train);

// voxel builders: your bike, the traffic (autos, cars, bikes, tankers) and the road hazards
const TS = .2, vmat = new THREE.MeshLambertMaterial({ vertexColors: true });
const vm = (v, s = TS) => { const g = v.geometry(); g.scale(s, s, s); return g; };
const CARS = ['#f4f4f4', '#d9302a', '#2b5fa8', '#9aa3ad', '#1c1c20', '#e8a21a', '#2f8f4a', '#8a4a9a'], AUTOB = ['#2f8f4a', '#1d1d1f', '#2b5fa8', '#e8a21a'], BIKEC = ['#d9302a', '#1c1c20', '#2b5fa8', '#9aa3ad', '#e8a21a'], JACK = ['#2a3a6a', '#d9302a', '#2f8f4a', '#f2c230', '#1c1c20'], HELM = ['#f4f4f4', '#d9302a', '#1c1c20', '#f2c230'], BAG = ['#ff7a1a', '#d9302a', '#1c1c20'], TANK = ['#2f6fb0', '#e8e8e8', '#d9a41a', '#1d6a4a'];
const GLASS = '#a9c4d8', TYRE = '#16161a', TAIL = '#ff2a2a';
function carV(c) { const v = new Vox(); v.box(-8, 3, -13, 8, 8, 14, c).box(-6, 8, -5, 6, 13, 9, c).box(-6, 9, -3, -5, 12, 7, GLASS).box(5, 9, -3, 6, 12, 7, GLASS).box(-5, 9, -6, 5, 12, -5, GLASS).box(-5, 9, 9, 5, 12, 10, '#7f98ac');
  for (const x of [-9, 7]) for (const z of [-11, 7]) v.box(x, 0, z, x + 2, 4, z + 4, TYRE); v.box(-8, 5, 14, -5, 7, 15, TAIL).box(5, 5, 14, 8, 7, 15, TAIL).box(-2, 4, 14, 2, 6, 15, '#f2f2e8').box(-8, 5, -14, -5, 6, -13, '#fff3c0').box(5, 5, -14, 8, 6, -13, '#fff3c0'); return vm(v); }
function autoV(c, roof) { const v = new Vox(); v.box(-5, 2, -8, 5, 6, 8, c).box(-4, 5, -10, 4, 7, -8, c).box(-5, 7, -6, 5, 11, 10, roof).box(-4, 7, -7, 4, 10, -6, GLASS).box(-1, 0, -11, 1, 3, -8, TYRE).box(-6, 0, 5, -4, 3, 9, TYRE).box(4, 0, 5, 6, 3, 9, TYRE).box(-3, 4, 8, -1, 6, 9, TAIL).box(1, 4, 8, 3, 6, 9, TAIL).box(-4, 6, 8, 4, 7, 10, '#2a2a30'); return vm(v); }
function bikeV(c, jk, hm, bag) { const v = new Vox(); v.box(-1, 0, -9, 1, 5, -5, TYRE).box(-1, 0, 5, 1, 5, 9, TYRE).box(-1, 4, -6, 1, 8, 6, c).box(-1, 8, 0, 1, 9, 6, '#1a1a1a').box(-2, 5, 0, 2, 9, 3, '#2a3a6a').box(-2, 9, 1, 2, 15, 5, jk).box(-1, 15, 2, 1, 18, 5, hm).box(-3, 11, -3, -2, 13, 3, jk).box(2, 11, -3, 3, 13, 3, jk).box(-1, 5, 9, 1, 6, 10, TAIL);
  if (bag) v.box(-3, 10, 5, 3, 17, 9, bag); return vm(v); }
function tankerV(c, cab) { const v = new Vox(); v.box(-7, 2, -18, 7, 12, -8, cab).box(-6, 8, -19, 6, 11, -18, GLASS).box(-7, 3, -8, 7, 13, 17, c).box(-7, 3, -1, 7, 13, 0, '#2a3a50').box(-7, 3, 8, 7, 13, 9, '#2a3a50').box(-3, 13, 3, 3, 14, 9, '#8a8a90').box(7, 4, 10, 8, 13, 11, '#8a8a90');
  for (const x of [-9, 7]) for (const z of [-15, 1, 11]) v.box(x, 0, z, x + 2, 4, z + 4, TYRE); v.box(-6, 5, 17, -3, 7, 18, TAIL).box(3, 5, 17, 6, 7, 18, TAIL).box(-2, 4, 17, 2, 6, 18, '#f2f2e8'); return vm(v, .22); }
const gcache = new Map(), geo = (k, f) => gcache.get(k) ?? (gcache.set(k, f()), gcache.get(k));
function vehicleGeo(kind, r, l) {
  const t = { car: 'car', log: 'tanker', rock: 'bike', ditch: 'auto' }[kind] ?? ['auto', 'bike', 'car', 'auto'][Math.floor(hsh(r, l, 3) * 4)], h = k => hsh(r, l, k);
  if (t === 'car') { const c = CARS[Math.floor(h(5) * 8)]; return geo('c' + c, () => carV(c)); }
  if (t === 'auto') { const i = Math.floor(h(6) * 4), c = AUTOB[i]; return geo('a' + c, () => autoV(c, i === 1 ? '#f2c230' : i === 3 ? '#1d1d1f' : '#f2c230')); }
  if (t === 'bike') { const a = Math.floor(h(7) * 5), b = Math.floor(h(8) * 5), d = Math.floor(h(9) * 4), e = hsh(r, l, 10) < .4 ? BAG[Math.floor(h(11) * 3)] : null; return geo(`b${a}${b}${d}${e}`, () => bikeV(BIKEC[a], JACK[b], HELM[d], e)); }
  const a = Math.floor(h(12) * 4); return geo('t' + a, () => tankerV(TANK[a], a === 1 ? '#2b5fa8' : '#e8e8e8'));
}
const playerG = (() => { const v = new Vox(); v.box(-1, 0, -9, 1, 5, -5, TYRE).box(-1, 0, 5, 1, 5, 9, TYRE).box(-1, 4, -6, 1, 8, 6, '#d9302a').box(-1, 8, 0, 1, 9, 6, '#1a1a1a').box(-2, 5, 0, 2, 9, 3, '#2a3a6a').box(-3, 9, 0, 3, 16, 6, '#f2c230').box(-2, 16, 1, 2, 19, 6, '#f2c230').box(-1, 16, 1, 1, 18, 2, '#f1c6a0').box(-4, 10, -3, -3, 13, 3, '#f2c230').box(3, 10, -3, 4, 13, 3, '#f2c230').box(-1, 5, 9, 1, 6, 10, TAIL).box(-1, 6, -9, 1, 7, -8, '#fff3c0'); return vm(v, .24); })();
const player = new THREE.Mesh(playerG, vmat); scene.add(player);
const beam = new THREE.Mesh(new THREE.ConeGeometry(2.2, 12, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: .13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.rotation.x = -Math.PI / 2; beam.position.set(0, 1.4, -7.5); player.add(beam);
const potG = new THREE.CircleGeometry(1.5, 22), potRim = new THREE.RingGeometry(1.35, 1.8, 22), mudG = new THREE.CircleGeometry(1.8, 26), rippleG = new THREE.RingGeometry(.85, 1, 24);
const potM = new THREE.MeshBasicMaterial({ color: '#17171b' }), rimM = new THREE.MeshBasicMaterial({ color: '#5a5a60' }), mudM = new THREE.MeshPhongMaterial({ color: '#7d6a52', shininess: 120, specular: '#ccd8e8', transparent: true, opacity: .92 });
function makePuddle(kind) { const g = new THREE.Group(); if (kind === 'pothole') { const a = new THREE.Mesh(potG, potM), b = new THREE.Mesh(potRim, rimM); a.rotation.x = b.rotation.x = -Math.PI / 2; a.position.y = .05; b.position.y = .04; a.scale.set(1.2, 1, 1.5); b.scale.set(1.2, 1, 1.5); g.add(a, b); }
  else { const m = new THREE.Mesh(mudG, mudM); m.rotation.x = -Math.PI / 2; m.position.y = .05; m.scale.set(1.5, 1, 1.15 + R() * .5); g.add(m); }
  g.rip = [0, 1].map(i => { const r = new THREE.Mesh(rippleG, new THREE.MeshBasicMaterial({ color: '#dfe8f2', transparent: true, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.set((R() - .5) * 1.4, .07, (R() - .5) * 1.2); r.userData.ph = R() + i * .5; g.add(r); return r; }); return g; }

// particles: one instanced cube mesh for splashes, exhaust and spray; rain is a separate set of line segments
const N = 2200, pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), N); pm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); pm.frustumCulled = false; scene.add(pm);
const zero = new THREE.Matrix4().makeScale(0, 0, 0), tmpM = new THREE.Matrix4(), tmpC = new THREE.Color(); for (let i = 0; i < N; i++) { pm.setMatrixAt(i, zero); pm.setColorAt(i, tmpC.set('#fff')); }
const P = Array.from({ length: N }, () => ({ a: false, t: 0, T: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, s0: 1, s1: 0, c0: C('#fff'), c1: C('#000'), shrink: true })); let pi = 0;
const MUD0 = C('#9a8460'), MUD1 = C('#5a4a38'), WATER = C('#dfe8f2'), GREY0 = C('#9a9a9a'), GREY1 = C('#4a4a4a'), SPARK = C('#fff0a0');
function emit(o) { const p = P[pi]; pi = (pi + 1) % N; p.a = true; p.t = 0; p.vx = p.vy = p.vz = 0; p.g = 0; p.drag = 0; p.shrink = true; Object.assign(p, o); }
const rv = () => { const a = R() * 6.283, b = Math.acos(2 * R() - 1); return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; };
let shake = 0;
function splash(x, z, size = 1) { for (let i = 0, n = Math.round(34 * size); i < n; i++) { const a = R() * 6.283, sp = (2 + R() * 5) * size; emit({ x, y: .2, z, vx: Math.cos(a) * sp, vy: 3 + R() * 5 * size, vz: Math.sin(a) * sp - 1, g: 16, drag: .4, T: .7 + R() * .5, s0: .22 + R() * .2, s1: .12, c0: R() < .55 ? MUD0 : WATER, c1: MUD1, shrink: false }); } shake = Math.max(shake, .25 * size); }
function bump(x, z, size = 1) { for (let i = 0, n = Math.round(24 * size); i < n; i++) { const [dx, dy, dz] = rv(), sp = 4 + R() * 7; emit({ x, y: 1.2, z, vx: dx * sp, vy: Math.abs(dy) * sp + 2, vz: dz * sp, g: 14, drag: 1, T: .6 + R() * .4, s0: .25, s1: .08, c0: SPARK, c1: C('#ff9a2a'), shrink: true }); } for (let i = 0; i < 10; i++) emit({ x, y: 1.2, z, vx: (R() - .5) * 5, vy: 1 + R() * 2, vz: (R() - .5) * 5, drag: 2, T: .9, s0: .5, s1: 1.4, c0: GREY0, c1: GREY1 }); shake = Math.max(shake, .8 * size); }

// rain: streaks falling in a box around the bike
const RN = 1000, rainPos = new Float32Array(RN * 6), rx = new Float32Array(RN), ry = new Float32Array(RN), rz = new Float32Array(RN);
for (let i = 0; i < RN; i++) { rx[i] = (R() - .5) * 56; ry[i] = R() * 28; rz[i] = 12 - R() * 100; }
const rainG = new THREE.BufferGeometry(); rainG.setAttribute('position', new THREE.BufferAttribute(rainPos, 3)); const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: '#d4e2f0', transparent: true, opacity: .5 })); rain.frustumCulled = false; scene.add(rain);

let steps = []; const listeners = [], contact = ev => listeners.forEach(fn => fn(ev)), later = [];
const S = { index: 0, P: 0, vP: 0, lane: 1, x: 0, vx: 0, look: 3, dmg: 0, tun: 0, fit: { W: 390, H: 844, KH: 200 } };
const laneX = l => (l - 1) * LW, objs = new Map();
const lockTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = '#ffd23f'; g.lineWidth = 4; for (const [x, y, dx, dy] of [[6, 6, 1, 1], [58, 6, -1, 1], [6, 58, 1, -1], [58, 58, -1, -1]]) { g.beginPath(); g.moveTo(x + dx * 16, y); g.lineTo(x, y); g.lineTo(x, y + dy * 16); g.stroke(); } return new THREE.CanvasTexture(c); })();
const locks = Array.from({ length: 3 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lockTex, depthTest: false, transparent: true })); s.renderOrder = 10; s.visible = false; scene.add(s); return s; });

function ensureRow(r) {
  if (r < 0 || r >= steps.length || objs.has(r)) return; const st = steps[r], list = [];
  for (let l = 0; l < 3; l++) { if (l === st.clear) continue; const k = st.haz[l];
    if (k && HARD.includes(k)) { const m = new THREE.Mesh(vehicleGeo(k, r, l), vmat); m.rotation.y = (hsh(r, l, 20) - .5) * .06; scene.add(m); list.push({ mesh: m, lane: l, x: laneX(l), kind: k, veh: true, kick: null, ph: R() * 6 }); }
    else { const m = makePuddle(k === 'pothole' ? 'pothole' : 'mud'); scene.add(m); list.push({ mesh: m, lane: l, x: laneX(l), kind: k, veh: false, kick: null, ph: R() * 6 }); } }
  objs.set(r, list);
}
function dropRow(r) { for (const o of objs.get(r) ?? []) scene.remove(o.mesh); objs.delete(r); }
const rowZ = r => -ROW * (r + 1 - S.P);
function clearObjs() { for (const r of [...objs.keys()]) dropRow(r); }
function stream() { for (let r = Math.max(0, S.index - 3); r <= S.index + 7; r++) ensureRow(r); for (const r of [...objs.keys()]) if (r < S.index - 3 || r > S.index + 8) dropRow(r); }

const api = {
  scene, camera: cam, defaultWeather: [], get lanes() { return 3; }, get rowLength() { return ROW; },
  setRows(rows) { steps = rows.map(row => ({ clear: row.clear, haz: row.haz })); clearObjs(); stream(); },
  layout(W, H, KH) { S.fit = { W, H, KH }; const RH = H - KH; renderer.setSize(W, RH, false); canvas.style.width = W + 'px'; canvas.style.height = RH + 'px'; cam.aspect = W / RH; cam.fov = cam.aspect < 1 ? 66 : 50; cam.updateProjectionMatrix(); },
  drive({ index, lane, clearLane, kind = null, outcome = 'clear' }) {
    const r = index - 1, st = steps[r]; if (!st) return; S.index = index; const ok = outcome === 'clear', hard = outcome === 'hard'; S.lane = clamp(lane, 0, 2);
    if (!ok) { const o = objs.get(r)?.find(o => o.lane === lane);
      if (hard) { if (o) o.kick = { vx: (R() - .5) * 14, vy: 5, t: 0, rz: (R() - .5) * 5 }; later.push({ t: .2, fn: () => { bump(laneX(lane), -1, 1); S.dmg = 1; } }); later.push({ t: .42, fn: () => { S.lane = clamp(clearLane ?? st.clear, 0, 2); } }); }
      else later.push({ t: .2, fn: () => { splash(laneX(lane), -.5, 1.1); S.dmg = .5; } }); contact({ kind, hard, strength: hard ? 1.2 : .5 }); }
    stream();
  },
  teleport(index, lane) { S.index = index; S.P = index; S.vP = 0; S.lane = clamp(lane, 0, 2); S.x = laneX(S.lane); S.vx = 0; clearObjs(); stream(); },
  onContact(fn) { listeners.push(fn); },
  setPixelRatio(r) { renderer.setPixelRatio(r); },
  stats() { return { ...renderer.info.render, rows: objs.size }; },
  update(now = performance.now()) {
    const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now; if (!steps.length) return;
    for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) { later[i].fn(); later.splice(i, 1); } }
    S.vP += ((S.index - S.P) * 60 - S.vP * 2 * Math.sqrt(60)) * dt; S.P += S.vP * dt;
    S.vx += ((laneX(S.lane) - S.x) * 70 - S.vx * 2 * Math.sqrt(70)) * dt; S.x += S.vx * dt; stream();
    // your bike: leans into lane changes, bobs on the wet road
    player.position.set(S.x, Math.sin(t * 24) * .012 * (1 + S.dmg * 3), 0); player.rotation.z = -S.vx * .028; player.rotation.x = clamp(S.vP * .004, -.05, .05); player.rotation.y = -S.vx * .012;
    S.dmg = Math.max(0, S.dmg - dt * .35); const moving = Math.abs(S.vP) > .6 || Math.abs(S.vx) > .4;
    if (moving && R() < dt * 90) emit({ x: S.x + (R() - .5) * .5, y: .1, z: 1.8, vx: (R() - .5) * 2, vy: 1.5 + R() * 2, vz: 1 + R() * 3, g: 6, T: .5, s0: .16, s1: .08, c0: WATER, c1: WATER, shrink: false });
    // the city scrolls one row per press; tiles wrap
    const off = S.P * ROW; ttex.offset.y = off / (2 * ROW); tiles.forEach((m, i) => { m.position.z = ((i * SEG + off) % (3 * SEG)) - 2 * SEG + SEG; });
    let tun = 0; for (const m of tiles) { const z = m.position.z; if (z > 70 && z < 100) tun = 1; } S.tun += (tun - S.tun) * damp(4, dt);
    train.position.z = ((t * 16) % 420) - 330;
    // row objects: vehicles idle (bikes weave, exhaust puffs), puddles ripple
    for (const [r, list] of objs) { const dz = rowZ(r); for (const o of list) { const m = o.mesh;
      if (o.veh) { m.visible = dz < 3; if (o.kick) { o.kick.t += dt; o.kick.vy -= 24 * dt; o.x += o.kick.vx * dt; m.position.set(o.x, Math.max(0, (m.position.y || 0) + o.kick.vy * dt), dz); m.rotation.z += o.kick.rz * dt; }
        else { const wob = Math.sin(t * 1.3 + o.ph) * .12; m.position.set(o.x + wob, 0, dz); if (R() < dt * 3) emit({ x: o.x + wob + (R() - .5), y: .4, z: dz + 2.2, vx: (R() - .5) * .4, vy: .8, vz: .5 + R() * .5, drag: .5, T: 1.1, s0: .25, s1: .8, c0: GREY0, c1: GREY1 }); } }
      else { m.visible = dz < 3; m.position.set(o.x, 0, dz); for (const rp of m.rip) { const u = (t * .7 + rp.userData.ph) % 1; rp.scale.setScalar(.2 + u * 1.3); rp.material.opacity = .55 * (1 - u); } } } }
    // particles
    for (let i = 0; i < N; i++) { const p = P[i]; if (!p.a) continue; p.t += dt; if (p.t >= p.T) { p.a = false; pm.setMatrixAt(i, zero); continue; }
      const k = p.t / p.T; p.vy -= p.g * dt; if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; p.vz *= f; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05 && p.g) { p.y = .05; p.vy = 0; p.vx *= .6; p.vz *= .6; }
      let s = p.s0 + (p.s1 - p.s0) * k; if (p.shrink) s *= 1 - k * k * k; tmpM.makeScale(s, s, s); tmpM.setPosition(p.x, p.y, p.z); pm.setMatrixAt(i, tmpM); tmpC.copy(p.c0).lerp(p.c1, k); pm.setColorAt(i, tmpC); }
    pm.instanceMatrix.needsUpdate = true; pm.instanceColor.needsUpdate = true;
    // rain
    for (let i = 0; i < RN; i++) { ry[i] -= 38 * dt; rz[i] += 2 * dt; if (ry[i] < 0) { ry[i] = 26 + R() * 4; rx[i] = (R() - .5) * 56 + S.x * .4; rz[i] = 12 - R() * 100; } const o = i * 6; rainPos[o] = rx[i]; rainPos[o + 1] = ry[i]; rainPos[o + 2] = rz[i]; rainPos[o + 3] = rx[i] - .12; rainPos[o + 4] = ry[i] + 1.5; rainPos[o + 5] = rz[i] - .3; }
    rainG.attributes.position.needsUpdate = true;
    shake = Math.max(0, shake - dt * 1.6);
    // lock-on brackets on the clear lane of the next steps
    locks.forEach((s, k) => { const stp = steps[S.index + k]; s.visible = !!stp && k < S.look; if (!s.visible) return; s.position.set(laneX(stp.clear), 1.3, rowZ(S.index + k)); s.scale.setScalar(k ? 3 : 4); s.material.opacity = k ? .6 : 1; });
    const asp = cam.aspect, sh = shake * .5; cam.position.set(S.x * .5 + (R() - .5) * sh, (asp < 1 ? 8.6 : 6.8) - S.tun * 3, (asp < 1 ? 14 : 17) + (R() - .5) * sh); cam.lookAt(S.x * .3, 1.6 - S.tun * .6, -22);
  },
  render() { renderer.render(scene, cam); },
  dispose() { renderer.dispose(); },
};
let last = performance.now();
return api;
}
