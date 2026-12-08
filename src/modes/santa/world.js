// The Santa sleigh: Santa flies over a snowy village at night. Rows from the engine are read with FIVE lanes, like the tank skin: lanes 0, 2, 4 are the three
// white keys (fly: a move step with one clear lane, clouds, storms and balloons in the others) and lanes 1, 3 are the two black keys (gift: a drop step, left or
// right, into the chimney of the house on that flank). A wrong key flies into a cloud, or the house throws a lump of coal back at the sleigh.
// Same world API as the road, stage and tank worlds, so the shared rows mode drives it. One press is one step; nothing scrolls on its own.
import * as THREE from 'three';
import { registerSkin } from '../../engine/skins.js';
import { HARD } from '../../lane/engine.js';
import { Vox } from '../../lib/vox.js';

registerSkin({ id: 'santa', label: 'Santa', weather: [] });

const LW = 5, HW = 7.5, ROW = 22, SEG = 120;
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), damp = (k, dt) => 1 - Math.exp(-k * dt), C = s => new THREE.Color(s);

export function createSantaWorld(canvas, { seed = 7 } = {}) {
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#4a5f9e', 70, 260);
const cam = new THREE.PerspectiveCamera(52, 1, .5, 700);
scene.add(new THREE.HemisphereLight('#c4d2ff', '#6a78b0', 2.4)); const sun = new THREE.DirectionalLight('#e8efff', 1.9); sun.position.set(-25, 35, 12); scene.add(sun);
const flashL = new THREE.PointLight('#ffd070', 0, 110, 1.4); scene.add(flashL);
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = rng(seed * 17 + 11), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), damp = (k, dt) => 1 - Math.exp(-k * dt), C = s => new THREE.Color(s);
const LW = 5, HW = 7.5, ROW = 22, SEG = 120;

// sky: a deep blue Christmas night with stars, a big moon, aurora ribbons and far snowy mountains
{ const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#12205a'); gr.addColorStop(.45, '#2a428c'); gr.addColorStop(.78, '#4d6cb8'); gr.addColorStop(1, '#8aa4e0'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.add(new THREE.Mesh(new THREE.SphereGeometry(420, 16, 12), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false })));
  const sp = []; for (let i = 0; i < 1500; i++) { const a = R() * 6.283, y = R() * .95 + .02, r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 400, y * 400, Math.sin(a) * r * 400); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 2.6, sizeAttenuation: false, fog: false })));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(46, 36), new THREE.MeshBasicMaterial({ color: '#fff4d6', fog: false })); moon.position.set(-45, 50, -360); moon.lookAt(0, 30, 0); scene.add(moon);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(100, 32), new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: .22, fog: false, depthWrite: false })); halo.position.copy(moon.position).multiplyScalar(1.01); halo.lookAt(0, 30, 0); scene.add(halo);
  for (const [x, y, z, col] of [[-50, 125, -300, '#46f0a0'], [90, 140, -320, '#7a6cff']]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(240, 55), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .13, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.z = -.12; scene.add(m); }
  for (let i = 0; i < 9; i++) { const h = 28 + R() * 34, m = new THREE.Mesh(new THREE.ConeGeometry(50 + R() * 40, h, 5), new THREE.MeshLambertMaterial({ color: ['#aebfe0', '#9fb2d8', '#c4d2ee'][i % 3], flatShading: true })); m.position.set(-300 + i * 75 + R() * 30, h / 2 - 8, -290 - R() * 40); scene.add(m); } }
const beams = [];

// ground (snow) and the frozen path under the flight lanes (the path texture scrolls one row per key press)
const gtex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#dce6f8'; g.fillRect(0, 0, 256, 256);
  const r = rng(5); for (let i = 0; i < 70; i++) { g.fillStyle = ['#cddaf0', '#eaf1ff', '#c4d2ec'][Math.floor(r() * 3)]; g.fillRect(r() * 256, r() * 256, 6 + r() * 26, 6 + r() * 26); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshLambertMaterial({ map: gtex })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.03, -120); scene.add(ground);
const PW = 3 * LW + 2, ttex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), u = 128 / PW; g.fillStyle = '#dce6f8'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#8aa0d0'; g.fillRect(u, 0, 3 * LW * u, 128);
  const r = rng(9); for (let i = 0; i < 40; i++) { g.fillStyle = r() < .5 ? '#7c92c4' : '#9ab0dc'; g.fillRect(u + r() * 3 * LW * u, r() * 128, 3 + r() * 10, 2 + r() * 6); }
  g.fillStyle = '#ffffff'; g.fillRect(u - 2, 0, 3, 128); g.fillRect(u + 3 * LW * u - 1, 0, 3, 128); g.fillStyle = '#e8f0ff'; for (const k of [1, 2]) for (let y = 4; y < 128; y += 64) g.fillRect(u + k * LW * u - 1.5, y, 3, 40);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 400 / (2 * ROW)); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const track = new THREE.Mesh(new THREE.PlaneGeometry(PW, 400), new THREE.MeshLambertMaterial({ map: ttex })); track.rotation.x = -Math.PI / 2; track.position.set(0, 0, -140); scene.add(track);

// the village: snow-roofed log houses with lit windows and smoking chimneys, pines, lit Christmas trees, lamps and snowmen. One voxel tile, three copies that wrap as the sleigh flies.
const CELL = .8, cityV = new Vox(), fires = [], smokes = [];
const WALLS = [['#9a5a3a', '#82492e'], ['#b0703f', '#945a30'], ['#7a4a34', '#643a28'], ['#a8643a', '#8a4e2c']];
function houseVox(v, ox, oz, w, d, h, o = {}) {
  const [wall, wall2] = o.wall ?? WALLS[0], lit = !!o.lit, face = o.face ?? 1, fx = face > 0 ? ox + w - 1 : ox;
  v.box(ox, 0, oz, ox + w, h, oz + d, wall); for (let y = 1; y < h; y += 2) v.box(ox, y, oz, ox + w, y + 1, oz + d, wall2);
  v.box(fx, 2, oz + 1, fx + 1, Math.min(h - 1, 5), oz + 3, lit ? '#ffd36b' : '#27315a'); v.box(fx, 2, oz + d - 3, fx + 1, Math.min(h - 1, 5), oz + d - 1, lit ? '#ffd36b' : '#27315a'); v.box(fx, 0, oz + Math.floor(d / 2) - 1, fx + 1, 3, oz + Math.floor(d / 2) + 1, '#4a2c1a');
  const L = Math.ceil(w / 2); for (let y = 0; y < L; y++) { const x0 = ox - 1 + y, x1 = ox + w + 1 - y; if (x1 <= x0) break; v.box(x0, h + y, oz - 1, x1, h + y + 1, oz + d + 1, y === 0 ? '#6a3a2a' : (y % 2 ? '#f4f8ff' : '#e4ecfa')); }
  const cx = face > 0 ? ox + w - 3 : ox, cz = oz + Math.floor(d / 2) - 1, top = h + 6;
  v.box(cx, h, cz, cx + 3, top, cz + 3, '#9a4a3a').box(cx, top, cz, cx + 3, top + 1, cz + 3, '#f4f8ff').set(cx + 1, top, cz + 1, lit ? '#ffb02e' : '#15121a');
  return [cx + 1.5, top + 1, cz + 1.5];
}
function pine(v, x0, z0, L, xmas) {
  v.box(x0, 0, z0, x0 + 1, 2, z0 + 1, '#5a3a22'); let y = 2;
  for (let i = 0; i < L; i++) { const r = L - i; v.box(x0 - r, y, z0 - r, x0 + r + 1, y + 1, z0 + r + 1, i % 2 ? '#2a6e48' : '#1f5a3a'); v.box(x0 - r + 1, y + 1, z0 - r + 1, x0 + r, y + 2, z0 + r, '#eef4ff');
    if (xmas) for (let k = 0; k < 3; k++) { const a = Math.floor(R() * 4 * r), e = a % (2 * r + 1) - r, side = Math.floor(a / (2 * r + 1)) % 4; const px = side < 2 ? e : (side === 2 ? -r : r), pz = side < 2 ? (side ? r : -r) : e; v.set(x0 + px, y, z0 + pz, ['#ff4a4a', '#ffd23f', '#4aa8ff', '#ff9ad0'][Math.floor(R() * 4)]); }
    y += 2; }
  v.box(x0, y, z0, x0 + 1, y + 2, z0 + 1, xmas ? '#ffd23f' : '#1f5a3a');
}
function snowman(v, x0, z0) { v.box(x0, 0, z0, x0 + 5, 5, z0 + 5, '#f4f8ff').box(x0 + 1, 5, z0 + 1, x0 + 4, 8, z0 + 4, '#f4f8ff').box(x0 + 1, 8, z0 + 1, x0 + 4, 11, z0 + 4, '#f4f8ff').box(x0 + 2, 9, z0 - 1, x0 + 3, 10, z0 + 1, '#ff8a2a').box(x0 + 1, 11, z0 + 1, x0 + 4, 13, z0 + 4, '#222'); }
function lamp(v, x, z) { v.box(x, 0, z, x + 1, 7, z + 1, '#2a2a33').box(x - 1, 7, z - 1, x + 2, 9, z + 2, '#ffd36b').box(x - 1, 9, z - 1, x + 2, 10, z + 2, '#f4f8ff'); }
for (let b = 0; b < 16; b++) { const side = b % 2 ? 1 : -1, z = -(R() * (SEG - 16)) - 8, x = side * (17 + R() * 30), r = R(), ox = Math.round(x / CELL), oz = Math.round(z / CELL);
  if (r < .55) { const w = 8 + Math.floor(R() * 5), d = 8 + Math.floor(R() * 3), h = 5 + Math.floor(R() * 3), ch = houseVox(cityV, ox, oz, w, d, h, { wall: WALLS[Math.floor(R() * 4)], lit: R() < .7, face: side < 0 ? 1 : -1 }); smokes.push([ch[0] * CELL, ch[1] * CELL, ch[2] * CELL]); }
  else if (r < .68) pine(cityV, ox, oz, 5, true); else if (r < .74) snowman(cityV, ox, oz); else { pine(cityV, ox, oz, 3 + Math.floor(R() * 2)); pine(cityV, ox + 4, oz + 3, 3); } }
for (let i = 0; i < 24; i++) { const side = R() < .5 ? -1 : 1; pine(cityV, Math.round(side * (14 + R() * 42) / CELL), Math.round(-(R() * SEG) / CELL), 2 + Math.floor(R() * 3)); }
for (let z = -6; z > -SEG; z -= 24) { lamp(cityV, Math.round(-17 / CELL), Math.round(z / CELL)); lamp(cityV, Math.round(17 / CELL), Math.round((z - 7) / CELL)); }
const cityG = cityV.geometry(); cityG.scale(CELL, CELL, CELL); const cityMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const tiles = [0, 1, 2].map(() => { const m = new THREE.Mesh(cityG, cityMat); scene.add(m); return m; });

// clouds: soft rounded voxel cloud banks, low under the flight path and fading out near the camera so they never block the view
const cloudV = new Vox(), CC = 1.3;
const SHADE = ['#ffffff', '#f6f8ff', '#e8eefc', '#d8e2f6'];
function blob(v, cx, cy, cz, rx, ry, rz, shade = 0) { for (let x = -rx; x <= rx; x++) for (let y = -ry; y <= ry; y++) for (let z = -rz; z <= rz; z++) { if ((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2 > 1 || y < -ry * .45) continue; v.set(cx + x, cy + y, cz + z, SHADE[Math.min(3, shade + (y < -ry * .1 ? 1 : 0) + (y < -ry * .3 ? 1 : 0))]); } }
function cloud(x, z, y) { const ox = Math.round(x / CC), oz = Math.round(z / CC), oy = Math.round(y / CC), n = 3 + Math.floor(R() * 2); for (let i = 0; i < n; i++) blob(cloudV, ox + Math.round((i - n / 2) * 4 + (R() - .5) * 3), oy + Math.round(R() * 2), oz + Math.round((R() - .5) * 4), 4 + Math.floor(R() * 3), 2 + Math.floor(R() * 2), 3 + Math.floor(R() * 2)); }
for (let i = 0; i < 14; i++) cloud((R() < .5 ? -1 : 1) * (9 + R() * 45), -R() * SEG, 5 + R() * 6);
const cloudG = cloudV.geometry(); cloudG.scale(CC, CC, CC);
const cloudMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .16, depthWrite: false, emissive: '#7f90c0', emissiveIntensity: .5 });
cloudMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a *= smoothstep(34.0, 80.0, length(vViewPosition));'); };
const puffMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .7, depthWrite: false, emissive: '#8090c8', emissiveIntensity: .55 });
const cloudTiles = [0, 1, 2].map(() => { const m = new THREE.Mesh(cloudG, cloudMat); m.renderOrder = 2; scene.add(m); return m; });

// voxel builders: the sleigh with Santa and four reindeer, the target houses (dark and lit), and the things in the way
const TS = .3, TSL = .24, ALT = 19, TSH = .4, vmat = new THREE.MeshLambertMaterial({ vertexColors: true });
const vm = (v, s = TS) => { const g = v.geometry(); g.scale(s, s, s); return new THREE.Mesh(g, vmat); };
function buildDeer(nose) {
  const g = new THREE.Group(), c = '#8a5a3a', c2 = '#6a4228', ant = '#e0cfa0';
  g.add(vm(new Vox().box(-2, 3, -4, 2, 7, 5, c).box(-1, 3, -3, 1, 4, 3, '#d9c4a0').box(-1, 7, -6, 1, 10, -3, c).box(-1, 9, -9, 1, 12, -5, c).box(-1, 9, -10, 1, 11, -9, c2).box(0, 10, -11, 1, 11, -10, nose ? '#ff2a2a' : '#1a1210')
    .box(-2, 12, -7, -1, 13, -6, c).box(1, 12, -7, 2, 13, -6, c).box(-2, 12, -8, -1, 16, -7, ant).box(-3, 15, -8, -2, 18, -7, ant).box(1, 12, -8, 2, 16, -7, ant).box(2, 15, -8, 3, 18, -7, ant)
    .box(-1, 6, 5, 1, 8, 7, '#f4f8ff').box(-2, 5, -1, 2, 7, 0, '#d9302a').box(0, 4, -1, 1, 5, 0, '#ffd23f'), TSL));
  const leg = z => { const m = vm(new Vox().box(-2, -5, -1, -1, 0, 0, c2).box(1, -5, -1, 2, 0, 0, c2), TSL); m.position.set(0, 3 * TSL, z * TSL); g.add(m); return m; };
  g.legF = leg(-3); g.legB = leg(3);
  if (nose) { const n = new THREE.Mesh(new THREE.SphereGeometry(.24, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff3030' })); n.position.set(.12, 10.5 * TSL, -11.4 * TSL); g.add(n); g.glow = n; }
  g.scale.setScalar(.75); return g;
}
function buildSleigh() {
  const root = new THREE.Group(), v = new Vox();
  v.box(-5, 0, -9, -4, 1, 10, '#d4a93a').box(4, 0, -9, 5, 1, 10, '#d4a93a').box(-5, 1, -11, -4, 3, -9, '#d4a93a').box(4, 1, -11, 5, 3, -9, '#d4a93a').box(-4, 1, -4, -3, 2, -3, '#d4a93a').box(3, 1, -4, 4, 2, -3, '#d4a93a').box(-4, 1, 5, -3, 2, 6, '#d4a93a').box(3, 1, 5, 4, 2, 6, '#d4a93a')
   .box(-4, 2, -7, 4, 5, 9, '#c8302a').box(-4, 5, -7, 4, 6, 9, '#e8c34a').box(-4, 6, 6, 4, 9, 9, '#c8302a').box(-4, 9, 6, 4, 10, 9, '#e8c34a').box(-4, 3, -9, 4, 5, -7, '#c8302a').box(-4, 5, -9, 4, 6, -7, '#e8c34a')
   .box(-3, 6, -6, 3, 10, -1, '#8a5a3a').box(-3, 10, -5, -1, 12, -3, '#4aa8ff').box(0, 10, -4, 2, 12, -2, '#ffd23f').box(-2, 12, -4, 0, 14, -2, '#e0242a').box(-2, 12, -3, 0, 14, -2, '#ffffff')
   .box(-2, 6, 1, 2, 11, 5, '#d9302a').box(-2, 8, 1, 2, 9, 5, '#1a1a22').box(-1, 11, 2, 1, 14, 4, '#f1c6a0').box(-1, 10, 1, 1, 12, 2, '#ffffff').box(-2, 13, 1, 2, 14, 5, '#ffffff').box(-1, 14, 2, 1, 16, 4, '#d9302a').box(0, 15, 4, 1, 17, 6, '#d9302a').box(0, 17, 5, 1, 18, 6, '#ffffff')
   .box(-3, 7, 0, -2, 10, 3, '#d9302a').box(2, 7, 0, 3, 10, 3, '#d9302a').box(-3, 10, 0, -2, 11, 2, '#ffffff').box(2, 10, 0, 3, 11, 2, '#ffffff');
  root.add(vm(v, TSL)); root.deer = [];
  [[-3, -16, 0], [3, -16, 1.6], [-3, -29, 3.1], [3, -29, 4.4]].forEach(([x, z, ph], i) => { const d = buildDeer(i === 2); d.position.set(x * TSL, 0, z * TSL); d.ph = ph; root.add(d); root.deer.push(d); });
  return root;
}
const sleigh = buildSleigh(); sleigh.scale.setScalar(1.3); sleigh.position.y = ALT; scene.add(sleigh);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.7, 20), new THREE.MeshBasicMaterial({ color: '#0a1030', transparent: true, opacity: .35, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.scale.set(1, 2.6, 1); scene.add(shadow);
// the target house: log walls, snow roof, a chimney toward the flight lanes. Local +x faces the lanes (rotated for the right flank).
const HX = -7, HZ = -6, HW_ = 14, HD = 12, HH = 8;
const houseCh = houseVox(new Vox(), HX, HZ, HW_, HD, HH, { lit: false, face: 1 });
const houseGeo = lit => { const g = new Vox(); houseVox(g, HX, HZ, HW_, HD, HH, { wall: WALLS[0], lit, face: 1 }); const q = g.geometry(); q.scale(TSH, TSH, TSH); return q; };
const houseDark = houseGeo(false), houseLit = houseGeo(true), CHL = [houseCh[0] * TSH, houseCh[1] * TSH, houseCh[2] * TSH];
const obsG = {
  mine: (() => { const v = new Vox(); blob(v, 0, 3, 0, 5, 3, 4, 0); blob(v, -4, 2, 1, 3, 2, 3, 0); blob(v, 4, 2, -1, 3, 2, 3, 0); blob(v, 0, 5, 0, 3, 2, 3, 0); blob(v, -2, 4, -3, 2, 2, 2, 0); blob(v, 2, 4, 3, 2, 2, 2, 0); blob(v, -5, 1, -2, 2, 1, 2, 1); blob(v, 5, 1, 2, 2, 1, 2, 1); return vm(v, .5).geometry; })(),
  barrier: (() => { const v = new Vox(), D = ['#9a96c4', '#8480b4', '#6c689c', '#56527f']; const sb = (cx, cy, cz, rx, ry, rz, sh) => { for (let x = -rx; x <= rx; x++) for (let y = -ry; y <= ry; y++) for (let z = -rz; z <= rz; z++) { if ((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2 > 1 || y < -ry * .45) continue; v.set(cx + x, cy + y, cz + z, D[Math.min(3, sh + (y < -ry * .2 ? 1 : 0))]); } };
    sb(0, 3, 0, 5, 3, 4, 1); sb(-4, 2, 0, 3, 2, 3, 2); sb(4, 2, 0, 3, 2, 3, 2); sb(0, 5, 0, 3, 2, 3, 1); v.box(-1, -5, -1, 1, 0, 1, '#ffe24a').box(-2, -8, -1, 0, -5, 1, '#ffe24a').box(-1, -11, -1, 1, -8, 1, '#ffe24a'); return vm(v, .55).geometry; })(),
  wreck: vm(new Vox().box(-5, 6, -5, 5, 14, 5, '#d9503a').box(-5, 8, -5, 5, 10, 5, '#f4f4f0').box(-3, 14, -3, 3, 17, 3, '#d9503a').box(-3, 3, -3, 3, 6, 3, '#c9a24a').box(-2, 0, -2, 2, 3, 2, '#8a5a3a')).geometry };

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
const PUFF0 = C('#f6f9ff'), PUFF1 = C('#9aa6c4'), SOOT0 = C('#4a4a58'), SOOT1 = C('#14141c'), SNOW = C('#ffffff'), GOLD = C('#ffd23f'), CONF = ['#ff4a4a', '#ffd23f', '#4adf7a', '#4aa8ff', '#ffffff', '#ff9ad0'].map(C);
function ringAt(pos, col, r1, T) { const m = ringPool.pop() ?? mkRing(); m.visible = true; m.material.color.set(col); m.position.copy(pos); fx.push({ m, t: 0, T, r0: .4, r1, o0: .9, ring: true }); }
function bubbleAt(pos, col, r1, T, o0 = .8) { const m = bubblePool.pop() ?? mkBubble(); m.visible = true; m.position.copy(pos); m.material.color.set(col); fx.push({ m, t: 0, T, r0: .4, r1, o0, ring: false }); }
// a gift lands in the chimney: gold flash and ring, confetti fountain, twinkles, a happy puff of smoke
function sparkle(pos, size = 1) {
  for (let i = 0, n = Math.round(46 * size); i < n; i++) { const [dx, dy, dz] = rv(), sp = (3 + R() * 6) * size, c = CONF[Math.floor(R() * CONF.length)]; emit({ x: pos.x, y: pos.y, z: pos.z, vx: dx * sp, vy: Math.abs(dy) * sp + 5 + R() * 5, vz: dz * sp, drag: .8, g: 12, T: 1.1 + R() * .7, s0: .34, s1: .2, c0: c, c1: c, shrink: false }); }
  for (let i = 0; i < 16; i++) { const [dx, dy, dz] = rv(); emit({ x: pos.x + dx * 1.2, y: pos.y + Math.abs(dy) * 1.6, z: pos.z + dz * 1.2, vy: 1 + R(), drag: 1, T: .5 + R() * .6, s0: .5, s1: .05, c0: SNOW, c1: GOLD }); }
  for (let j = 0; j < 7; j++) emit({ x: pos.x + (R() - .5) * .6, y: pos.y + j * .3, z: pos.z + (R() - .5) * .6, vx: .6 + R() * .6, vy: 2 + R() * 2.5, vz: (R() - .5) * .6, drag: .4, T: 2 + R() * 1.2, s0: .5, s1: 1.8, c0: PUFF0, c1: PUFF1 });
  bubbleAt(pos, '#fff0b0', 3.4 * size, .3); ringAt(pos, '#ffd23f', 7 * size, .7); flash = Math.max(flash, 40 * size); flashL.position.copy(pos).setY(pos.y + 1);
}
// a crash or a lump of coal: a soft burst of snow-puffs (dark for coal) with a white flash, plus a zap of sparks for a storm
function poof(pos, size = 1, mode = 'puff') {
  const dark = mode === 'coal', c0 = dark ? SOOT0 : PUFF0, c1 = dark ? SOOT1 : PUFF1;
  for (let i = 0, n = Math.round(30 * size); i < n; i++) { const [dx, dy, dz] = rv(), sp = (3 + R() * 6) * size; emit({ x: pos.x + dx * .4, y: pos.y + dy * .3, z: pos.z + dz * .4, vx: dx * sp, vy: dy * sp * .6 + 1, vz: dz * sp, drag: 2, T: .8 + R() * .7, s0: (.9 + R()) * size, s1: (2 + R() * 1.4) * size, c0, c1 }); }
  if (mode === 'zap') for (let i = 0, n = 26; i < n; i++) { const [dx, dy, dz] = rv(), sp = 10 + R() * 12; emit({ x: pos.x, y: pos.y, z: pos.z, vx: dx * sp, vy: dy * sp, vz: dz * sp, drag: 2.5, T: .3 + R() * .3, s0: .3, s1: .05, c0: C('#fff7a0'), c1: C('#ffe24a') }); }
  for (let i = 0; i < 14; i++) { const [dx, dy, dz] = rv(), sp = 5 + R() * 8; emit({ x: pos.x, y: pos.y, z: pos.z, vx: dx * sp, vy: Math.abs(dy) * sp + 3, vz: dz * sp, g: 20, T: 1 + R() * .5, s0: .28, s1: .2, c0: dark ? C('#2a2a33') : C('#8a5a3a'), c1: dark ? C('#2a2a33') : C('#d9503a'), bounce: true, shrink: false }); }
  bubbleAt(pos, mode === 'zap' ? '#fff7a0' : '#ffffff', 3.5 * size, .25, .7); flash = Math.max(flash, 28 * size); flashL.position.copy(pos); shake = Math.max(shake, .45 * size);
}
function snowPuff(pos) { for (let i = 0; i < 16; i++) { const a = R() * 6.283, sp = 2 + R() * 4; emit({ x: pos.x, y: pos.y + .3, z: pos.z, vx: Math.cos(a) * sp, vy: 2 + R() * 3, vz: Math.sin(a) * sp, drag: 1.6, g: 8, T: .8 + R() * .4, s0: .5, s1: .8, c0: PUFF0, c1: PUFF1 }); } }

  let steps = []; const listeners = [], contact = ev => listeners.forEach(fn => fn(ev)), later = [];
  const S = { index: 0, P: 0, vP: 0, lane: 1, x: 0, vx: 0, yaw: 0, yawT: 0, pitch: .15, look: 3, sinceShot: 9, dmg: 0, spin: 0, hold: 0, camYaw: 0, fit: { W: 390, H: 844, KH: 200 } };
const laneX = l => (l - 1) * LW, objs = new Map(), shells = [], missiles = [];
const missileM = (() => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.DodecahedronGeometry(.55, 0), new THREE.MeshLambertMaterial({ color: '#23232b', flatShading: true })); g.add(b); const e = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff6a2a' })); e.position.set(.25, .3, .2); g.add(e); return g; })();
const lockTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = '#ffd23f'; g.lineWidth = 4; for (const [x, y, dx, dy] of [[6, 6, 1, 1], [58, 6, -1, 1], [6, 58, 1, -1], [58, 58, -1, -1]]) { g.beginPath(); g.moveTo(x + dx * 16, y); g.lineTo(x, y); g.lineTo(x, y + dy * 16); g.stroke(); } return new THREE.CanvasTexture(c); })();
const locks = Array.from({ length: 5 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lockTex, depthTest: false, transparent: true })); s.renderOrder = 10; s.visible = false; scene.add(s); return s; });

function ensureRow(r) {
  if (r < 0 || r >= steps.length || objs.has(r)) return; const st = steps[r], list = [];
  if (st.kind === 'move') for (let l = 0; l < 3; l++) { if (l === st.clear) continue; const m = new THREE.Mesh(obsG[st.obs[l]], st.obs[l] === 'wreck' ? vmat : puffMat); m.userData.kind = st.obs[l]; scene.add(m); list.push({ mesh: m, lane: l, x: laneX(l), kick: null, ph: R() * 6 }); }
  else { const side = st.side === 'L' ? -1 : 1, m = new THREE.Mesh(houseDark, vmat); m.rotation.y = side < 0 ? 0 : Math.PI; scene.add(m);
    const o = { mesh: m, enemy: true, side, x: side * 11.5, alive: true, angry: false, ph: R() * 6, chim: () => new THREE.Vector3(m.position.x - side * CHL[0], CHL[1], m.position.z - side * CHL[2]) }; list.push(o); }
  objs.set(r, list);
}
function dropRow(r) { for (const o of objs.get(r) ?? []) scene.remove(o.mesh); objs.delete(r); }
const enemyOf = r => objs.get(r)?.find(o => o.enemy);
const rowZ = r => -ROW * (r + 1 - S.P);
function muzzle() { const dir = S.yawT > 0 ? -1 : S.yawT < 0 ? 1 : 0; return new THREE.Vector3(S.x + dir * 1.1, ALT + 1.3, -.4); }
function fireAt(getPos, onHit, delay = .12) { shells.push({ delay, t: 0, T: .6, getPos, onHit, p0: null, apex: 1.5 }); }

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
          if (!fireKey) { const o = objs.get(r)?.find(o => o.lane === whiteLane(lane)); if (o) o.diss = { t: 0 }; S.spin = 1; later.push({ t: .12, fn: () => { poof(new THREE.Vector3(laneX(whiteLane(lane)), ALT, -1), hard ? 1.1 : .8, hard && o?.mesh.userData.kind === 'barrier' ? 'zap' : 'puff'); S.dmg = .5; } }); }
          else { S.dmg = .6; shake = Math.max(shake, .4); }
        }
        if (fireKey) fireAt(() => new THREE.Vector3((side === 'L' ? -1 : 1) * 14, .5, rowZ(r) - 8), p => snowPuff(p));
      } else {
        const en = enemyOf(r);
        if (ok && en) fireAt(() => en.chim(), p => { en.alive = false; en.mesh.geometry = houseLit; sparkle(p, 1); });
        else {
          if (fireKey) fireAt(() => new THREE.Vector3((side === 'L' ? -1 : 1) * 14, .5, rowZ(r) - 8), p => snowPuff(p));
        }
      }
      if (!ok) contact({ kind, hard, strength: hard ? 1.2 : .5 });
      stream();
    },
    teleport(index, lane) { S.index = index; S.P = index; S.vP = 0; if (lane % 2 === 0) S.lane = whiteLane(lane); S.x = laneX(S.lane); S.vx = 0; S.yaw = S.yawT = 0; S.pitch = .15; clearObjs(); stream(); },
    onContact(fn) { listeners.push(fn); },
    damageAnchor() { return new THREE.Vector3(sleigh.position.x, sleigh.position.y + 1.1, sleigh.position.z + .8); },
    setPixelRatio(r) { renderer.setPixelRatio(r); },
    stats() { return { ...renderer.info.render, rows: objs.size }; },
    update(now = performance.now()) {
      const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now; if (!steps.length) return;
      for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) { later[i].fn(); later.splice(i, 1); } }
      S.sinceShot += dt; S.hold -= dt; if (S.hold <= 0) { S.yawT = 0; S.pitch = .15; }
      S.vP += ((S.index - S.P) * 60 - S.vP * 2 * Math.sqrt(60)) * dt; S.P += S.vP * dt;
      S.vx += ((laneX(S.lane) - S.x) * 70 - S.vx * 2 * Math.sqrt(70)) * dt; S.x += S.vx * dt;
      stream();
  // the sleigh: bobs, banks into turns, leans toward the chimney it drops a gift into; the reindeer gallop
  S.yaw += (S.yawT - S.yaw) * damp(10, dt);
  sleigh.position.set(S.x, ALT + Math.sin(t * 2.1) * .22, 0); S.spin = Math.max(0, S.spin - dt / .9); { const p = 1 - S.spin; sleigh.rotation.y = S.spin > 0 ? 6.2832 * (1 - (1 - p) * (1 - p)) : 0; } sleigh.rotation.z = S.yaw * .13 - S.vx * .012; sleigh.rotation.x = clamp(S.vP * .004, -.06, .06) + Math.sin(t * 2.1) * .015;
  for (const d of sleigh.deer) { const a = Math.sin(t * 8 + d.ph) * .7; d.legF.rotation.x = a; d.legB.rotation.x = -a; d.position.y = Math.abs(Math.sin(t * 8 + d.ph)) * .12; if (d.glow) d.glow.scale.setScalar(1 + Math.sin(t * 6) * .25); }
  shadow.visible = false;
  if (R() < dt * 45) emit({ x: S.x + (R() - .5) * 1.4, y: ALT + .6 + R() * .8, z: 3.5, vx: (R() - .5), vy: -.4, vz: 2 + R() * 2, drag: .6, T: .9 + R() * .6, s0: .3, s1: .05, c0: R() < .5 ? GOLD : SNOW, c1: GOLD });
  S.dmg = Math.max(0, S.dmg - dt * .35); if (S.dmg > 0 && R() < dt * 30) emit({ x: S.x + (R() - .5) * 2, y: ALT + 1, z: (R() - .5) * 2, vy: 2 + R() * 2, vx: (R() - .5), vz: (R() - .5), T: 1.2, s0: .5, s1: 1.4, c0: SOOT0, c1: SOOT1 });
  // snowfall
  for (let k = 0; k < 2; k++) if (R() < dt * 80) emit({ x: S.x + (R() - .5) * 90, y: 44, z: 10 - R() * 90, vx: -.6 + (R() - .5) * .8, vy: -(2.6 + R() * 1.6), vz: .6 + (R() - .5) * .6, T: 14, s0: .24, s1: .24, c0: SNOW, c1: SNOW, shrink: false });
  // scrolling world
  const off = S.P * ROW; ttex.offset.y = off / (2 * ROW); tiles.forEach((m, i) => { m.position.z = ((i * SEG + off) % (3 * SEG)) - 2 * SEG + SEG; }); cloudTiles.forEach((m, i) => { m.position.z = ((i * SEG + off) % (3 * SEG)) - 2 * SEG + SEG; });
  for (const tl of tiles) { const tz = tl.position.z;
    for (const f of fires) { const z = f[2] + tz; if (z < -175 || z > 14) continue;
      if (R() < dt * 10) emit({ x: f[0] + (R() - .5) * 1.6, y: f[1], z, vx: (R() - .5), vy: 3 + R() * 2.5, vz: (R() - .5), drag: .5, T: .55 + R() * .4, s0: 1.2, s1: .15, c0: HOT[2], cm: ORANGE, c1: EMBER });
      if (R() < dt * 7) emit({ x: f[0], y: f[1] + 1, z, vx: 1 + R(), vy: 3 + R() * 2, vz: (R() - .5), drag: .3, T: 3.4, s0: 1, s1: 2.6, c0: PUFF0, c1: PUFF1 }); }
    for (const f of smokes) { const z = f[2] + tz; if (z < -175 || z > 14) continue; if (R() < dt * 4) emit({ x: f[0], y: f[1] + .3, z, vx: .8 + R() * .6, vy: 1.6 + R() * 1.2, vz: (R() - .5) * .5, drag: .3, T: 3.4, s0: .5, s1: 2, c0: PUFF0, c1: PUFF1 }); } }
  // row objects: houses on the flanks, clouds, storms and balloons in the lanes
  for (const [r, list] of objs) { const dz = rowZ(r); for (const o of list) { const m = o.mesh;
    if (o.enemy) { m.visible = dz < 12; m.position.set(o.x, 0, dz); const c = o.chim();
      if (o.angry) { if (R() < dt * 22) emit({ x: c.x, y: c.y, z: c.z, vx: (R() - .5), vy: 3 + R() * 2, vz: (R() - .5), drag: .4, T: 1.4, s0: .6, s1: 1.8, c0: SOOT0, c1: SOOT1 }); }
      else if (R() < dt * (o.alive ? 3 : 5)) emit({ x: c.x, y: c.y, z: c.z, vx: -o.side * .3 + (R() - .5) * .4, vy: 1.8 + R(), vz: (R() - .5) * .4, drag: .3, T: 2.4, s0: .5, s1: 1.6, c0: PUFF0, c1: PUFF1 }); }
    else { m.visible = dz < 4 && !(o.diss && o.diss.t > .6); m.position.set(o.x, ALT + Math.sin(t * 1.2 + o.ph) * .3, dz); if (o.diss) { o.diss.t += dt; if (!o.mat) { o.mat = puffMat.clone(); m.material = o.mat; } const u = Math.min(1, o.diss.t / .6); o.mat.opacity = .7 * (1 - u); m.scale.setScalar(1 + u * .6); if (R() < dt * 40) emit({ x: o.x + (R() - .5) * 3, y: ALT + R() * 2, z: dz + (R() - .5) * 2, vx: (R() - .5) * 3, vy: 1 + R() * 2, vz: (R() - .5) * 3, drag: 1.5, T: .7, s0: .6, s1: 1.4, c0: PUFF0, c1: PUFF1 }); }
      if (m.userData.kind === 'barrier' && R() < dt * 2) emit({ x: o.x + (R() - .5) * 4, y: ALT - 1.5, z: dz, T: .12, s0: 1.2, s1: .2, c0: C('#fff7a0'), c1: C('#ffe24a') }); } } }
  // gifts and the lumps of coal thrown back
  for (let i = shells.length - 1; i >= 0; i--) { const s = shells[i]; s.delay -= dt; if (s.delay > 0) continue; if (!s.p0) { s.p0 = muzzle(); for (let k = 0; k < 10; k++) emit({ x: s.p0.x, y: s.p0.y, z: s.p0.z, vx: (R() - .5) * 4, vy: R() * 3, vz: (R() - .5) * 4, drag: 2, T: .5, s0: .3, s1: .05, c0: GOLD, c1: SNOW }); }
    s.t += dt; const u = Math.min(1, s.t / s.T), tp = s.getPos(), p = new THREE.Vector3().lerpVectors(s.p0, tp, u); p.y += 4 * s.apex * u * (1 - u);
    if (!s.mesh) { s.mesh = new THREE.Mesh(new THREE.BoxGeometry(.8, .8, .8), new THREE.MeshLambertMaterial({ color: CONF[Math.floor(R() * 4)] })); const rb = new THREE.Mesh(new THREE.BoxGeometry(.86, .16, .86), new THREE.MeshBasicMaterial({ color: '#ffffff' })); s.mesh.add(rb); const rb2 = rb.clone(); rb2.rotation.y = Math.PI / 2; s.mesh.add(rb2); scene.add(s.mesh); }
    s.mesh.position.copy(p); s.mesh.rotation.set(s.t * 7, s.t * 5, 0); emit({ x: p.x, y: p.y, z: p.z, T: .5, s0: .28, s1: .05, c0: R() < .5 ? GOLD : SNOW, c1: GOLD });
    if (u >= 1) { scene.remove(s.mesh); shells.splice(i, 1); s.onHit(tp); } }
  for (let i = missiles.length - 1; i >= 0; i--) { const m = missiles[i]; m.t += dt; if (m.t < 0) { m.mesh.visible = false; continue; } m.mesh.visible = true; if (!m.p0) m.p0 = m.en.chim();
    const u = Math.min(1, m.t / m.T), tp = new THREE.Vector3(S.x, ALT, 0), p = new THREE.Vector3().lerpVectors(m.p0, tp, u); p.y += 5 * u * (1 - u); m.mesh.position.copy(p); m.mesh.rotation.set(m.t * 9, m.t * 6, 0);
    emit({ x: p.x, y: p.y, z: p.z, vx: (R() - .5), vy: .5, vz: (R() - .5), T: .8, s0: .4, s1: .9, c0: SOOT0, c1: SOOT1 });
    if (u >= 1) { scene.remove(m.mesh); missiles.splice(i, 1); poof(new THREE.Vector3(S.x, ALT + .6, 0), 1.6, 'coal'); S.dmg = 1; shake = Math.max(shake, .8); } }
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
    if (stp.kind === 'fire') { const e = enemyOf(r); s.visible = !!e && e.alive; if (s.visible) s.position.copy(e.chim()).setY(CHL[1] + 1.4); } else s.position.set(laneX(stp.clear), ALT, rowZ(r)); s.scale.setScalar(k ? 3 : 4); s.material.opacity = k ? .6 : 1; });
  beams.forEach((b, i) => { b.rotation.z = Math.sin(t * .35 + i * 2) * .5 + (i ? -.4 : .4); b.rotation.x = Math.cos(t * .27 + i) * .25; });
  const asp = cam.aspect, sh = shake * .5, cy = S.camYaw; cam.position.set(S.x * .45 + Math.sin(cy) * 22 + (R() - .5) * sh, ALT + (asp < 1 ? 10.5 : 6.5), (asp < 1 ? 20 : 17) * Math.cos(cy) + (R() - .5) * sh); cam.lookAt(S.x * .3, ALT - 3, -14);
    },
    render() { renderer.render(scene, cam); },
    dispose() { renderer.dispose(); },
  };
  let last = performance.now();
  return api;
}
