// The clown stage world: a big clown on a unicycle, white stage. A ball falls from the sky for every note; the right key rolls him under it
// and he catches it into a juggling loop of up to 6 balls (see juggle.js). When the loop is full the oldest ball is released backwards.
// Same API as the road world so the shared rows mode drives it. Rows are only read for their clear lane and bar: there are no hazards here.
import * as THREE from 'three';
import { registerSkin } from '../../engine/skins.js';
import { buildClown, poseArm, ballMesh, ARM } from './model.js';
import { createJuggler, rampCaps, BALL_COLORS } from './juggle.js';

registerSkin({ id: 'clown', label: 'Clown', weather: [] });

const LANEW = 3.2, KEY = 0.92, FALL = 2.6, OMEGA = 2.7, SLOTS = 16;
const ease = t => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

export function createClownWorld(canvas, { seed = 7, maxBalls = 6 } = {}) {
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
  const slots = Array.from({ length: SLOTS }, (_, i) => { const m = ballMesh(BALL_COLORS[i % 6]); m.visible = false; scene.add(m); return m; });
  const bShadow = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(disc, shadowMat); m.rotation.x = -Math.PI / 2; m.position.y = .006; m.visible = false; scene.add(m); return m; });
  const ringMat = [new THREE.MeshBasicMaterial({ color: BALL_COLORS[0], transparent: true, opacity: .9 }), new THREE.MeshBasicMaterial({ color: BALL_COLORS[1], transparent: true, opacity: .9 })];
  const rings = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 28), ringMat[i]); m.rotation.x = -Math.PI / 2; m.position.y = .01; scene.add(m); return m; });
  const conf = { n: 90, life: 0, pos: new Float32Array(270), vel: new Float32Array(270), col: new Float32Array(270) };
  conf.pts = new THREE.Points((() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(conf.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(conf.col, 3)); return g; })(), new THREE.PointsMaterial({ size: 6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
  conf.pts.frustumCulled = false; scene.add(conf.pts);

  const S = { lanes: 0, hw: 4.8, rows: [], caps: [], n: 0, index: 0, P: 0, vP: 0, lane: 1, x: 0, vx: 0, cs: 1, H: 6, topY: 8, theta: 0, catchTimer: { L: 9, R: 9 }, oops: 0, streak: 0, wob: 0, bounces: [], rel: [], vis: new Map(),
    fit: { W: 390, H: 844, KH: 200, LWpx: 390 } };
  const laneX = l => -S.hw + LANEW * (l + .5), listeners = [], emit = ev => listeners.forEach(fn => fn(ev));
  const J = { j: null }, brnd = (a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(seed + 11);
  const R0 = () => .36 * S.cs * 1.15, loopAmp = () => ARM.idle[0] * S.cs, loopLow = () => ARM.idle[1] * S.cs, loopHigh = () => S.cs * 1.7;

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
    const unitPx = (proj(1, 0, 0)[0] - proj(0, 0, 0)[0]) || 1;
    S.cs = clamp(.42 * RH / (unitPx * 4.3), .5, 3);                       // the clown is about 40% of the view tall, leaving a tall sky
    C.rig.scale.setScalar(S.cs);
    let lo2 = 0, hi2 = 80; for (let i = 0; i < 30; i++) { const m = (lo2 + hi2) / 2; (proj(0, m, 0)[1] > RH * .06) ? lo2 = m : hi2 = m; }
    S.topY = lo2; S.H = S.cs * 4.75;
    lines.clear();
    for (let l = 0; l <= S.lanes; l++) { const x = -S.hw + LANEW * l, m = new THREE.Mesh(new THREE.PlaneGeometry(.06, 40), new THREE.MeshBasicMaterial({ color: '#dcdce6' })); m.rotation.x = -Math.PI / 2; m.position.set(x, .002, -16); lines.add(m); }
  }

  function startJuggler(start) {
    J.j = createJuggler({ clearLane: i => S.rows[i]?.clear ?? 0, n: S.n, lanes: S.lanes, capAt: i => S.caps[Math.min(i, S.n - 1)] ?? 2 }); J.j.reset(start);
    S.vis.clear(); S.bounces.length = 0; S.rel.length = 0; S.streak = 0; S.oops = 0;
  }
  // loop position for a phase: a flattened figure of eight above the clown (higher on the left-to-right pass, lower on the way back)
  function loopPos(ph) { const c = Math.cos(ph), k = c > 0 ? 1 : .55; return { x: S.x + Math.sin(ph) * loopAmp(), y: loopLow() + c * c * k * loopHigh() }; }
  // a ball still falling: where it is when the world has eased to progress P
  function fallPos(t, P) {
    if (P < t - FALL) return null;
    const w = clamp((P - (t - FALL)) / FALL), y0 = S.topY + R0() * 3;
    return { x: laneX(S.rows[t]?.clear ?? 1), y: y0 + (S.H - y0) * Math.sin(w * Math.PI / 2) };
  }
  const posOf = v => { const p = loopPos(v.ph ?? 0), b = ease(clamp(v.blend)); return { x: v.cx + (p.x - v.cx) * b, y: v.cy + (p.y - v.cy) * b }; };
  function burst(n, y) {
    conf.life = 1; conf.pts.material.opacity = 1;
    for (let i = 0; i < n; i++) { const c = new THREE.Color(BALL_COLORS[i % 6]); conf.pos.set([S.x, y, 1], i * 3); conf.col.set([c.r, c.g, c.b], i * 3); const a = brnd() * 6.283, s = 4 + brnd() * 9; conf.vel[i * 3] = Math.cos(a) * s; conf.vel[i * 3 + 1] = 5 + brnd() * 10; conf.vel[i * 3 + 2] = brnd() * 3; }
    conf.pts.geometry.attributes.position.needsUpdate = true; conf.pts.geometry.attributes.color.needsUpdate = true;
  }

  let last = performance.now();
  const api = {
    scene, camera, defaultWeather: [], get lanes() { return S.lanes; }, get rowLength() { return 1; },
    setRows(rows, lanes) {
      S.rows = rows; S.n = rows.length; S.caps = rampCaps(rows, maxBalls); const fresh = lanes !== S.lanes; S.lanes = lanes; S.hw = lanes * LANEW / 2; S.lane = Math.min(S.lane, lanes - 1);
      if (fresh) fitCamera();
      S.x = laneX(S.lane); startJuggler(S.index); S.P = S.index;
    },
    layout(W, H, KH, LWpx) {
      S.fit = { W, H, KH, LWpx }; renderer.setSize(W, H - KH, false); canvas.style.width = W + 'px'; canvas.style.height = (H - KH) + 'px'; fitCamera();
    },
    /** The next two balls: lane and colour, for the numbered key badges. */
    preview(index) { return [0, 1].map(k => { const t = index + k, b = J.j?.get(t); return t < S.n && b && b.state === 'air' ? { lane: S.rows[t].clear, color: b.color } : null; }).filter(Boolean); },
    drive({ index, lane }) {
      const step = index - 1, r = J.j.press(step, lane); S.index = index; S.lane = lane;
      for (const b of r.released) { const v = S.vis.get(b.t); if (v) { const p = posOf(v); S.rel.push({ color: b.color, x: p.x, y: p.y, age: 0 }); S.vis.delete(b.t); } }
      if (r.hit) {
        S.catchTimer[laneX(lane) >= S.x ? 'R' : 'L'] = 0; S.streak++;
        S.vis.set(step, { cx: laneX(lane), cy: S.H, blend: 0, ph: undefined });
        if (S.streak % 8 === 0) burst(60, S.H * .5);
      } else {
        S.streak = 0; S.oops = 1.1; S.wob = 1;
        for (const d of r.dropped) { const v = S.vis.get(d.t); if (v) { const p = posOf(v); S.bounces.push({ color: d.color, x: p.x, y: p.y, vy: 2 + brnd() * 4, vx: (brnd() - .5) * 8, life: 2.2, hops: 0 }); S.vis.delete(d.t); } }
        if (r.ball) S.bounces.push({ color: r.ball.color, x: laneX(S.rows[step].clear), y: S.H, vy: 0, vx: (brnd() - .5) * 3, life: 1.8, hops: 0 });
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
      S.theta += OMEGA * dt;

      const R = C.rig; R.position.set(S.x, 0, 0);
      R.rotation.z = clamp(-S.vx * .05, -.3, .3) + Math.sin(t * 22) * .08 * S.wob; R.position.y = Math.abs(Math.sin(t * 2.2)) * .03 * cs;
      C.wheel.rotation.z -= S.vx * dt / .62; C.happy.visible = S.oops <= 0; C.oops.visible = S.oops > 0;

      let si = 0, ss = 0; const rr = R0(), reach = { L: null, R: null };
      const put = (color, x, y, z = .4, s = 1, shadow = false) => {
        if (si >= SLOTS) return; const m = slots[si++]; m.visible = true; m.material.color.set(color); m.position.set(x, y, z); m.rotation.set(t * 2 + si, t * 1.5, 0); m.scale.setScalar(rr * s);
        if (shadow && ss < 5) { const sh = bShadow[ss++]; sh.visible = true; sh.position.set(x, .006, z); const k = clamp(1 - y / (S.topY * 1.1), .2, 1); sh.scale.set(.55 * cs * k, .55 * cs * k * .8, 1); }
      };
      for (const m of slots) m.visible = false; for (const m of bShadow) m.visible = false;

      // falling balls
      for (let b = Math.max(0, S.index - 1); b <= Math.min(S.n - 1, S.index + 3); b++) {
        const ball = J.j.get(b); if (!ball || ball.state !== 'air') continue; const p = fallPos(b, S.P); if (p) put(ball.color, p.x, p.y, .4, 1, true);
      }
      // juggling loop: phases ease towards evenly spaced slots that keep turning
      const lp = J.j.inLoop(), m = lp.length;
      lp.forEach((ball, k) => {
        const v = S.vis.get(ball.t); if (!v) return; const target = S.theta + k * 2 * Math.PI / m;
        v.ph = v.ph === undefined ? target : v.ph + wrap(target - v.ph) * Math.min(1, dt * 7); v.blend = Math.min(1, v.blend + dt / .32);
        const p = posOf(v); put(ball.color, p.x, p.y, .4);
        const side = p.x >= S.x ? 'R' : 'L';
        if (v.blend < .7) { reach[side] = p; }                                           // reaching up for a fresh catch
        else if (p.y - loopLow() < .45 * cs && (!reach[side] || p.y < reach[side].y)) reach[side] = p;   // hand meets the ball at the bottom of its arc
      });
      // released balls drift backwards, rising, and shrink away
      for (let i = S.rel.length - 1; i >= 0; i--) { const q = S.rel[i]; q.age += dt; const a = q.age / 1.5; if (a >= 1) { S.rel.splice(i, 1); continue; } put(q.color, q.x + a * 1.2 * cs, q.y + a * 1.6 * cs, .4 - a * 26, 1 - a * .6); }
      // missed balls fall to the floor and bounce away
      for (let i = S.bounces.length - 1; i >= 0; i--) { const q = S.bounces[i]; q.vy -= 26 * cs * dt; q.y += q.vy * dt; q.x += q.vx * dt; q.life -= dt;
        if (q.y < rr) { q.y = rr; if (q.vy < 0) { q.vy = -q.vy * .55; q.hops++; if (q.hops > 3) q.vy = 0; } }
        if (q.life <= 0) S.bounces.splice(i, 1); else put(q.color, q.x, q.y, .4, clamp(q.life / .5), true); }

      // hands: idle pose and dip on catch, otherwise reach for the ball they are meeting
      for (const side of ['L', 'R']) {
        const idle = ARM.idle, sx = side === 'L' ? -1 : 1, dip = S.catchTimer[side] < .35 ? Math.sin(S.catchTimer[side] / .35 * Math.PI) * .4 : 0, bob = Math.sin(t * 2.6 + (sx > 0 ? 1.7 : 0)) * .06;
        let hx = idle[0] * sx, hy = idle[1] + bob - dip;
        if (reach[side]) { hx = (reach[side].x - S.x) / cs; hy = reach[side].y / cs - .2; }
        poseArm(C.arms[side], hx, Math.max(hy, 2.5));
      }
      if (conf.life > 0) { conf.life = Math.max(0, conf.life - dt * .7); conf.pts.material.opacity = conf.life; for (let i = 0; i < conf.n; i++) { conf.vel[i * 3 + 1] -= 16 * dt; conf.pos[i * 3] += conf.vel[i * 3] * dt; conf.pos[i * 3 + 1] += conf.vel[i * 3 + 1] * dt; conf.pos[i * 3 + 2] += conf.vel[i * 3 + 2] * dt; } conf.pts.geometry.attributes.position.needsUpdate = true; }
      blob.position.x = S.x; blob.scale.set(.85 * cs, .85 * cs * .75, 1);
      const nxt = api.preview(S.index);
      rings.forEach((r, i) => { const n = nxt[i]; r.visible = !!n; if (n) { r.position.set(laneX(n.lane), .01, .4); const s = (i ? .62 : .78) * cs; r.scale.set(s, s, 1); ringMat[i].color.set(n.color); } });
    },
    render() { renderer.render(scene, camera); },
    dispose() { renderer.dispose(); },
  };
  return api;
}
