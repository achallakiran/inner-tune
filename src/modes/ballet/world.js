// The ballet stage world: she faces the player on a theatre stage; the stage scrolls towards her one row per key press.
// Same API as the road and clown worlds so the shared rows mode drives it. The clear lane is where she may land; every other lane holds
// a circling NPC dancer (soft) or a set piece (hard). A right key dances one of the moves at your tempo; a wrong key is a quick stumble.
import * as THREE from 'three';
import { registerSkin } from '../../engine/skins.js';
import { buildDancer, bakeDancer, bakeProp, voxMat, applyPose, poseAt, stumbledPose, lerpPose, MOVES, PALETTES, REST, V, STUMBLE_DUR, Vox } from './dancer.js';

registerSkin({ id: 'ballet', label: 'Ballet', weather: [] });

const LANEW = 2.0, ROWZ = 4.4, KEYY = 0.9, AHEADROWS = 1;   // the stage is fixed: only the next two formations are on it
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const HARD_SHAPE = { ditch: 'pillar', log: 'pillar', car: 'pillar', rock: 'pedestal', barrier: 'pedestal' };

function planks() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#b98a52'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#a77a45'; g.fillRect(0, 0, 128, 3); g.fillRect(0, 64, 128, 3);
  g.fillStyle = '#c4985f'; for (let i = 0; i < 4; i++) g.fillRect(i * 32 + 14, 6, 2, 56), g.fillRect(i * 32 + 30, 70, 2, 56);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function curtainTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 8; const g = c.getContext('2d');
  for (let i = 0; i < 128; i++) { const k = .5 + .5 * Math.sin(i / 128 * Math.PI * 16); g.fillStyle = `rgb(${Math.round(110 + 40 * k)},${Math.round(24 + 14 * k)},${Math.round(48 + 18 * k)})`; g.fillRect(i, 0, 1, 8); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function chandelierGeo() {
  const v = new Vox().box(-1, 0, -1, 1, 14, 1, '#c9a24a').box(-5, -2, -5, 5, 0, 5, '#c9a24a').box(-18, -4, -2, 18, -2, 2, '#c9a24a').box(-2, -4, -18, 2, -2, 18, '#c9a24a');
  for (const [x, z] of [[-17, 0], [17, 0], [0, -17], [0, 17], [-8, 0], [8, 0], [0, 0]]) v.box(x - 1, -9, z - 1, x + 1, -4, z + 1, '#ffe27a').box(x - 1, -10, z - 1, x + 1, -9, z + 1, '#fff6c9');
  const g = v.geometry(); g.scale(V, V, V); return g;
}

export function createBalletWorld(canvas, { seed = 7 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .5, 200);
  scene.background = new THREE.Color('#1a1226'); scene.fog = new THREE.Fog("#1a1226", 26, 62);
  scene.add(new THREE.HemisphereLight('#ffeedd', '#4a3a66', 1.2)); const key = new THREE.DirectionalLight('#fff1d6', 1.5); key.position.set(-3, 9, 8); scene.add(key);

  const tex = planks(); tex.repeat.set(10, 30);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 120), new THREE.MeshLambertMaterial({ map: tex })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -50); scene.add(floor);
  const ctex = curtainTex(); ctex.repeat.set(10, 1);
  const wallMat = new THREE.MeshLambertMaterial({ map: ctex, side: THREE.DoubleSide });
  const wallL = new THREE.Mesh(new THREE.PlaneGeometry(120, 16), wallMat), wallR = new THREE.Mesh(new THREE.PlaneGeometry(120, 16), wallMat);
  for (const w of [wallL, wallR]) { w.rotation.y = Math.PI / 2; w.position.y = 8; scene.add(w); }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 16), wallMat); back.position.set(0, 8, -100); scene.add(back);
  const lamps = new THREE.MeshBasicMaterial({ vertexColors: true }), chGeo = chandelierGeo();
  for (const z of [-4, -13, -22, -31]) { const m = new THREE.Mesh(chGeo, lamps); m.position.set(0, 9, z); scene.add(m); }
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.9, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6d6', transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(cone);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32), new THREE.MeshBasicMaterial({ color: '#fff6d6', transparent: true, opacity: .2, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.position.y = .01; scene.add(pool);
  const rings = new THREE.Group(); scene.add(rings);

  const D = buildDancer(PALETTES.prima); scene.add(D.root);
  const npcGeo = [PALETTES.lilac, PALETTES.mint, { ...PALETTES.prima, hair: '#2a1a14', hair2: '#4a3022', tutuA: '#ffe2a8', tutuB: '#fff6e0', bodice: '#e8b04a', bodice2: '#ffd98a', shoe: '#ffe2a8' }]
    .map(p => bakeDancer(p, { Rfx: 1.2, Lfx: 1.0, Lhx: -.9, Lhz: 1.0, Lkx: 2.1, oy: 2.8, Rsz: 2.5, Lsz: 2.5, Rez: -.7, Lez: -.7, Rex: -.1, Lex: -.1 }));
  const propGeo = { pedestal: bakeProp('pedestal'), pillar: bakeProp('pillar') };

  const S = { lanes: 0, hw: 3, rows: [], n: 0, index: 0, P: 0, vP: 0, lane: 1, x: 0, vx: 0, shake: 0, fit: { W: 390, H: 844, KH: 200, LWpx: 390 },
    objs: new Map(), mi: 0, mt: 9, dur: 1, wrong: false, from: { ...REST }, bt: 1, last: 0, lastPress: 0, pose: { ...REST }, angry: 0 };
  const laneX = l => -S.hw + LANEW * (l + .5), listeners = [], emit = ev => listeners.forEach(fn => fn(ev));

  function fitCamera() {
    const { W, H, KH, LWpx } = S.fit, RH = H - KH;
    camera.aspect = W / RH; camera.clearViewOffset();
    camera.position.set(0, 3.1, 10.5); camera.lookAt(0, 1.5, -6); camera.updateMatrixWorld(true);
    const proj = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * RH]; };
    let lo = 8, hi = 100;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; camera.fov = m; camera.updateProjectionMatrix(); const a = proj(-S.hw, 0, 0), b = proj(S.hw, 0, 0); (b[0] - a[0] > LWpx) ? lo = m : hi = m; }
    let dy = 0;
    for (let i = 0; i < 6; i++) { camera.setViewOffset(W, RH, 0, dy, W, RH); camera.updateMatrixWorld(true); dy += proj(0, 0, 0)[1] - RH * KEYY; }
    camera.setViewOffset(W, RH, 0, dy, W, RH);
  }
  function buildRings() { rings.clear(); for (let l = 0; l < S.lanes; l++) { const r = new THREE.Mesh(new THREE.RingGeometry(.6, .7, 36), new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: .5 })); r.rotation.x = -Math.PI / 2; r.position.set(laneX(l), .02, 0); rings.add(r); } wallL.position.x = -S.hw - 4; wallR.position.x = S.hw + 4; }

  function clearObjs() { for (const list of S.objs.values()) for (const o of list) scene.remove(o.mesh); S.objs.clear(); }
  function stream() {
    const r0 = Math.max(0, Math.floor(S.P) - 1), r1 = Math.min(S.n - 1, Math.floor(S.P) + AHEADROWS);
    for (let r = r0; r <= r1; r++) {
      if (S.objs.has(r)) continue; const rnd = rng(seed * 131 + r * 977), list = [];
      S.rows[r].haz.forEach((kind, l) => {
        if (!kind) return; const hard = HARD_SHAPE[kind] !== undefined, mesh = new THREE.Mesh(hard ? propGeo[HARD_SHAPE[kind]] : npcGeo[Math.floor(rnd() * 3)], voxMat);
        scene.add(mesh); list.push({ mesh, lane: l, kind, hard, ph: rnd() * 6.283, sp: .9 + rnd() * .8, kick: -1, dir: l < S.rows[r].clear ? -1 : 1 });
      });
      S.objs.set(r, list);
    }
    for (const [r, list] of [...S.objs]) if (r < r0 || r > r1) { for (const o of list) scene.remove(o.mesh); S.objs.delete(r); }
  }

  function pick(step) { const r = rng(seed * 55 + step * 7919)(); let i = Math.floor(r * MOVES.length); if (i === S.mi) i = (i + 1) % MOVES.length; return i; }
  let last = performance.now();
  const api = {
    scene, camera, defaultWeather: [], get lanes() { return S.lanes; }, get rowLength() { return ROWZ; },
    setRows(rows, lanes) {
      S.rows = rows; S.n = rows.length; const fresh = lanes !== S.lanes; S.lanes = lanes; S.hw = lanes * LANEW / 2; S.lane = Math.min(S.lane, lanes - 1);
      if (fresh) { buildRings(); fitCamera(); } clearObjs(); S.x = laneX(S.lane); S.P = S.index; stream();
    },
    layout(W, H, KH, LWpx) { S.fit = { W, H, KH, LWpx }; renderer.setSize(W, H - KH, false); canvas.style.width = W + 'px'; canvas.style.height = (H - KH) + 'px'; fitCamera(); },
    drive({ index, lane, clearLane, kind = null, outcome = 'clear' }) {
      const step = index - 1, now = performance.now() / 1000, gap = S.lastPress ? now - S.lastPress : .8; S.lastPress = now;
      S.from = { ...S.pose }; S.bt = 0; S.mi = pick(step); S.mt = 0;
      if (outcome === 'clear') { S.wrong = false; S.dur = clamp(gap * 1.1, .45, 1.25); }
      else {
        S.wrong = true; S.dur = STUMBLE_DUR; S.shake = outcome === 'hard' ? .8 : .25;
        for (const o of S.objs.get(step) ?? []) if (o.lane === lane) o.kick = 0;
        emit({ kind, hard: outcome === 'hard', strength: outcome === 'hard' ? 1.2 : .5 });
      }
      S.index = index; S.lane = outcome === 'hard' ? clearLane : lane;
    },
    teleport(index, lane) { S.index = index; S.lane = lane; S.x = laneX(lane); S.vx = 0; S.P = index; S.vP = 0; S.mt = 9; S.wrong = false; clearObjs(); stream(); },
    onContact(fn) { listeners.push(fn); },
    setPixelRatio(r) { renderer.setPixelRatio(r); },
    stats() { return { ...renderer.info.render, rows: S.objs.size }; },
    update(now = performance.now()) {
      const dt = Math.min(.05, (now - last) / 1000); last = now; if (!S.n) return; const t = now / 1000;
      const K = 46, C = 2 * Math.sqrt(K);
      S.vP += ((S.index - S.P) * K - S.vP * C) * dt; S.P += S.vP * dt;
      S.vx += ((laneX(S.lane) - S.x) * 70 - S.vx * 2 * Math.sqrt(70)) * dt; S.x += S.vx * dt;
      S.mt += dt; S.bt += dt; S.shake = Math.max(0, S.shake - dt * 1.4);

      // the dancer: the move's pose at your tempo, blended in from wherever she was
      const m = MOVES[S.mi]; let target = REST;
      if (S.mt < 8) target = S.wrong ? stumbledPose(m, S.mt) : poseAt(m, Math.min(1, S.mt / S.dur) * m.dur);
      const p = lerpPose(S.from, { ...REST, ...target }, ease(clamp(S.bt / .1)));
      p.pl += clamp(-S.vx * .03, -.25, .25); p.oy += Math.sin(t * 2.6) * .15; S.pose = { ...p };
      applyPose(D, p); D.root.position.x += S.x; D.root.position.z += .05;
      const angry = S.wrong && S.mt / S.dur > .2 && S.mt < S.dur + .15; D.faceHappy.visible = !angry; D.faceAngry.visible = angry;

      // stage: scrolling planks, chandeliers, hazards, spotlight
      for (const [r, list] of S.objs) {
        const dz = -ROWZ * (r + 1 - S.P);
        for (const o of list) {
          const m2 = o.mesh; m2.visible = dz < 3.2; if (!m2.visible) continue;
          let x = laneX(o.lane), y = 0, rz = 0; const walk = Math.min(1, Math.abs(S.vP) * .6);
          m2.scale.setScalar(clamp((dz + 11) / 3)); if (dz > 0) x += Math.sign(x || 1) * dz * 1.4;   // they leave to the wings once she has passed
          if (!o.hard) { const a = t * o.sp + o.ph; x += Math.cos(a) * .4; m2.position.z = dz + Math.sin(a) * .3; m2.rotation.y = -a + Math.PI; y = Math.abs(Math.sin(t * 5 + o.ph)) * (.06 + walk * .1); } else { m2.position.z = dz; m2.rotation.y = 0; }
          if (o.kick >= 0) { o.kick = Math.min(1.5, o.kick + dt * 2.5); const k = 1 - Math.exp(-o.kick * 3); x += o.dir * k * 1.1; rz = -o.dir * k * .5; }
          m2.position.x = x; m2.position.y = y; m2.rotation.z = rz;
        }
      }
      cone.position.set(S.x, 4.6, -.4); pool.position.x = S.x;
      for (let l = 0; l < rings.children.length; l++) rings.children[l].material.opacity = l === S.lane ? 1 : .45;
      const sh = S.shake * .25; camera.position.x = Math.sin(t * 61) * sh; camera.position.y = 3.1 + Math.sin(t * 53) * sh * .6;
      const idx = Math.floor(S.P * 2); if (idx !== api._li) { api._li = idx; stream(); }
    },
    render() { renderer.render(scene, camera); },
    dispose() { renderer.dispose(); },
  };
  return api;
}
