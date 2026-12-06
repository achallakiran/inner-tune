// The clown stage world: a big clown on a unicycle, white background, balls juggled in a cascade (see juggle.js).
// Same API as the road world so the shared rows mode drives it. Rows are only read for their clear lane: there are no hazards here.
import * as THREE from 'three';
import { registerSkin } from '../../engine/skins.js';
import { buildClown, poseArm, ballMesh, ARM } from './model.js';
import { createJuggler, BALL_COLORS } from './juggle.js';

registerSkin({ id: 'clown', label: 'Clown', weather: [] });

const LANEW = 3.2, KEY = 0.92;           // the wheel touches the ground this far down the view
const ease = t => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function createClownWorld(canvas, { seed = 7 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 400);
  scene.background = new THREE.Color('#ffffff'); scene.fog = new THREE.Fog('#ffffff', 60, 160);
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9cbe0', 1.35));
  const sun = new THREE.DirectionalLight('#fff6e6', 1.5); sun.position.set(-8, 16, 14); scene.add(sun);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 40), new THREE.MeshBasicMaterial({ color: '#f1f1f6' })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.01; scene.add(floor);
  const lines = new THREE.Group(); scene.add(lines);
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#8c8ca0', transparent: true, opacity: .28, depthWrite: false }), disc = new THREE.CircleGeometry(1, 20);
  const blob = new THREE.Mesh(disc, shadowMat); blob.rotation.x = -Math.PI / 2; blob.position.y = .005; scene.add(blob);

  const C = buildClown(); scene.add(C.rig);
  const ballPool = BALL_COLORS.map(c => ballMesh(c));                        // one mesh per colour; at most one ball of a colour is out at a time
  const bShadow = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(disc, shadowMat); m.rotation.x = -Math.PI / 2; m.position.y = .006; m.visible = false; scene.add(m); return m; });
  for (const b of ballPool) { b.visible = false; scene.add(b); }
  const ringMat = [new THREE.MeshBasicMaterial({ color: BALL_COLORS[0], transparent: true, opacity: .9 }), new THREE.MeshBasicMaterial({ color: BALL_COLORS[1], transparent: true, opacity: .9 })];
  const rings = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 28), ringMat[i]); m.rotation.x = -Math.PI / 2; m.position.y = .01; scene.add(m); return m; });
  const conf = { n: 90, life: 0, pos: new Float32Array(270), vel: new Float32Array(270), col: new Float32Array(270) };
  conf.pts = new THREE.Points((() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(conf.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(conf.col, 3)); return g; })(), new THREE.PointsMaterial({ size: 6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
  conf.pts.frustumCulled = false; scene.add(conf.pts);

  const S = { lanes: 0, hw: 4.8, rows: [], n: 0, index: 0, P: 0, vP: 0, lane: 1, x: 0, vx: 0, cs: 1, H: 6, topY: 8, hand: { L: 0, R: 0 }, catchTimer: { L: 9, R: 9 }, oops: 0, streak: 0, wob: 0, bounces: [], hit: new Map(),
    fit: { W: 390, H: 844, KH: 200, LWpx: 390 } };
  const laneX = l => -S.hw + LANEW * (l + .5), listeners = [], emit = ev => listeners.forEach(fn => fn(ev));
  const J = { j: null }, brnd = (a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(seed + 11);

  function fitCamera() {
    const { W, H, KH, LWpx } = S.fit, RH = H - KH;
    camera.aspect = W / RH; camera.clearViewOffset();
    camera.position.set(0, 5.2, 26); camera.lookAt(0, 3.4, 0); camera.updateMatrixWorld(true);
    const proj = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * RH]; };
    let lo = 6, hi = 70;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; camera.fov = m; camera.updateProjectionMatrix(); const a = proj(-S.hw, 0, 0), b = proj(S.hw, 0, 0); (b[0] - a[0] > LWpx) ? lo = m : hi = m; }
    let dy = 0;
    for (let i = 0; i < 6; i++) { camera.setViewOffset(W, RH, 0, dy, W, RH); camera.updateMatrixWorld(true); dy += proj(0, 0, 0)[1] - RH * KEY; }
    camera.setViewOffset(W, RH, 0, dy, W, RH);
    const pxPerUnit = LWpx / (S.lanes * LANEW), unitPx = (proj(1, 0, 0)[0] - proj(0, 0, 0)[0]) || pxPerUnit;
    S.cs = clamp(.46 * RH / (unitPx * 4.3), .5, 3);                       // the clown is about 45% of the view tall
    C.rig.scale.setScalar(S.cs);
    let lo2 = 0, hi2 = 80; for (let i = 0; i < 30; i++) { const m = (lo2 + hi2) / 2; (proj(0, m, 0)[1] > RH * .1) ? lo2 = m : hi2 = m; }
    S.topY = lo2; S.H = Math.max(S.cs * 4.6, S.topY * .93);
    for (const b of ballPool) b.scale.setScalar(.36 * S.cs * 1.15);
    blob.scale.set(.8 * S.cs, .8 * S.cs * .8, 1);
    lines.clear();
    for (let l = 0; l <= S.lanes; l++) { const x = -S.hw + LANEW * l, m = new THREE.Mesh(new THREE.PlaneGeometry(.06, 40), new THREE.MeshBasicMaterial({ color: '#dcdce6' })); m.rotation.x = -Math.PI / 2; m.position.set(x, .002, -16); lines.add(m); }
  }

  function startJuggler(start) {
    J.j = createJuggler({ clearLane: i => S.rows[i]?.clear ?? 0, n: S.n, lanes: S.lanes }); J.j.reset(start);
    S.hit.clear(); S.bounces.length = 0; S.streak = 0; S.oops = 0;
  }
  const handPos = side => ({ x: S.x + (side === 'L' ? -1 : 1) * ARM.idle[0] * S.cs, y: ARM.idle[1] * S.cs });

  // where a ball is when the world has eased to progress P (continuous step index)
  function ballPos(b, P) {
    const t = b.t, tx = laneX(S.rows[t]?.clear ?? 1), H = S.H, r = .36 * S.cs * 1.15;
    if (b.state === 'caught') { const s = clamp((P - t) / .5); if (s >= 1) return null; const h = handPos(b.hand); return { x: tx + (h.x - tx) * ease(s), y: H + (h.y - H) * ease(s) * ease(s) }; }
    if (b.state === 'missed') return null;
    if (b.origin) {
      const w = clamp((P - (t - 1.5)) / 1.5), o = b.ox ?? laneX(b.origin.lane), oy = b.oy ?? ARM.idle[1] * S.cs;
      if (P < t - 1.5) return { x: o, y: oy };
      return { x: o + (tx - o) * ease(w), y: oy + (H - oy) * Math.sin(w * Math.PI / 2) };
    }
    const w = clamp((P - (t - 1.4)) / 1.4); if (P < t - 1.4) return null;
    return { x: tx, y: S.topY + r * 3 + (H - S.topY - r * 3) * Math.sin(w * Math.PI / 2) };
  }

  const bounceOf = (b, p) => { S.bounces.push({ color: b.color, x: p.x, y: p.y, vy: 0, vx: (brnd() - .5) * 5, life: 1.6, hops: 0 }); };
  function burst(n, y) {
    conf.life = 1; conf.pts.material.opacity = 1;
    for (let i = 0; i < n; i++) { const c = new THREE.Color(BALL_COLORS[i % 6]); conf.pos.set([S.x, y, 1], i * 3); conf.col.set([c.r, c.g, c.b], i * 3); const a = brnd() * 6.283, s = 4 + brnd() * 9; conf.vel[i * 3] = Math.cos(a) * s; conf.vel[i * 3 + 1] = 5 + brnd() * 10; conf.vel[i * 3 + 2] = brnd() * 3; }
    conf.pts.geometry.attributes.position.needsUpdate = true; conf.pts.geometry.attributes.color.needsUpdate = true;
  }

  let last = performance.now();
  const api = {
    scene, camera, defaultWeather: [], get lanes() { return S.lanes; }, get rowLength() { return 1; },
    setRows(rows, lanes) {
      S.rows = rows; S.n = rows.length; const fresh = lanes !== S.lanes; S.lanes = lanes; S.hw = lanes * LANEW / 2; S.lane = Math.min(S.lane, lanes - 1);
      if (fresh) fitCamera();
      S.x = laneX(S.lane); startJuggler(S.index); S.P = S.index;
    },
    layout(W, H, KH, LWpx) {
      S.fit = { W, H, KH, LWpx }; renderer.setSize(W, H - KH, false); canvas.style.width = W + 'px'; canvas.style.height = (H - KH) + 'px'; fitCamera();
    },
    /** The next two balls: lane and colour, for the numbered key badges. */
    preview(index) { return [0, 1].map(k => { const t = index + k, b = J.j?.get(t); return t < S.n && b && b.state === 'air' ? { lane: S.rows[t].clear, color: b.color } : null; }).filter(Boolean); },
    drive({ index, lane, outcome = 'clear' }) {
      const step = index - 1, r = J.j.press(step, lane); S.index = index; S.lane = lane;
      if (r.hit) {
        S.catchTimer[r.hand] = 0; S.streak++;
        if (r.thrown) { const h = handPos(r.hand); r.thrown.ox = laneX(lane) + (r.hand === 'L' ? -1 : 1) * ARM.idle[0] * S.cs; r.thrown.oy = h.y; }
        if (S.streak % 8 === 0) burst(60, S.H * .5);
      } else {
        S.streak = 0; S.oops = 1.1; S.wob = 1;
        if (r.ball) { const p = ballPos({ ...r.ball, state: 'air' }, S.index - 1); if (p) bounceOf(r.ball, p); }
        emit({ kind: 'miss', hard: false, strength: .5 });
      }
      J.j.prune(step);
    },
    teleport(index, lane) { S.index = index; S.lane = lane; S.x = laneX(lane); S.vx = 0; S.P = index; S.vP = 0; startJuggler(index); },
    onContact(fn) { listeners.push(fn); },
    setPixelRatio(r) { renderer.setPixelRatio(r); },
    stats() { return { ...renderer.info.render }; },
    update(now = performance.now()) {
      const dt = Math.min(.05, (now - last) / 1000); last = now; if (!J.j) return; const t = now / 1000, cs = S.cs;
      const K = 46, Cd = 2 * Math.sqrt(K), tx = laneX(S.lane);
      S.vP += ((S.index - S.P) * K - S.vP * Cd) * dt; S.P += S.vP * dt;
      S.vx += ((tx - S.x) * 60 - S.vx * 2 * Math.sqrt(60)) * dt; S.x += S.vx * dt;
      S.wob = Math.max(0, S.wob - dt * 1.4); S.oops = Math.max(0, S.oops - dt);
      for (const k of ['L', 'R']) S.catchTimer[k] += dt;

      // clown: roll, lean, bob, wobble
      const R = C.rig; R.position.set(S.x, 0, 0);
      R.rotation.z = clamp(-S.vx * .05, -.3, .3) + Math.sin(t * 22) * .08 * S.wob; R.position.y = Math.abs(Math.sin(t * 2.2)) * .03 * cs;
      C.wheel.rotation.z -= S.vx * dt / (.62) ; C.happy.visible = S.oops <= 0; C.oops.visible = S.oops > 0;

      // balls, in the air and bouncing
      const used = new Set(); let si = 0;
      const place = (color, x, y, s = 1) => { const i = BALL_COLORS.indexOf(color), b = ballPool[i]; if (used.has(i)) return; used.add(i); b.visible = true; b.position.set(x, y, .4); b.rotation.set(t * 2 + i, t * 1.5, 0); b.scale.setScalar(.36 * cs * 1.15 * s);
        const sh = bShadow[si++ % 8]; sh.visible = true; sh.position.set(x, .006, .3); const k = clamp(1 - y / (S.H * 1.4), .25, 1); sh.scale.set(.5 * cs * k, .5 * cs * k * .8, 1); };
      for (const b of ballPool) b.visible = false; for (const s of bShadow) s.visible = false;
      const handUse = { L: null, R: null };
      for (const b of J.j.air().concat([...[...Array(3).keys()].map(k => J.j.get(Math.floor(S.P) - 1 + k)).filter(x => x && x.state === 'caught')])) {
        const p = ballPos(b, S.P); if (!p) continue; const bob = b.state === 'air' && S.P < b.t + .01 ? Math.sin(t * 3 + b.t) * .08 * cs : 0;
        place(b.color, p.x, p.y + bob);
        if (b.state === 'caught') handUse[b.hand] = p;
      }
      for (let i = S.bounces.length - 1; i >= 0; i--) { const q = S.bounces[i]; q.vy -= 40 * dt; q.y += q.vy * dt; q.x += q.vx * dt; q.life -= dt; const fl = .36 * cs * 1.15;
        if (q.y < fl) { q.y = fl; if (q.vy < 0) { q.vy = -q.vy * .55; q.hops++; if (q.hops > 3) q.vy = 0; } }
        if (q.life <= 0) S.bounces.splice(i, 1); else place(q.color, q.x, q.y, clamp(q.life / .5)); }

      // hands: idle pose, dip on catch, reach for the ball being caught
      const hp = {};
      for (const side of ['L', 'R']) {
        const idle = ARM.idle, sx = side === 'L' ? -1 : 1, dip = S.catchTimer[side] < .35 ? Math.sin(S.catchTimer[side] / .35 * Math.PI) * .5 : 0, bob = Math.sin(t * 2.6 + (sx > 0 ? 1.7 : 0)) * .06;
        let hx = idle[0] * sx, hy = idle[1] + bob - dip;
        if (handUse[side]) { hx = (handUse[side].x - S.x) / cs; hy = Math.min(hy + .2, handUse[side].y / cs - .15); if (hy < 2.6) hy = 2.6; }
        hp[side] = [hx, hy];
        poseArm(C.arms[side], hx, hy);
      }
      // confetti
      if (conf.life > 0) { conf.life = Math.max(0, conf.life - dt * .7); conf.pts.material.opacity = conf.life; for (let i = 0; i < conf.n; i++) { conf.vel[i * 3 + 1] -= 16 * dt; conf.pos[i * 3] += conf.vel[i * 3] * dt; conf.pos[i * 3 + 1] += conf.vel[i * 3 + 1] * dt; conf.pos[i * 3 + 2] += conf.vel[i * 3 + 2] * dt; } conf.pts.geometry.attributes.position.needsUpdate = true; }
      // blob shadow and landing rings for the next two balls
      blob.position.x = S.x; blob.scale.set(.85 * cs, .85 * cs * .75, 1);
      const nxt = api.preview(S.index);
      rings.forEach((r, i) => { const n = nxt[i]; r.visible = !!n; if (n) { r.position.set(laneX(n.lane), .01, 1.3 * cs); const s = (i ? .62 : .78) * cs; r.scale.set(s, s, 1); ringMat[i].color.set(n.color); } });
    },
    render() { renderer.render(scene, camera); },
    dispose() { renderer.dispose(); },
  };
  return api;
}
