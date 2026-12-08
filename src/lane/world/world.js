// The Lane Drive world: a streamed road, the car, and the camera that keeps the car one key wide above the matching key.
// The car never leaves z = -ROW * progress; the road, props and hazards are static in the world and are built/removed in front of it.
// Every press calls stepTo(index): the world glides one row and eases to a halt, and presses that come quickly blend into one glide.
import * as THREE from 'three';
import { createKit, mulberry32, mergeInto, LANEW } from './kit.js';
import { buildChunk, disposeGroup, CH } from './terrain.js';
import { buildHazard } from './obstacles.js';
import { createBody } from '../physics/body.js';
import { getCharacter } from '../characters/index.js';
import { createFx } from './fx.js';

const LOOK_AHEAD = 215;         // scenery (chunks) this far ahead
const ROWS_AHEAD = 170;         // hazards this far ahead (beyond it they are too small to read)         // how far down the road we build, in world units
const KEY_LIFT = 0.19;          // the car sits this fraction of the road height above the keys

export function createLaneWorld(canvas, { palette = 'forest', bend = -1, carColor = '#e8722a', character = 'car', seed = 7 } = {}) {
  const k = createKit(palette, bend), P = k.P;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, P.sky[0]); gr.addColorStop(.55, P.sky[1]); gr.addColorStop(1, P.sky[2]); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
  scene.fog = new THREE.Fog(P.fog, 40, 230);
  scene.add(new THREE.HemisphereLight(P.amb, P.shade, P.ambI));
  const sun = new THREE.DirectionalLight(P.sunCol, P.sunI);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 70, bottom: -70, near: 1, far: 260 }); sun.shadow.bias = -0.0006;
  const fill = new THREE.DirectionalLight(P.amb, palette === 'night' ? .5 : 1.15);
  scene.add(sun, sun.target, fill, fill.target);

  // far backdrop that follows the car (plain materials: it must not bend with the road)
  const backdrop = new THREE.Group(); scene.add(backdrop);
  { const bm = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(palette === 'night' ? 9 : 16, 40), bm(P.sun, { fog: false })); disc.position.set(P.sunDir[0] * 3.2, P.sunDir[1] * 3.2, -240); backdrop.add(disc);
    if (palette !== 'night') { const h = new THREE.Mesh(new THREE.CircleGeometry(34, 40), bm(P.sun, { fog: false, transparent: true, opacity: .22 })); h.position.copy(disc.position).add(new THREE.Vector3(0, 0, -.5)); backdrop.add(h); }
    const rnd = mulberry32(99);
    if (palette === 'desert') for (let i = 0; i < 26; i++) { const w = 3 + rnd() * 6, h = 8 + rnd() * 16; const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), bm(new THREE.Color('#e29a6e').multiplyScalar(.82 + rnd() * .18))); b.position.set(-70 + i * 5.6 + (rnd() - .5) * 4, h / 2 - 2, -205); backdrop.add(b); }
    for (let i = 0; i < 9; i++) { const h = 16 + rnd() * 28; const m = new THREE.Mesh(new THREE.ConeGeometry(24 + rnd() * 20, h, palette === 'desert' ? 5 : 6), bm(new THREE.Color(P.hills).multiplyScalar(.9 + rnd() * .15))); m.position.set(-130 + i * 34 + (rnd() - .5) * 16, h / 2 - 3, -215); backdrop.add(m); } }

  const camera = new THREE.PerspectiveCamera(50, 1, 1.5, 500);
  // the player: a character (model + feel) driven by a physics body
  const char = getCharacter(character), body = createBody(char.tune), rig = new THREE.Group();
  rig.add(char.build(k.into(rig, Math.random), { color: character === 'car' ? carColor : undefined, laneW: LANEW })); scene.add(rig);
  const fx = createFx(scene), contactListeners = [];
  body.on(ev => { fx.emit(ev); S.shake = Math.max(S.shake, ev.hard ? .6 * Math.min(1.4, ev.strength) : .1 * ev.strength); contactListeners.forEach(fn => fn(ev)); });

  const S = {
    lanes: 3, rows: [], row: 6, hw: 4.8,
    chunks: new Map(), rowGroups: new Map(),
    index: 0, progress: 0, lane: 1, shake: 0,
    fit: { W: 390, H: 844, KH: 200, LWpx: 390, camH: 8.8, camZ: 15, lookZ: -24 },
  };
  const laneX = l => -S.hw + LANEW * (l + .5);

  function clearAll() {
    for (const g of S.chunks.values()) { scene.remove(g); disposeGroup(g); }
    for (const g of S.rowGroups.values()) { scene.remove(g); disposeGroup(g); }
    S.chunks.clear(); S.rowGroups.clear();
  }

  function setRows(rows, lanes) {
    const changed = lanes !== S.lanes;
    S.rows = rows; S.lanes = lanes; S.hw = lanes * LANEW / 2;
    for (const g of S.rowGroups.values()) { scene.remove(g); disposeGroup(g); }
    S.rowGroups.clear();
    if (changed) { for (const g of S.chunks.values()) { scene.remove(g); disposeGroup(g); } S.chunks.clear(); S.lane = Math.min(S.lane, lanes - 1); fitCamera(); }
    body.teleport(laneX(S.lane), -S.row * S.index); S.progress = S.index;
    stream();
  }

  /** Camera: fit the field of view so the road at the car spans the keyboard, and lift the view so the car sits above its key. */
  function fitCamera() {
    const { W, H, KH, LWpx } = S.fit, RH = H - KH, portrait = H > W;
    Object.assign(S.fit, { camH: portrait ? 8.8 : 5.4, camZ: portrait ? 15 : 24, lookZ: portrait ? -24 : -60 });
    S.row = portrait ? 12 : 10;
    camera.aspect = W / RH; camera.clearViewOffset();
    camera.position.set(0, S.fit.camH, S.fit.camZ); camera.lookAt(0, 1, S.fit.lookZ); camera.updateMatrixWorld(true);
    const proj = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * RH]; };
    let lo = 14, hi = 100;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; camera.fov = m; camera.updateProjectionMatrix(); const a = proj(-S.hw, 0, 0), b = proj(S.hw, 0, 0); (b[0] - a[0] > LWpx) ? lo = m : hi = m; }
    let dy = 0;
    for (let i = 0; i < 6; i++) { camera.setViewOffset(W, RH, 0, dy, W, RH); camera.updateMatrixWorld(true); const p = proj(0, 0, 1.4), hz = proj(0, 0, -480); dy += p[1] - (RH - KEY_LIFT * (RH - hz[1])); }
    camera.setViewOffset(W, RH, 0, dy, W, RH);
  }

  /** W, H: the whole screen. KH: height of the keyboard. LWpx: width of the keyboard (the lanes must match it). */
  function layout(W, H, KH, LWpx) {
    S.fit.W = W; S.fit.H = H; S.fit.KH = KH; S.fit.LWpx = LWpx;
    renderer.setSize(W, H - KH, false); canvas.style.width = W + 'px'; canvas.style.height = (H - KH) + 'px';
    const oldRow = S.row; fitCamera();
    if (oldRow !== S.row) { for (const g of S.rowGroups.values()) { scene.remove(g); disposeGroup(g); } S.rowGroups.clear(); }
    stream();
  }

  function stream() {
    const carZ = body.state.z;
    const c0 = Math.floor(-(carZ + 30) / CH), c1 = Math.floor(-(carZ - LOOK_AHEAD - 20) / CH);
    for (let i = c0; i <= c1; i++) if (!S.chunks.has(i)) { const g = buildChunk(k, i, S.lanes, seed); S.chunks.set(i, g); scene.add(g); }
    for (const [i, g] of S.chunks) if (i < c0 || i > c1) { scene.remove(g); disposeGroup(g); S.chunks.delete(i); }
    const r0 = Math.max(0, Math.floor(S.progress) - 1), r1 = Math.min(S.rows.length - 1, Math.floor(S.progress) + Math.ceil(ROWS_AHEAD / S.row));
    for (let r = r0; r <= r1; r++) if (!S.rowGroups.has(r)) {
      const g = new THREE.Group(); k.into(g, mulberry32(seed * 131 + r * 977));
      S.rows[r].haz.forEach((kind, l) => { if (kind) buildHazard(k, kind, laneX(l), -S.row * (r + 1)); });
      mergeInto(k, g); S.rowGroups.set(r, g); scene.add(g);
    }
    for (const [r, g] of S.rowGroups) if (r < r0 || r > r1) { scene.remove(g); disposeGroup(g); S.rowGroups.delete(r); }
  }

  function placeLights() {
    const cz = body.state.z;
    sun.position.set(P.sunDir[0] * 1.2, P.sunDir[1] * 1.2 + 10, cz + P.sunDir[2] * 1.2); sun.target.position.set(0, 0, cz - 30);
    fill.position.set(-10, 25, cz + 60); fill.target.position.set(0, 0, cz);
    backdrop.position.z = cz;
  }

  let last = performance.now(), lastStream = -1;
  const api = {
    k, scene, camera, body, get rowLength() { return S.row; }, get lanes() { return S.lanes; },
    setRows, layout,
    /** A key press: drive to row `index` in `lane`. tile = what is on that tile ({ kind, clearLane }); the physics does the rest. */
    drive({ index, lane, clearLane, kind = null, outcome = 'clear' }) {
      S.index = index; S.lane = outcome === 'hard' ? clearLane : lane;
      body.goTo(laneX(lane), -S.row * index, kind && outcome !== 'clear' ? { kind, clearX: laneX(clearLane) } : null);
    },
    /** Put the character on a row and lane at once (restart, rotation). */
    teleport(index, lane) { S.index = index; S.lane = lane; body.teleport(laneX(lane), -S.row * index); S.progress = index; stream(); },
    /** Called with every physics contact: { kind, fx, hard, strength, ... }. Haptics and sound hook in here. */
    onContact(fn) { contactListeners.push(fn); },
    damageAnchor() { return new THREE.Vector3(body.state.x, body.state.y + 1.3, body.state.z + .6); },
    carPosition() { return new THREE.Vector3(body.state.x, body.state.y, body.state.z); },
    setPixelRatio(r) { renderer.setPixelRatio(r); },
    stats() { return { ...renderer.info.render, geometries: renderer.info.memory.geometries, chunks: S.chunks.size, rows: S.rowGroups.size }; },
    update(now = performance.now()) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      body.update(dt); fx.update(dt);
      const b = body.state;
      S.progress = -b.z / S.row;
      rig.position.set(b.x, b.y, b.z); rig.rotation.set(b.pitch, b.yaw, b.roll, 'YXZ');
      S.shake = Math.max(0, S.shake - dt * 1.2); const t = now / 1000, sh = S.shake * .5;
      camera.position.set(Math.sin(t * 61) * sh, S.fit.camH + Math.sin(t * 53) * sh * .6, b.z + S.fit.camZ);
      camera.lookAt(0, 1, b.z + S.fit.lookZ);
      placeLights();
      const idx = Math.floor(S.progress * 2);
      if (idx !== lastStream) { lastStream = idx; stream(); }
    },
    render() { renderer.render(scene, camera); },
    dispose() { clearAll(); renderer.dispose(); },
  };
  return api;
}
