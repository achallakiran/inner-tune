// A roadless stage: the same course rows as Lane Drive, drawn by a skin (space, later clown, sky, theatre).
// API matches the road world (setRows, layout, teleport, drive, onContact, update, render, setPixelRatio) so the shared rows mode can drive either.
import * as THREE from 'three';
import { getSkin } from '../../engine/skins.js';
import '../../skins/space.js';

const LANEW = 3.2, KEY_LIFT = 0.19, AHEAD = 120, CAP = 500;
const mulberry32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function createStageWorld(canvas, { skinId = 'space', color = '#e8722a', seed = 7 } = {}) {
  const skin = getSkin(skinId);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 1.5, 500);
  const S = { lanes: 0, rows: [], row: 7, hw: 4.8, index: 0, lane: 1, progress: 0, shake: 0, fit: { W: 390, H: 844, KH: 200, LWpx: 390, camH: 8.8, camZ: 15, lookZ: -24 },
    groups: new Map(), inst: {}, dirty: true, x: 0, z: 0, vx: 0, vz: 0, tx: 0, tz: 0, roll: 0, spin: 0, sk: null, burst: null };
  const laneX = l => -S.hw + LANEW * (l + .5), listeners = [];

  function buildScene(lanes) {
    for (const c of [...scene.children]) scene.remove(c);
    S.groups.clear(); S.lanes = lanes; S.hw = lanes * LANEW / 2;
    S.sk = skin.build(THREE, { scene, rnd: mulberry32(seed + 3), hw: S.hw, lanes, laneW: LANEW, color });
    scene.add(S.sk.player);
    S.inst = {}; for (const [t, d] of Object.entries(S.sk.parts)) { const m = new THREE.InstancedMesh(d.geo, d.mat, CAP); m.count = 0; m.frustumCulled = false; scene.add(m); S.inst[t] = m; }
    const n = 70, pos = new Float32Array(n * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffb347', size: 4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
    S.burst = { pts, pos, vel: new Float32Array(n * 3), n, life: 0 };
  }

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

  function clearGroups() { S.groups.clear(); S.dirty = true; }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function stream() {
    const r0 = Math.max(0, Math.floor(S.progress) - 1), r1 = Math.min(S.rows.length - 1, Math.floor(S.progress) + Math.ceil(AHEAD / S.row));
    for (const m of Object.values(S.inst)) m.count = 0;
    for (let r = r0; r <= r1; r++) {
      let list = S.groups.get(r);
      if (!list) { const rnd = mulberry32(seed * 131 + r * 977); list = []; S.rows[r].haz.forEach((kind, l) => { if (kind) for (const q of S.sk.hazard(kind, rnd)) list.push({ ...q, x: laneX(l), z: -S.row * (r + 1) }); }); S.groups.set(r, list); }
      for (const q of list) { const m = S.inst[q.t]; if (!m || m.count >= CAP) continue; _p.set(q.x + q.p[0], q.p[1], q.z + q.p[2]); _q.setFromEuler(_e.set(q.r[0], q.r[1], q.r[2])); _s.set(q.s[0], q.s[1], q.s[2]); m.setMatrixAt(m.count++, _m.compose(_p, _q, _s)); }
    }
    for (const r of [...S.groups.keys()]) if (r < r0 || r > r1) S.groups.delete(r);
    for (const m of Object.values(S.inst)) m.instanceMatrix.needsUpdate = true;
  }

  const emit = ev => listeners.forEach(fn => fn(ev));
  function explode(hard) {
    const b = S.burst; if (!b) return; b.life = 1; b.pts.material.color.set(hard ? '#ffb347' : '#bfe6ff'); b.pts.material.size = hard ? 4.5 : 3;
    for (let i = 0; i < b.n; i++) { b.pos.set([S.x, 1, S.z], i * 3); const a = Math.random() * 6.283, s = (hard ? 9 : 4) * (.4 + Math.random()); b.vel[i * 3] = Math.cos(a) * s; b.vel[i * 3 + 1] = Math.random() * s * .8; b.vel[i * 3 + 2] = Math.sin(a) * s; }
  }

  let last = performance.now();
  const api = {
    scene, camera, get rowLength() { return S.row; }, get lanes() { return S.lanes; }, defaultWeather: skin.weather ?? [],
    setRows(rows, lanes) {
      const fresh = lanes !== S.lanes; S.rows = rows;
      if (fresh) { buildScene(lanes); S.lane = Math.min(S.lane, lanes - 1); fitCamera(); } else clearGroups();
      S.x = S.tx = laneX(S.lane); S.z = S.tz = -S.row * S.index; S.progress = S.index; stream();
    },
    layout(W, H, KH, LWpx) {
      S.fit.W = W; S.fit.H = H; S.fit.KH = KH; S.fit.LWpx = LWpx;
      renderer.setSize(W, H - KH, false); canvas.style.width = W + 'px'; canvas.style.height = (H - KH) + 'px';
      const old = S.row; fitCamera(); S.sk?.player.scale.setScalar(H > W ? .62 : .95); if (old !== S.row) clearGroups(); stream();
    },
    drive({ index, lane, clearLane, kind = null, outcome = 'clear' }) {
      S.index = index; S.lane = outcome === 'hard' ? clearLane : lane;
      S.tx = laneX(S.lane); S.tz = -S.row * index;
      if (outcome === 'hard') { S.spin = 1; S.shake = Math.max(S.shake, .8); explode(true); emit({ kind, hard: true, strength: 1.2 }); }
      else if (outcome === 'soft') { S.shake = Math.max(S.shake, .2); explode(false); emit({ kind, hard: false, strength: .5 }); }
    },
    teleport(index, lane) { S.index = index; S.lane = lane; S.x = S.tx = laneX(lane); S.z = S.tz = -S.row * index; S.vx = S.vz = 0; S.progress = index; stream(); },
    onContact(fn) { listeners.push(fn); },
    damageAnchor() { return new THREE.Vector3(S.x, 1.9, S.z + .6); },
    setPixelRatio(r) { renderer.setPixelRatio(r); },
    stats() { return { ...renderer.info.render, groups: S.groups.size }; },
    update(now = performance.now()) {
      const dt = Math.min(.05, (now - last) / 1000); last = now; if (!S.sk) return;
      const K = 70, C = 2 * Math.sqrt(K);
      S.vx += ((S.tx - S.x) * K - S.vx * C) * dt; S.x += S.vx * dt;
      S.vz += ((S.tz - S.z) * K * .6 - S.vz * C * .8) * dt; S.z += S.vz * dt;
      S.roll += ((-S.vx * .08) - S.roll) * Math.min(1, dt * 10); S.spin = Math.max(0, S.spin - dt * 2);
      const p = S.sk.player; p.position.set(S.x, 1.2 + Math.sin(now / 420) * .08, S.z);
      p.rotation.set(Math.sin(now / 600) * .02 - S.vz * .004, 0, S.roll + S.spin * 6.283, 'YXZ');
      S.progress = -S.z / S.row;
      S.shake = Math.max(0, S.shake - dt * 1.2); const t = now / 1000, sh = S.shake * .5;
      camera.position.set(Math.sin(t * 61) * sh, S.fit.camH + Math.sin(t * 53) * sh * .6, S.z + S.fit.camZ);
      camera.lookAt(0, 1, S.z + S.fit.lookZ);
      const b = S.burst; if (b && b.life > 0) { b.life = Math.max(0, b.life - dt * 1.6); b.pts.material.opacity = b.life; for (let i = 0; i < b.n; i++) { b.pos[i * 3] += b.vel[i * 3] * dt; b.pos[i * 3 + 1] += b.vel[i * 3 + 1] * dt; b.pos[i * 3 + 2] += b.vel[i * 3 + 2] * dt; } b.pts.geometry.attributes.position.needsUpdate = true; }
      S.sk.update(S.z, t, camera);
      const idx = Math.floor(S.progress * 2); if (idx !== api._li) { api._li = idx; stream(); }
    },
    render() { renderer.render(scene, camera); },
    dispose() { renderer.dispose(); },
  };
  return api;
}
