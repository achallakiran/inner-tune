// Title screen: ADA Studios intro, the piano, New Game / Tutorial / My Tunes. Songs and stages are fixed by src/config/campaign.js.
import { playAdaIntro } from '../../modules/ada-intro/ada-intro.js';
import { createPiano } from '../lane/ui/piano.js';
import { unlockAudio, playNote } from '../core/audio.js';
import { LEVELS } from '../lane/levels.js';
import { CAMPAIGN, GENRES, STAGES, pickNext } from '../config/campaign.js';
import { load } from '../config/save.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), SAVE = load();
window.ITNative?.ads.start();

// ---- the piano (same one the stages use) and the sky above it
const W = () => innerWidth, H = () => innerHeight;
const shape = () => { const w = W(), h = H(), portrait = h > w, KH = portrait ? Math.round(h * .24) : Math.min(130, Math.max(80, Math.round(h * .25))); return { w, h, portrait, KH, LW: portrait ? w : Math.min(w * .62, 640), n: portrait ? 3 : 5 }; };
const MEL = [0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0], SCALE = [60, 62, 64, 65, 67, 69, 71, 72];
let piano, sh, bars = [], t0 = performance.now(), nextBar = 0.6, melI = 0, sound = false, leaving = false;
const cv = $('sky'), g = cv.getContext('2d'), stars = Array.from({ length: 120 }, () => ({ x: Math.random(), y: Math.random() * .8, r: .5 + Math.random() * 1.4, p: Math.random() * 6.28 }));
function layout() {
  sh = shape(); piano = piano ?? createPiano($('piano'), lane => { unlockAudio(); sound = true; piano.flash(lane, 'clear'); playNote(SCALE[(lane * 2 + 1) % 8] + (sh.n === 5 ? 0 : 0), .22, 1.6); });
  piano.layout(sh.w, sh.KH, sh.LW, sh.n); piano.setClear(-1);
  const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = sh.w * dpr; cv.height = (sh.h - sh.KH) * dpr; cv.style.width = sh.w + 'px'; cv.style.height = (sh.h - sh.KH) + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const portrait = sh.portrait, bt = $('buttons'); bt.style.top = portrait ? Math.round(sh.h * .5) + 'px' : 'auto'; bt.style.bottom = portrait ? 'auto' : (sh.KH + 18) + 'px';
}
addEventListener('resize', layout); layout();

// attract mode: lit tiles fall down the lanes and the keys light up as they land (a hint of the game); soft notes only once audio is unlocked
function sky(now) {
  const t = (now - t0) / 1000, w = sh.w, h = sh.h - sh.KH, deck = sh.LW, x0 = (w - deck) / 2, lw = deck / sh.n;
  const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#070b24'); grd.addColorStop(.55, '#1a2a62'); grd.addColorStop(1, '#3b4f9a'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  for (const s of stars) { g.globalAlpha = .45 + .55 * Math.abs(Math.sin(t * 1.3 + s.p)); g.fillStyle = '#fff'; g.fillRect(s.x * w, s.y * h, s.r, s.r); }
  g.globalAlpha = 1; const mx = w * .78, my = h * .2, mr = Math.min(w, h) * .09; g.fillStyle = 'rgba(255,240,200,.12)'; g.beginPath(); g.arc(mx, my, mr * 1.9, 0, 6.3); g.fill(); g.fillStyle = '#fff3c9'; g.beginPath(); g.arc(mx, my, mr, 0, 6.3); g.fill();
  if (!leaving && t > nextBar) { const lane = [1, 0, 2, 1, 2, 0][melI % 6] % sh.n; bars.push({ lane, y: -40, note: SCALE[MEL[melI % MEL.length] % 8] }); melI++; nextBar = t + .62; }
  const speed = h * .5, hitY = h; for (const b of bars) { b.y += speed * (1 / 60); }
  for (const b of bars) { const bw = lw * .7, bx = x0 + b.lane * lw + (lw - bw) / 2; const gg = g.createLinearGradient(0, b.y - 70, 0, b.y); gg.addColorStop(0, 'rgba(77,240,138,0)'); gg.addColorStop(1, 'rgba(77,240,138,.85)'); g.globalAlpha = .4; g.fillStyle = gg; g.fillRect(bx, b.y - 70, bw, 70); g.fillStyle = '#b8ffd2'; g.fillRect(bx, b.y - 8, bw, 8); g.globalAlpha = 1;
    if (b.y >= hitY && !b.hit) { b.hit = true; piano.flash(b.lane, 'clear'); if (sound) playNote(b.note, .1, 1.5); } }
  bars = bars.filter(b => b.y < hitY + 60);
}
(function loop(now) { sky(now); requestAnimationFrame(loop); })(performance.now());

// ---- buttons
const go = url => { leaving = true; document.body.classList.add('leaving'); sessionStorage.setItem('it.veil', '1'); setTimeout(() => { location.href = url; }, 620); };
$('bNew').onclick = () => { unlockAudio(); if (!SAVE.tutorial) return go('lane.html?tutorial=1&then=new'); go('lane.html?s=' + pickNext(SAVE).id); };
$('bTut').onclick = () => { unlockAudio(); go('lane.html?tutorial=1'); };
$('bTunes').onclick = () => { showTunes(); };

function showTunes() {
  const title = id => LEVELS.find(l => l.id === id) ?? { title: id, composer: '' };
  const got = CAMPAIGN.filter(e => SAVE.unlocked[e.id]).length; $('tCount').textContent = `${got} of ${CAMPAIGN.length} unlocked`;
  $('tList').innerHTML = GENRES.map(gn => {
    const items = CAMPAIGN.filter(e => e.genre === gn.id); if (!items.length) return '';
    return `<div class="genre"><h2>${gn.label}</h2><div class="grid">${items.map(e => {
      const u = SAVE.unlocked[e.id], l = title(e.id), st = STAGES[e.stage]?.label ?? '';
      return u ? `<button class="card" data-id="${e.id}"><span class="stage">${st}</span><b>${l.title}</b><small>${l.composer}</small><div class="best">Best ${u.best.toLocaleString('en-US')} pts</div></button>`
               : `<div class="card locked"><span class="stage">${st}</span><b>? ? ?</b><small>Play to unlock</small></div>`;
    }).join('')}</div></div>`;
  }).join('');
  $('tunes').classList.add('on'); $('tunes').querySelector('.sheet').scrollTop = 0;
}
$('tList').onclick = e => { const c = e.target.closest('button.card'); if (!c) return; unlockAudio(); $('tunes').classList.remove('on'); go('lane.html?s=' + c.dataset.id); };
$('tBack').onclick = () => $('tunes').classList.remove('on');

// ---- ADA Studios intro, once per app launch (add ?nointro to skip)
if (!/[?&]nointro\b/.test(location.search) && !sessionStorage.getItem('it.intro')) {
  sessionStorage.setItem('it.intro', '1');
  playAdaIntro({ onTap: () => { unlockAudio(); sound = true; } });
}
