// The ballet stage world: a fixed theatre stage. Each bar is danced in a formation (circle, line or cross-through) chosen by formations.js.
// Two partner dancers copy her step; extra dancers orbit, sway or cross and turn translucent when they pass in front of her.
// Same API as the road and clown worlds so the shared rows mode drives it. The clear lane is where she may land; every other lane holds
// a circling NPC dancer (soft) or a set piece (hard). A right key dances one of the moves at your tempo; a wrong key is a quick stumble.
import * as THREE from 'three';
import { registerSkin } from '../../engine/skins.js';
import { FORMS, planFormations } from './formations.js';
import { buildDancer, bakeDancer, bakeProp, voxMat, applyPose, poseAt, stumbledPose, lerpPose, MOVES, PALETTES, REST, V, STUMBLE_DUR, Vox } from './dancer.js';

registerSkin({ id: 'ballet', label: 'Ballet', weather: [] });

const LANEW = 2.0, NZ = 3.2, KEYY = 0.9, RZ = 2.6, DECOR = 3, CAMY = 6.8;   // NZ: depth between the row she is on and the row ahead
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), damp = (k, dt) => 1 - Math.exp(-k * dt);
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
  const decalMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false });
  const ell = new THREE.Mesh(new THREE.RingGeometry(.985, 1, 72), decalMat('#ffd34d')); ell.rotation.x = -Math.PI / 2; scene.add(ell);       // the circle on the floor
  const lineD = new THREE.Mesh(new THREE.PlaneGeometry(1, .09), decalMat('#ffd34d')); lineD.rotation.x = -Math.PI / 2; scene.add(lineD);      // the line
  const crossH = new THREE.Mesh(new THREE.PlaneGeometry(1, .09), decalMat('#ffd34d')), crossV = new THREE.Mesh(new THREE.PlaneGeometry(.09, 1), decalMat('#ffd34d'));
  for (const c of [crossH, crossV]) { c.rotation.x = -Math.PI / 2; scene.add(c); }
  const landRing = new THREE.Mesh(new THREE.RingGeometry(.5, .66, 36), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false })); landRing.rotation.x = -Math.PI / 2; scene.add(landRing);

  const D = buildDancer(PALETTES.prima); scene.add(D.root);
  const partners = [buildDancer(PALETTES.lilac), buildDancer(PALETTES.mint)]; for (const p of partners) scene.add(p.root);   // the two who dance the same steps beside her
  const NPOSE = { Rfx: 1.2, Lfx: 1.0, Lhx: -.9, Lhz: 1.0, Lkx: 2.1, oy: 2.8, Rsz: 2.5, Lsz: 2.5, Rez: -.7, Lez: -.7, Rex: -.1, Lex: -.1 };
  const npcGeo = [PALETTES.lilac, PALETTES.mint, { ...PALETTES.prima, hair: '#2a1a14', hair2: '#4a3022', tutuA: '#ffe2a8', tutuB: '#fff6e0', bodice: '#e8b04a', bodice2: '#ffd98a', shoe: '#ffe2a8' }].map(p => bakeDancer(p, NPOSE));
  const propGeo = { pedestal: bakeProp('pedestal'), pillar: bakeProp('pillar') };
  const mk = (geo) => { const m = new THREE.Mesh(geo, voxMat.clone()); scene.add(m); return m; };
  const setA = (m, a) => { m.material.opacity = a; m.material.transparent = a < .995; m.material.depthWrite = a >= .995; m.visible = a > .02; };
  const decor = Array.from({ length: DECOR }, (_, i) => ({ mesh: mk(npcGeo[i % 3]), x: 0, z: -4, a: 1 }));

  const S = { lanes: 0, hw: 3, RX: 3.9, rows: [], forms: [], n: 0, index: 0, lane: 1, x: 0, z: 0, vx: 0, shake: 0, fit: { W: 390, H: 844, KH: 200, LWpx: 390 },
    objs: new Map(), mi: 0, mt: 9, dur: 1, pdur: 1, wrong: false, from: { ...REST }, pfrom: { ...REST }, ppose: { ...REST }, bt: 1, lastPress: 0, gap: .8, spd: .6, ph: 0,
    pose: { ...REST }, arcw: 1, fw: [1, 0, 0], px: [0, 0], form: 0 };
  const laneX = l => -S.hw + LANEW * (l + .5), listeners = [], emit = ev => listeners.forEach(fn => fn(ev));
  const CZ = -RZ;
  const zOf = (x, layer, arc) => arc * (CZ + RZ * Math.sqrt(Math.max(0, 1 - (x / S.RX) ** 2))) - layer * NZ;   // the ring's front arc, or a straight line

  function fitCamera() {
    const { W, H, KH, LWpx } = S.fit, RH = H - KH;
    camera.aspect = W / RH; camera.clearViewOffset();
    camera.position.set(0, CAMY, 10.5); camera.lookAt(0, .3, -3.5); camera.updateMatrixWorld(true);
    const proj = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * RH]; };
    let lo = 8, hi = 100;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; camera.fov = m; camera.updateProjectionMatrix(); const a = proj(-S.hw, 0, 0), b = proj(S.hw, 0, 0); (b[0] - a[0] > LWpx) ? lo = m : hi = m; }
    let dy = 0;
    for (let i = 0; i < 6; i++) { camera.setViewOffset(W, RH, 0, dy, W, RH); camera.updateMatrixWorld(true); dy += proj(0, 0, 0)[1] - RH * KEYY; }
    camera.setViewOffset(W, RH, 0, dy, W, RH);
  }
  function buildRings() {
    for (const r of [...rings.children]) { r.material.dispose(); } rings.clear();
    for (let l = 0; l < S.lanes; l++) { const r = new THREE.Mesh(new THREE.RingGeometry(.6, .7, 36), new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: .5 })); r.rotation.x = -Math.PI / 2; rings.add(r); }
    S.RX = S.hw + .9; wallL.position.x = -S.hw - 4; wallR.position.x = S.hw + 4;
    ell.scale.set(S.RX, RZ, 1); ell.position.set(0, .012, CZ);
    lineD.scale.x = S.hw * 2; lineD.position.set(0, .012, 0); crossH.scale.x = S.hw * 2; crossH.position.set(0, .012, -1.4); crossV.scale.y = 6; crossV.position.set(0, .012, -2.2);
  }

  function disposeObj(o) { scene.remove(o.mesh); o.mesh.material.dispose(); }
  function clearObjs() { for (const list of S.objs.values()) list.forEach(disposeObj); S.objs.clear(); }
  function stream(spawn) {
    const r0 = Math.max(0, S.index - 1), r1 = Math.min(S.n - 1, S.index);
    for (let r = r0; r <= r1; r++) {
      if (S.objs.has(r)) continue; const rnd = rng(seed * 131 + r * 977), list = [];
      S.rows[r].haz.forEach((kind, l) => {
        if (!kind) return; const hard = HARD_SHAPE[kind] !== undefined, mesh = mk(hard ? propGeo[HARD_SHAPE[kind]] : npcGeo[Math.floor(rnd() * 3)]);
        list.push({ mesh, lane: l, kind, hard, ph: rnd() * 6.283, sp: .8 + rnd() * .5, dir: rnd() < .5 ? -1 : 1, kick: -1, x: 0, z: 0, a: 0, fresh: true, spawn: spawn && r === S.index, kd: l < S.rows[r].clear ? -1 : 1 });
      });
      S.objs.set(r, list);
    }
    for (const [r, list] of [...S.objs]) if (r < S.index - 3 || r > S.index) { list.forEach(disposeObj); S.objs.delete(r); }
  }

  function pick(step) { const r = rng(seed * 55 + step * 7919)(); let i = Math.floor(r * MOVES.length); if (i === S.mi) i = (i + 1) % MOVES.length; return i; }
  let last = performance.now();
  const api = {
    scene, camera, defaultWeather: [], get lanes() { return S.lanes; }, get rowLength() { return NZ; }, get formation() { return FORMS[S.form].name; }, get formations() { return S.forms; },
    setRows(rows, lanes) {
      S.rows = rows; S.n = rows.length; S.forms = planFormations(rows, seed); const fresh = lanes !== S.lanes; S.lanes = lanes; S.hw = lanes * LANEW / 2; S.lane = Math.min(S.lane, lanes - 1);
      if (fresh) { buildRings(); fitCamera(); } clearObjs(); S.x = laneX(S.lane); S.px = [S.x - 1.2, S.x + 1.2]; stream(false);
    },
    layout(W, H, KH, LWpx) { S.fit = { W, H, KH, LWpx }; renderer.setSize(W, H - KH, false); canvas.style.width = W + 'px'; canvas.style.height = (H - KH) + 'px'; fitCamera(); },
    drive({ index, lane, clearLane, kind = null, outcome = 'clear' }) {
      const step = index - 1, now = performance.now() / 1000, gap = S.lastPress ? now - S.lastPress : .8; S.lastPress = now; S.gap = gap;
      S.from = { ...S.pose }; S.pfrom = { ...S.ppose }; S.bt = 0; S.mi = pick(step); S.mt = 0; S.pdur = clamp(gap * 1.1, .45, 1.25);
      if (outcome === 'clear') { S.wrong = false; S.dur = S.pdur; }
      else {
        S.wrong = true; S.dur = STUMBLE_DUR; S.shake = outcome === 'hard' ? .8 : .25;
        for (const o of S.objs.get(step) ?? []) if (o.lane === lane) o.kick = 0;
        emit({ kind, hard: outcome === 'hard', strength: outcome === 'hard' ? 1.2 : .5 });
      }
      S.index = index; S.lane = outcome === 'hard' ? clearLane : lane; stream(true);
    },
    teleport(index, lane) { S.index = index; S.lane = lane; S.x = laneX(lane); S.vx = 0; S.mt = 9; S.wrong = false; clearObjs(); stream(false); },
    onContact(fn) { listeners.push(fn); },
    setPixelRatio(r) { renderer.setPixelRatio(r); },
    stats() { return { ...renderer.info.render, rows: S.objs.size }; },
    update(now = performance.now()) {
      const dt = Math.min(.05, (now - last) / 1000); last = now; if (!S.n) return; const t = now / 1000;
      S.vx += ((laneX(S.lane) - S.x) * 70 - S.vx * 2 * Math.sqrt(70)) * dt; S.x += S.vx * dt;
      S.mt += dt; S.bt += dt; S.shake = Math.max(0, S.shake - dt * 1.4);
      // the dance runs at the tempo of your key presses
      S.spd += ((t - S.lastPress < 1.6 ? clamp(1 / Math.max(.2, S.gap), .6, 3.2) : .6) - S.spd) * damp(2, dt); S.ph += dt * (.45 + .35 * S.spd);
      const fNow = S.forms[clamp(S.index - 1, 0, S.n - 1)] | 0; S.form = fNow;
      for (let f = 0; f < 3; f++) S.fw[f] += ((f === fNow ? 1 : 0) - S.fw[f]) * damp(5, dt);
      S.arcw += (FORMS[fNow].arc - S.arcw) * damp(6, dt);
      S.z += (zOf(laneX(S.lane), 0, S.arcw) - S.z) * damp(8, dt);

      const sc = S.lanes <= 3 ? .8 : 1;
      // the dancer: the move's pose at your tempo, blended in from wherever she was
      const m = MOVES[S.mi]; let target = REST;
      if (S.mt < 8) target = S.wrong ? stumbledPose(m, S.mt) : poseAt(m, Math.min(1, S.mt / S.dur) * m.dur);
      const p = lerpPose(S.from, { ...REST, ...target }, ease(clamp(S.bt / .1)));
      p.pl += clamp(-S.vx * .03, -.25, .25); p.oy += Math.sin(t * 2.6) * .15; S.pose = { ...p };
      applyPose(D, p); D.root.position.x += S.x; D.root.position.z += S.z + .05; D.root.scale.setScalar(sc);
      const angry = S.wrong && S.mt / S.dur > .2 && S.mt < S.dur + .15; D.faceHappy.visible = !angry; D.faceAngry.visible = angry;

      // the two partners always dance the step she should be dancing (even when she stumbles it), a little behind her in a V
      const pt = S.mt < 8 ? poseAt(m, Math.min(1, S.mt / S.pdur) * m.dur) : REST, pp = lerpPose(S.pfrom, { ...REST, ...pt }, ease(clamp(S.bt / .1)));
      pp.oy += Math.sin(t * 2.6 + 1) * .15; S.ppose = { ...pp };
      partners.forEach((P, i) => {
        const side = i ? 1 : -1, swing = fNow === 2 ? Math.cos(S.ph * .9) : 1, want = S.x + side * 1.3 * swing;
        S.px[i] += (clamp(want, -S.hw - .3, S.hw + .3) - S.px[i]) * damp(5, dt);
        applyPose(P, pp); P.root.position.x += S.px[i]; P.root.position.z += S.z - 1.5 - (fNow === 2 ? .35 * (1 - swing * side * (i ? -1 : 1)) * 0 : 0);
        P.root.scale.setScalar(sc); P.faceHappy.visible = true; P.faceAngry.visible = false;
      });

      // dancers on the stage: the row she is on (layer 0) and the row ahead (layer 1); passed rows leave to the wings
      for (const [r, list] of S.objs) {
        const layer = r - (S.index - 1), f = S.forms[r] | 0, arc = FORMS[f].arc;
        for (const o of list) {
          const lx = laneX(o.lane), wing = (lx < 0 ? -1 : 1) * (S.hw + 3.5); let tx = lx, tz = zOf(lx, Math.max(layer, 0), arc), ta = 1, ry = 0, y = 0, rz = 0;
          if (layer < 0) { tx = wing; ta = 0; }
          else if (!o.hard) {
            const a = S.ph * 1.6 * o.sp + o.ph;
            if (f === 0) { tx += Math.cos(a) * .4; tz += Math.sin(a) * .3; ry = Math.atan2(-Math.sin(a) * .4, Math.cos(a) * .3); }
            else if (f === 1) { tx += Math.sin(a) * .45; ry = .35 * Math.cos(a); }
            else ry = a * 2 * o.dir;
            y = Math.abs(Math.sin(t * 5 + o.ph)) * (.05 + Math.min(1, S.spd * .3) * .08);
          }
          if (o.fresh) { o.fresh = false; if (o.spawn) { o.x = wing; o.z = tz - 1; o.a = 0; } else { o.x = tx; o.z = tz; o.a = ta; } }
          if (o.kick >= 0) { o.kick = Math.min(1.5, o.kick + dt * 2.5); const k = 1 - Math.exp(-o.kick * 3); tx += o.kd * k * 1.1; rz = -o.kd * k * .5; }
          o.x += (tx - o.x) * damp(10, dt); o.z += (tz - o.z) * damp(10, dt);
          const occl = o.z > S.z + .15 && Math.abs(o.x - S.x) < 1.15 ? .28 : 1;          // anyone passing in front of her turns translucent
          o.a += (ta * occl - o.a) * damp(9, dt); setA(o.mesh, o.a);
          o.mesh.position.set(o.x, y, o.z); o.mesh.rotation.set(0, ry, rz); o.mesh.scale.setScalar(sc);
        }
      }

      // the extra dancers: orbit the ring, sway in a back line, or cross through the centre
      const RXd = S.RX + .9, RZd = RZ + 1.2, f2 = fNow;
      decor.forEach((d, i) => {
        let tx, tz, ry = 0;
        if (f2 === 0) { const al = S.ph + i * Math.PI * 2 / DECOR; tx = RXd * Math.sin(al); tz = CZ + RZd * Math.cos(al); ry = Math.atan2(RXd * Math.cos(al), -RZd * Math.sin(al)); }
        else if (f2 === 1) { const q = S.ph * 1.7 + i * .8; tx = -S.hw + (i + .5) * (2 * S.hw / DECOR) + Math.sin(q) * .5; tz = -3.9; ry = .3 * Math.sin(q + 1); }
        else { const dir = i % 2 ? 1 : -1, q = S.ph * .55 + (i >> 1) * 1.1; tx = dir * (S.hw + .8) * Math.sin(q); tz = i % 2 ? -1.9 : -4.4; ry = Math.sign(dir * Math.cos(q)) * 1.1; }
        if (d.init !== true) { d.init = true; d.x = tx; d.z = tz; }
        d.x += (tx - d.x) * damp(5, dt); d.z += (tz - d.z) * damp(5, dt);
        if (i >= (S.lanes <= 3 ? 1 : DECOR)) d.a = 0; else d.a += ((d.z > S.z + .15 && Math.abs(d.x - S.x) < 1.3 ? .28 : 1) - d.a) * damp(9, dt); setA(d.mesh, d.a);
        d.mesh.position.set(d.x, Math.abs(Math.sin(t * 5 + i)) * .06, d.z); d.mesh.rotation.y = ry; d.mesh.scale.setScalar(sc);
      });

      // floor marks, lane rings, the ring the next row asks for
      ell.material.opacity = .5 * S.fw[0]; lineD.material.opacity = .35 * S.fw[1]; crossH.material.opacity = crossV.material.opacity = .3 * S.fw[2];
      for (let l = 0; l < rings.children.length; l++) { const rg = rings.children[l]; rg.position.set(laneX(l), .02, zOf(laneX(l), 0, S.arcw)); rg.material.opacity = l === S.lane ? 1 : .45; }
      const nr = S.rows[S.index]; landRing.visible = !!nr;
      if (nr) { const x = laneX(nr.clear); landRing.position.set(x, .03, zOf(x, 1, FORMS[S.forms[S.index] | 0].arc)); landRing.scale.setScalar(1 + .1 * Math.sin(t * 5)); }
      cone.position.set(S.x, 4.6, S.z - .4); pool.position.set(S.x, .01, S.z);
      const sh = S.shake * .25; camera.position.x = Math.sin(t * 61) * sh; camera.position.y = CAMY + Math.sin(t * 53) * sh * .6;
    },
    render() { renderer.render(scene, camera); },
    dispose() { renderer.dispose(); },
  };
  return api;
}
