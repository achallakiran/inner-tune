// Title screen as a car game: ADA Studios intro, then a night road. Press the green key and the car drives straight to three gates
// (left Start, middle Tutorial, right My Tunes), each in the colour of its piano key. My Tunes is a road of card banners:
// category keys switch the set, the car steers left/right through the cards and drives through the one it picks.
import * as THREE from 'three';
import { playAdaIntro } from '../../modules/ada-intro/ada-intro.js';
import { createPiano } from '../lane/ui/piano.js';
import { createLaneWorld } from '../lane/world/world.js';
import { LANEW } from '../lane/world/kit.js';
import { unlockAudio } from '../core/audio.js';
import { LEVELS } from '../lane/levels.js';
import { CAMPAIGN, GENRES, STAGES, pickNext } from '../config/campaign.js';
import { load } from '../config/save.js';
import { createKeyMenu } from '../lib/keymenu.js';

const $ = id => document.getElementById(id), SAVE = load();
window.ITNative?.ads.start();
await document.fonts.load('60px Bangers').catch(() => {});

// ---- the road: the real Lane Drive world with an empty course; the car is driven by calling world.drive
const COL = { blue: '#4da6ff', green: '#4df08a', gold: '#ffd34d', violet: '#b57bff', orange: '#ffa94d' };
const world = createLaneWorld($('world'), { palette: 'night', character: 'car', carColor: '#ff5a3c' });
world.setRows(Array.from({ length: 700 }, () => ({ clear: 1, haz: [null, null, null], step: { m: 60, a: [] }, bar: 0 })), 3);
const HW = 4.8, laneX = l => -HW + LANEW * (l + .5), rowZ = r => -world.rowLength * r;
let piano, km, sh, inTunes = false;
const shape = () => { const w = innerWidth, h = innerHeight, portrait = h > w, KH = portrait ? Math.round(h * .24) : Math.min(130, Math.max(80, Math.round(h * .25))); return { w, h, KH, LW: portrait ? w : Math.min(w * .62, 640) }; };
function layout() {
  sh = shape(); piano = piano ?? createPiano($('piano'), () => {}); km = km ?? createKeyMenu({ piano, root: $('piano') });
  world.layout(sh.w, sh.h, sh.KH, sh.LW); piano.layout(sh.w, sh.KH, sh.LW, inTunes ? 5 : 3, inTunes); piano.setClear(-1); km.refresh(); drawGates();
}

// ---- banners: a gate (title) or a card (My Tunes) standing across a lane, in the colour of its key
const gates = new THREE.Group(); world.scene.add(gates);
let gateRow = 0, spec = [], sel = -1, born = 0;
function tex(text, sub, color, locked) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.beginPath(); g.roundRect(10, 10, 492, 236, 30); g.fillStyle = locked ? '#2a3162' : color; g.fill(); g.lineWidth = 12; g.strokeStyle = '#14110f'; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = locked ? '#8a93c8' : '#14110f';
  let size = 104; do { g.font = `${size}px Bangers, Impact, sans-serif`; size -= 6; } while (g.measureText(text).width > 430 && size > 30);
  g.fillText(text, 256, sub ? 108 : 128);
  if (sub) { g.font = '46px Bangers, Impact, sans-serif'; g.fillStyle = locked ? '#5d6594' : 'rgba(20,17,15,.75)'; g.fillText(sub, 256, 190); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const ink = new THREE.MeshBasicMaterial({ color: '#14110f' });
function drawGates() {
  for (const ch of [...gates.children]) { gates.remove(ch); ch.traverse(o => { o.material?.map?.dispose(); if (o.material && o.material !== ink) o.material.dispose(); }); }
  spec.forEach((s, l) => {
    if (!s) return; const g = new THREE.Group(), x = laneX(l), w = LANEW * .98, h = w * .5, y = 6.4;
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(s.text, s.sub, s.color, s.locked), transparent: true })); ban.position.set(0, y, 0); g.add(ban);
    for (const sx of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.16, y + h / 2, .16), ink); post.position.set(sx * w / 2, (y + h / 2) / 2, 0); g.add(post); }
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(LANEW * .9, 7), new THREE.MeshBasicMaterial({ color: s.locked ? '#3a4278' : s.color, transparent: true, opacity: s.locked ? .35 : .5, depthWrite: false })); pad.rotation.x = -Math.PI / 2; pad.position.set(0, .06, 1.6); g.add(pad);
    g.position.set(x, 0, rowZ(gateRow)); g.userData = { ban, pad, base: 1 }; gates.add(g);
  });
  gates.visible = spec.length > 0;
}
function setGates(row, list) { gateRow = row; spec = list; sel = -1; born = performance.now(); drawGates(); }
function pop(l) { const g = gates.children[l]; if (g) g.userData.pop = performance.now(); }

// ---- driving
let idx = 0, lane = 1, mode = 'idle', timer = 0;
const drive = () => world.drive({ index: idx, lane, clearLane: lane });
function cruise(to, then) {   // straight ahead, easing up to speed
  clearTimeout(timer);
  const tick = () => { if (idx >= to) return then?.(); idx++; drive(); timer = setTimeout(tick, Math.max(210, 400 - (to - idx > 4 ? idx * 12 : -40 * (4 - (to - idx))))); };
  tick();
}
const go = url => { mode = 'leaving'; km.hide(); document.body.classList.add('leaving'); sessionStorage.setItem('it.veil', '1'); setTimeout(() => { location.href = url; }, 700); };

// ---- title: green key to drive, then Start / Tutorial / My Tunes
function toIdle() {
  clearTimeout(timer); mode = 'idle'; inTunes = false; $('tunes').classList.remove('on'); layout();
  idx = 0; lane = 1; world.teleport(0, 1); setGates(0, []); $('title').classList.remove('away');
  km.show([{ at: 'M', label: 'Press the green key', color: COL.green, note: 64, size: 'big', wide: true, onPick: start }]);
}
function start() {
  if (mode !== 'idle') return; mode = 'cruise'; unlockAudio(); km.hide(); $('title').classList.add('away');
  const G = 17; setGates(G, [
    { text: 'Start', sub: 'New game', color: COL.green }, { text: 'Tutorial', sub: 'Learn to drive', color: COL.blue }, { text: 'My Tunes', sub: 'Your songs', color: COL.gold }]);
  gates.visible = false; const reveal = setInterval(() => { if (idx >= 7) { gates.visible = true; born = performance.now(); clearInterval(reveal); } }, 100);
  cruise(G - 2, () => { gates.visible = true; titleKeys(); });
}
function titleKeys() {
  mode = 'choose';
  const choose = (l, run) => () => { if (mode !== 'choose') return; mode = 'leaving'; km.hide(); lane = l; idx++; drive(); cruise(gateRow + 3, run); };
  km.show([
    { at: 'L', label: 'Start', color: COL.green, note: 60, onPick: choose(0, () => go(!SAVE.tutorial ? 'lane.html?tutorial=1&then=new' : 'lane.html?s=' + pickNext(SAVE).id)) },
    { at: 'M', label: 'Tutorial', color: COL.blue, note: 64, onPick: choose(1, () => go('lane.html?tutorial=1')) },
    { at: 'R', label: 'My Tunes', color: COL.gold, note: 67, onPick: choose(2, enterTunes) },
  ]);
}

// ---- My Tunes: cards across the road. L / black-left: category. Middle: car left. Black-right: go. Right: car right.
let gi = 0, w = 0;
const genres = () => GENRES.filter(g => CAMPAIGN.some(e => e.genre === g.id));
const items = () => CAMPAIGN.filter(e => e.genre === genres()[gi].id);
const meta = id => LEVELS.find(l => l.id === id) ?? { title: id, composer: '' };
function cards() {
  const it = items();
  return [0, 1, 2].map(l => { const e = it[w + l]; if (!e) return null; const u = SAVE.unlocked[e.id], st = STAGES[e.stage]?.label ?? '';
    return u ? { text: meta(e.id).title, sub: `${st} · ${u.best.toLocaleString('en-US')}`, color: COL.gold, id: e.id } : { text: '? ? ?', sub: `${st} · locked`, color: '#fff', locked: true, id: e.id }; });
}
function drawHeader() {
  const gs = genres(), it = items(); $('tGenre').textContent = gs[gi].label;
  $('tCount').textContent = `${it.filter(e => SAVE.unlocked[e.id]).length} of ${it.length} unlocked`;
  $('tDots').innerHTML = gs.map((_, k) => `<i class="${k === gi ? 'on' : ''}"></i>`).join('');
}
function refreshCards(all) { setGates(gateRow, cards()); sel = -1; drawHeader(); if (all) [0, 1, 2].forEach(pop); else pop(lane); }
function enterTunes() {
  inTunes = true; gi = 0; w = 0; lane = 1; mode = 'tunes'; $('tunes').classList.add('on'); layout();
  const C = idx + 12; setGates(C, []); drawHeader(); const reveal = setInterval(() => { if (idx >= C - 7) { clearInterval(reveal); setGates(C, cards()); [0, 1, 2].forEach(pop); } }, 100);
  cruise(C - 2, () => { mode = 'tunes'; tunesKeys(); });
}
function tunesKeys() {
  const n = () => items().length, maxLane = () => Math.min(2, n() - 1);
  const side = d => () => { if (d < 0 ? lane > 0 : lane < maxLane()) lane += d; else w = Math.max(0, Math.min(n() - 3, w + d)); if (lane > maxLane()) lane = maxLane(); idx = idx; drive(); setGates(gateRow, cards()); drawHeader(); pop(lane); };
  const cat = d => () => { gi = (gi + d + genres().length) % genres().length; w = 0; lane = Math.min(lane, maxLane()); lane = Math.min(lane, items().length - 1); drive(); refreshCards(true); };
  km.show([
    { at: 'L', label: '◀ Category', color: COL.orange, note: 55, onPick: cat(-1) },
    { at: 'bL', label: 'Category ▶', color: COL.orange, note: 59, size: 'small', onPick: cat(1) },
    { at: 'M', label: '◀ Left', color: COL.blue, note: 62, onPick: side(-1) },
    { at: 'bR', label: 'Go', color: COL.green, note: 67, size: 'small', onPick: () => {
        const e = items()[w + lane]; if (!e) return; if (!SAVE.unlocked[e.id]) { pop(lane); return; }
        km.hide(); mode = 'leaving'; cruise(idx + 6, () => go('lane.html?s=' + e.id)); } },
    { at: 'R', label: 'Right ▶', color: COL.violet, note: 71, onPick: side(1) },
  ]);
}
$('tBack').onclick = () => { if (mode === 'tunes') { setGates(0, []); toIdle(); } };
addEventListener('keydown', e => { if (e.key === 'Escape' && mode === 'tunes') $('tBack').click(); });

// ---- frame loop: the selected card swells; every banner pops in
(function loop(now) {
  world.update(now); world.render();
  const t = now / 1000;
  gates.children.forEach((g, l) => {
    const u = g.userData; if (!u) return; const age = u.pop ? Math.min(1, (now - u.pop) / 400) : (now - born > 500 ? 1 : Math.min(1, (now - born) / 500));
    const pick = mode === 'tunes' && l === lane, base = pick ? 1.08 + .04 * Math.sin(t * 5) : mode === 'tunes' ? .82 : 1;
    g.scale.setScalar(base * (age < 1 ? .3 + .7 * (1 - Math.pow(1 - age, 3)) : 1));
    u.pad.material.opacity = (pick || mode !== 'tunes' ? .55 : .25) * (spec[l]?.locked ? .6 : 1);
  });
  requestAnimationFrame(loop);
})(performance.now());

addEventListener('resize', layout);
layout();

// ---- ADA Studios intro first (once per app launch, ?nointro skips); the title and the first sound only come after it
const ready = () => { document.documentElement.classList.remove('introing'); document.body.classList.add('fade-in'); toIdle(); };
if (document.documentElement.classList.contains('introing')) {
  sessionStorage.setItem('it.intro', '1');
  playAdaIntro({ onTap: () => unlockAudio(), onComplete: ready });
} else ready();
