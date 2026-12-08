// Title screen: ADA Studios intro, the piano, New Game / Tutorial / My Tunes. Songs and stages are fixed by src/config/campaign.js.
import { playAdaIntro } from '../../modules/ada-intro/ada-intro.js';
import { createPiano } from '../lane/ui/piano.js';
import { unlockAudio, playNote } from '../core/audio.js';
import { LEVELS } from '../lane/levels.js';
import { CAMPAIGN, GENRES, STAGES, pickNext } from '../config/campaign.js';
import { load } from '../config/save.js';
import { createKeyMenu } from '../lib/keymenu.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), SAVE = load();
window.ITNative?.ads.start();

// ---- the piano (same one the stages use) and the sky above it
const W = () => innerWidth, H = () => innerHeight;
const shape = () => { const w = W(), h = H(), portrait = h > w, KH = portrait ? Math.round(h * .24) : Math.min(130, Math.max(80, Math.round(h * .25))); return { w, h, portrait, KH, LW: portrait ? w : Math.min(w * .62, 640), n: portrait ? 3 : 5 }; };
const MEL = [0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0], SCALE = [60, 62, 64, 65, 67, 69, 71, 72];
let piano, km, inTunes = false, sh, bars = [], t0 = performance.now(), nextBar = 0.6, melI = 0, sound = false, leaving = false;
const cv = $('sky'), g = cv.getContext('2d'), stars = Array.from({ length: 120 }, () => ({ x: Math.random(), y: Math.random() * .8, r: .5 + Math.random() * 1.4, p: Math.random() * 6.28 }));
function layout() {
  sh = shape(); piano = piano ?? createPiano($('piano'), () => {}); km = km ?? createKeyMenu({ piano, root: $('piano') });
  piano.layout(sh.w, sh.KH, sh.LW, inTunes ? 5 : 3, inTunes); piano.setClear(-1); km.refresh(); $('tunes').style.bottom = sh.KH + 'px';
  const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = sh.w * dpr; cv.height = (sh.h - sh.KH) * dpr; cv.style.width = sh.w + 'px'; cv.style.height = (sh.h - sh.KH) + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', layout); layout();

// attract mode: lit tiles fall down the lanes and the keys light up as they land (a hint of the game); soft notes only once audio is unlocked
function sky(now) {
  const t = (now - t0) / 1000, w = sh.w, h = sh.h - sh.KH, deck = sh.LW, x0 = (w - deck) / 2, lw = deck / sh.n;
  const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#070b24'); grd.addColorStop(.55, '#1a2a62'); grd.addColorStop(1, '#3b4f9a'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  for (const s of stars) { g.globalAlpha = .45 + .55 * Math.abs(Math.sin(t * 1.3 + s.p)); g.fillStyle = '#fff'; g.fillRect(s.x * w, s.y * h, s.r, s.r); }
  g.globalAlpha = 1; const mx = w * .78, my = h * .2, mr = Math.min(w, h) * .09; g.fillStyle = 'rgba(255,240,200,.12)'; g.beginPath(); g.arc(mx, my, mr * 1.9, 0, 6.3); g.fill(); g.fillStyle = '#fff3c9'; g.beginPath(); g.arc(mx, my, mr, 0, 6.3); g.fill();
  if (!leaving && t > nextBar) { const lane = [1, 0, 2, 1, 2, 0][melI % 6] % 3; bars.push({ lane, y: -40, note: SCALE[MEL[melI % MEL.length] % 8] }); melI++; nextBar = t + .62; }
  const speed = h * .5, hitY = h; for (const b of bars) { b.y += speed * (1 / 60); }
  for (const b of bars) { const bw = lw * .7, bx = x0 + b.lane * lw + (lw - bw) / 2; const gg = g.createLinearGradient(0, b.y - 70, 0, b.y); gg.addColorStop(0, 'rgba(77,240,138,0)'); gg.addColorStop(1, 'rgba(77,240,138,.85)'); g.globalAlpha = .4; g.fillStyle = gg; g.fillRect(bx, b.y - 70, bw, 70); g.fillStyle = '#b8ffd2'; g.fillRect(bx, b.y - 8, bw, 8); g.globalAlpha = 1;
    if (b.y >= hitY && !b.hit) { b.hit = true; if (sound && !inTunes) playNote(b.note, .07, 1.5); } }
  bars = bars.filter(b => b.y < hitY + 60);
}
(function loop(now) { sky(now); requestAnimationFrame(loop); })(performance.now());

// ---- title: three keys, each option above its key in the key's colour
const go = url => { leaving = true; km.hide(); document.body.classList.add('leaving'); sessionStorage.setItem('it.veil', '1'); setTimeout(() => { location.href = url; }, 620); };
const COL = { blue: '#4da6ff', green: '#4df08a', gold: '#ffd34d', violet: '#b57bff', orange: '#ffa94d' };
function titleKeys() {
  km.show([
    { at: 'L', label: 'Tutorial', color: COL.blue, note: 60, onPick: () => { unlockAudio(); go('lane.html?tutorial=1'); } },
    { at: 'M', label: 'New Game', color: COL.green, note: 64, size: 'big', onPick: () => { unlockAudio(); go(!SAVE.tutorial ? 'lane.html?tutorial=1&then=new' : 'lane.html?s=' + pickNext(SAVE).id); } },
    { at: 'R', label: 'My Tunes', color: COL.gold, note: 67, onPick: showTunes },
  ]);
}

// ---- My Tunes: one card at a time. White keys: previous / PLAY / next. Black keys: previous / next genre.
const ART = { road: 'linear-gradient(#2c5a3a,#6f9a52)', space: 'linear-gradient(#0b0b2e,#5a3a9a)', tank: 'linear-gradient(#c98a4a,#f0c47a)', santa: 'linear-gradient(#10205a,#7f9ee6)', bangalore: 'linear-gradient(#7f8fa0,#e8b887)' };
let gi = 0, ci = 0;
const genres = () => GENRES.filter(g => CAMPAIGN.some(e => e.genre === g.id));
const items = () => CAMPAIGN.filter(e => e.genre === genres()[gi].id);
function drawTunes(shake) {
  const gs = genres(), it = items(), meta = id => LEVELS.find(l => l.id === id) ?? { title: id, composer: '' };
  $('tGenre').textContent = gs[gi].label;
  const got = it.filter(e => SAVE.unlocked[e.id]).length; $('tCount').textContent = `${got} of ${it.length} unlocked`;
  $('tDots').innerHTML = gs.map((_, k) => `<i class="${k === gi ? 'on' : ''}"></i>`).join('');
  const car = $('car'); if (car.dataset.g !== String(gi) || car.children.length !== it.length) {
    car.dataset.g = gi; car.innerHTML = it.map(e => { const u = SAVE.unlocked[e.id], l = meta(e.id), st = STAGES[e.stage]?.label ?? '';
      return `<div class="cd ${u ? '' : 'locked'}" data-id="${e.id}"><div class="art" style="background:${ART[e.stage] ?? ART.road}"><span>${st}</span></div>` + (u ? `<b>${l.title}</b><small>${l.composer}</small><div class="best">Best ${u.best.toLocaleString('en-US')} pts</div>` : `<b>? ? ?</b><small>Play songs to unlock</small>`) + `</div>`; }).join('');
  }
  [...car.children].forEach((el, k) => { let o = k - ci; const n = it.length; if (o > n / 2) o -= n; if (o < -n / 2) o += n; el.style.transform = `translateX(${o * 64}%) scale(${o === 0 ? 1 : .72})`; el.style.opacity = Math.abs(o) > 1 ? 0 : o === 0 ? 1 : .45; el.style.zIndex = 5 - Math.abs(o); });
  if (shake) { const el = car.children[ci]; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
}
function tunesKeys() {
  const step = d => { const n = items().length; ci = (ci + d + n) % n; drawTunes(); };
  const genre = d => { const n = genres().length; gi = (gi + d + n) % n; ci = 0; drawTunes(); };
  km.show([
    { at: 'L', label: '◀ Prev', color: COL.blue, note: 62, onPick: () => step(-1) },
    { at: 'M', label: 'Play', color: COL.green, note: 67, size: 'big', onPick: () => { const e = items()[ci]; if (!SAVE.unlocked[e.id]) return drawTunes(true); unlockAudio(); go('lane.html?s=' + e.id); } },
    { at: 'R', label: 'Next ▶', color: COL.violet, note: 71, onPick: () => step(1) },
    { at: 'bL', label: '◀ Genre', color: COL.orange, note: 55, size: 'small', onPick: () => genre(-1) },
    { at: 'bR', label: 'Genre ▶', color: COL.orange, note: 59, size: 'small', onPick: () => genre(1) },
  ]);
}
function showTunes() { inTunes = true; gi = 0; ci = Math.max(0, items().findIndex(e => !SAVE.unlocked[e.id]) === -1 ? 0 : 0); $('car').dataset.g = ''; $('tunes').classList.add('on'); layout(); drawTunes(); tunesKeys(); }
function hideTunes() { inTunes = false; $('tunes').classList.remove('on'); layout(); titleKeys(); }
$('tBack').onclick = hideTunes; addEventListener('keydown', e => { if (e.key === 'Escape' && inTunes) hideTunes(); });
$('car').onclick = e => { const c = e.target.closest('.cd'); if (!c) return; const k = [...$('car').children].indexOf(c); if (k === ci && SAVE.unlocked[c.dataset.id]) { unlockAudio(); go('lane.html?s=' + c.dataset.id); } else { ci = k; drawTunes(); } };
titleKeys();

// ---- ADA Studios intro, once per app launch (add ?nointro to skip)
if (!/[?&]nointro\b/.test(location.search) && !sessionStorage.getItem('it.intro')) {
  sessionStorage.setItem('it.intro', '1');
  playAdaIntro({ onTap: () => { unlockAudio(); sound = true; } });
}
