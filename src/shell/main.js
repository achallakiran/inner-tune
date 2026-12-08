// Shell: everything around a game mode: song picker, start/pause/end cards, reject list, effects switches, weather, FPS.
// A game mode (src/modes/*) draws the game; the shell never touches its rows, lanes or world.
// Player flow: lane.html?s=<song id> (song and stage come from src/config/campaign.js) or ?tutorial=1. Admin/test shell: lane.html?admin=1 plus the options below (&hearts=1 turns hearts on, &testad=1 previews the ad).
// URL options: ?level=<id>  ?game=lane|blank (default: the level's mode, else lane)  ?pal=forest|desert|night  ?lanes=3|5  ?mode=points|time  ?bend=0  ?char=car|bike  ?wx=rain,snow,wind,fog,lightning,stars,clouds,fireflies,petals  ?go=1
import { LEVELS, levelById } from '../lane/levels.js';
import { createWeather, WEATHER_KINDS, weatherLabel } from '../lane/fx/weather.js';
import { createSongPicker, createChips } from '../lane/ui/menu.js';
import { unlockAudio, setEcho, isEcho } from '../core/audio.js';
import { loadSong } from '../engine/song.js';
import { getMode } from '../engine/registry.js';
import '../modes/index.js';
import { BUILD } from '../version.js';
import { createPerf, FEATURES } from '../lane/perf.js';
import { ADMIN_ENABLED, ADS, entryById, paramsFor, pickNext } from '../config/campaign.js';
import { load as loadSave, save as writeSave } from '../config/save.js';
import { TUTORIAL } from '../config/tutorial.js';
import { runTutorial } from './tutorial.js';
import { createKeyMenu } from '../lib/keymenu.js';

const rawParams = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const TUT = rawParams.has('tutorial'), ADMIN = ADMIN_ENABLED && rawParams.has('admin') && !TUT, entry = entryById(rawParams.get('s'));
if (!ADMIN && !TUT && !entry) { location.replace('index.html'); await new Promise(() => {}); }   // players only ever arrive with a song id
const params = ADMIN ? rawParams : TUT ? new URLSearchParams(`level=${TUTORIAL.level}&lanes=3`) : paramsFor(entry);
for (const k of ['testad', 'wx']) if (rawParams.has(k) && !params.has(k)) params.set(k, rawParams.get(k));
const SAVE = loadSave(), player = !ADMIN;
document.body.classList.add(player ? 'player' : 'admin');
const veil = $('veil');
const nav = url => { document.body.classList.add('leaving'); veil.classList.remove('off'); setTimeout(() => { location.href = url; }, 700); };
const SEED = 7, level = levelById(params.get('level')), song = await loadSong(level);
let mode = params.get('mode') === 'time' ? 'time' : 'points';
let paused = false, wxKinds = [], weather, syncFxChips = null, lastFx = {};

const NO_WEATHER = { kinds: [], resize() {}, update() {}, accent() {}, dispose() {} };
const perf = createPerf({ onChange: applyFx });
const inst = getMode(params.get('game') ?? level.mode ?? 'lane').create({
  level, song, params, seed: SEED, els: { world: $('world'), piano: $('piano'), hud: $('hud') },
  onFinish: res => player ? finishPlay(res) : (($('endT').textContent = res.big), ($('endS').textContent = res.small), ($('end').style.display = 'flex')),
  onHearts: (l, m, hit) => { showHearts(l, m, hit); if (hit && tutor) tutor.onHit(); },
});
let tutor = null;
const km = createKeyMenu({ piano: inst.piano, root: $('piano') });
const SVG_HEART = '<svg viewBox="0 0 24 22"><path d="M12 20.5 C2.5 13 1.2 6.5 5.8 3.4 C8.8 1.6 11.4 3 12 5.2 C12.6 3 15.2 1.6 18.2 3.4 C22.8 6.5 21.5 13 12 20.5Z"/></svg>';
function showHearts(l, m, hit) {
  const el = $('hearts'); el.classList.add('on'); el.innerHTML = Array.from({ length: m }, (_, i) => `<i class="${i < l ? 'full' : 'lost'}">${SVG_HEART}</i>`).join('');
  if (hit) { for (const [e, c] of [[el, 'hit'], [$('hurt'), 'on']]) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); } }
}
// ---- a finished play (player mode): save, unlock, maybe an ad, then the end card
function showAd(done) {
  const N = window.ITNative;
  if (N?.ads.available() && N.ads.ready()) return N.ads.showInterstitial(done);   // real ad, app only (like Mystic Cubes)
  if (!params.has('testad')) return done();
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:40;background:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;font-family:Bangers,cursive;letter-spacing:.06em;font-size:30px';
  d.innerHTML = '<div>TEST AD</div><button style="font:inherit;font-size:22px;padding:6px 18px;border-radius:6px;border:3px solid #fff;background:#333;color:#fff" disabled>Close in 3</button>';
  document.body.appendChild(d); const b = d.querySelector('button'); let n = 3;
  const iv = setInterval(() => { n--; if (n > 0) b.textContent = 'Close in ' + n; else { clearInterval(iv); b.disabled = false; b.textContent = 'Close'; b.onclick = () => { d.remove(); done(); }; } }, 1000);
}
function finishPlay(res) {
  if (TUT) return;
  SAVE.plays++; let fresh = false;
  if (!res.lost) { const u = SAVE.unlocked[level.id] ?? (SAVE.unlocked[level.id] = { wins: 0, best: 0 }); fresh = u.wins === 0; u.wins++; u.best = Math.max(u.best, res.points); }
  writeSave(SAVE);
  const show = () => {
    $('endT').textContent = res.lost ? 'Out of hearts' : 'Song complete!';
    $('endS').textContent = res.lost ? `${level.title}. The vehicle broke down. Try again!` : `${level.title} · ${res.big}${fresh ? ' · New tune unlocked!' : ''}`;
    $('end').style.display = 'flex';
    km.show([   // the keys are the buttons: each label wears its key's colour
      { at: 'L', label: 'Replay', color: '#4da6ff', note: 60, onPick: () => { km.hide(); $('end').style.display = 'none'; inst.restart(); } },
      { at: 'M', label: 'Next song', color: '#4df08a', note: 64, size: 'big', onPick: () => nav('lane.html?s=' + pickNext(SAVE, level.id).id) },
      { at: 'R', label: 'Menu', color: '#ffd34d', note: 67, onPick: () => nav('index.html') },
    ]);
  };
  if (SAVE.plays % ADS.everyPlays === 0) showAd(show); else show();
}
const wx = (params.get('wx') ?? (inst.defaultWeather ?? level.weather ?? []).join(',')).split(',').filter(Boolean);
wxKinds = wx;
function mkWeather() {
  weather?.dispose();
  weather = inst.host ? createWeather(inst.host, perf.state.weather ? wxKinds : [], { film: !!level.film }) : NO_WEATHER;
  const vp = inst.viewport(); weather.resize(vp.w, vp.h);
}
function applyFx(f = perf.state) {
  if (f.sharp !== lastFx.sharp) inst.setPixelRatio(f.sharp ? Math.min(devicePixelRatio || 1, 2) : 1);
  if (f.weather !== lastFx.weather) mkWeather();
  document.body.classList.toggle('nofx', !f.look);
  syncFxChips?.(f); lastFx = { ...f };
}
mkWeather();

for (const sel of ['#start', '#pause .card']) { const d = document.createElement('div'); d.className = 'build'; d.textContent = `Build: ${BUILD.label} · ${BUILD.when} IST`; document.querySelector(sel)?.appendChild(d); }
if (level.film) document.body.classList.add('film');
if (level.look) document.body.classList.add('look-' + level.look);
$('lvTitle').textContent = level.title; $('lvPiece').textContent = `${level.piece} · ${level.composer}`; $('lvBlurb').textContent = level.blurb;

// ---- rejected songs (kept on this device; the pause menu rejects the current song, the Rejected list restores or copies them)
const REJ_KEY = 'innertune.rejected';
const loadRej = () => { try { return JSON.parse(localStorage.getItem(REJ_KEY) || '[]'); } catch { return []; } };
const saveRej = a => { try { localStorage.setItem(REJ_KEY, JSON.stringify(a)); } catch {} };
let rejected = loadRej();
const visible = () => LEVELS.filter(l => !rejected.includes(l.id) || l.id === level.id);
const nextAfter = id => { const v = LEVELS.filter(l => !rejected.includes(l.id)); const i = LEVELS.findIndex(l => l.id === id); return (LEVELS.slice(i + 1).concat(LEVELS.slice(0, i)).find(l => v.includes(l)) ?? LEVELS[0]).id; };
function reject(id) { if (!rejected.includes(id)) rejected.push(id); saveRej(rejected); goLevel(nextAfter(id)); }
function showRej() {
  $('rejList').innerHTML = rejected.length ? rejected.map(id => { const l = LEVELS.find(x => x.id === id); return `<li><span>${l ? l.title : id}</span><button data-id="${id}">Restore</button></li>`; }).join('') : '<li><span>Nothing rejected yet.</span></li>';
  $('rej').style.display = 'flex'; $('pRejList').textContent = `Rejected (${rejected.length})`;
}
$('rejList').onclick = e => { const b = e.target.closest('button'); if (!b) return; rejected = rejected.filter(x => x !== b.dataset.id); saveRej(rejected); showRej(); };
$('rejClose').onclick = () => { $('rej').style.display = 'none'; };
$('rejCopy').onclick = () => { const t = rejected.map(id => LEVELS.find(x => x.id === id)?.title ?? id).join(', '); navigator.clipboard?.writeText(t).catch(() => {}); $('rejCopy').textContent = 'Copied'; setTimeout(() => { $('rejCopy').textContent = 'Copy list'; }, 1200); };
$('pRejList').onclick = showRej; $('pRejList').textContent = `Rejected (${rejected.length})`;
$('pReject').onclick = () => reject(level.id); $('sReject').onclick = () => reject(level.id);
const goLevel = (id, extra = {}) => { const q = new URLSearchParams(location.search); q.set('level', id); q.delete('wx'); q.delete('pal'); q.set('go', '1'); for (const [k, v] of Object.entries(extra)) v == null ? q.delete(k) : q.set(k, v); location.search = q.toString(); };
createSongPicker($('levels'), visible(), level.id, id => { const q = new URLSearchParams(location.search); q.set('level', id); q.delete('wx'); q.delete('pal'); q.delete('go'); location.search = q.toString(); });

// ---- pause menu
function setPaused(on) {
  if (player || !inst.canPause() || on === paused) return;
  paused = on; $('pause').style.display = on ? 'flex' : 'none';
  perf.pause(); inst.pause(on);
}
$('pauseBtn').onclick = () => setPaused(true);
$('pResume').onclick = () => setPaused(false);
$('pRestart').onclick = () => { inst.restart(); setPaused(false); };
addEventListener('keydown', e => { if (e.key === 'Escape') setPaused(!paused); });
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });
createSongPicker($('pSong'), visible(), level.id, id => goLevel(id));
createChips($('pMode'), [['points', 'Points'], ['time', 'Best Time']], mode, m => { setMode(m); inst.setScoring(m, true); setPaused(false); });
createChips($('pChar'), [['car', 'Car'], ['bike', 'Bike']], params.get('char') ?? (params.get('skin') === 'bangalore' ? 'bike' : level.character) ?? 'car', c => goLevel(level.id, { char: c, mode }));
createChips($('pWx'), WEATHER_KINDS.map(k => [k, weatherLabel(k)]), weather.kinds, ks => { wxKinds = ks; mkWeather(); }, { multi: true });
const fxItems = [...FEATURES, ['meter', 'FPS'], ['auto', 'Auto']];
createChips($('pFx'), fxItems, fxItems.map(f => f[0]).filter(k => perf.state[k]), ks => { for (const [k] of fxItems) perf.set(k, ks.includes(k)); }, { multi: true });
createChips($('pSnd'), [['echo', 'Space echo']], isEcho() ? ['echo'] : [], ks => setEcho(ks.includes('echo')), { multi: true });
const curGame = params.get('game') ?? level.mode ?? 'lane';
createChips($('pStage'), [['lane', 'Road'], ['space', 'Space'], ['war', 'Tank'], ['santa', 'Santa'], ['bangalore', 'Bangalore']], curGame === 'stage' ? (params.get('skin') ?? level.skin ?? 'space') : 'lane', v => v === 'lane' ? goLevel(level.id, { game: null, skin: null }) : goLevel(level.id, { game: 'stage', skin: v }));
syncFxChips = f => document.querySelectorAll('#pFx button').forEach(b => b.classList.toggle('on', !!f[b.dataset.v]));
function setMode(m) { mode = m; $('mPoints').classList.toggle('on', m === 'points'); $('mTime').classList.toggle('on', m === 'time'); inst.setScoring(m); }
$('mPoints').onclick = () => setMode('points'); $('mTime').onclick = () => setMode('time'); setMode(mode);
$('go').onclick = () => { unlockAudio(); inst.start(); $('start').style.display = 'none'; if (!player) $('pauseBtn').style.display = 'block'; };
$('again').onclick = () => { inst.restart(); $('end').style.display = 'none'; };
$('eNext').onclick = () => nav('lane.html?s=' + pickNext(SAVE, level.id).id);
$('eMenu').onclick = () => nav('index.html');
if (params.has('go') || player) { setTimeout(() => $('go').click(), 0); }
if (player) $('piano').addEventListener('pointerdown', unlockAudio, true);   // phones only start sound inside a tap
if (inst.heartsOn) showHearts(3, 3, false);
if (TUT) tutor = runTutorial({ inst, showHearts, onDone: () => { SAVE.tutorial = true; writeSave(SAVE); nav(rawParams.get('then') === 'new' ? 'lane.html?s=' + pickNext(SAVE).id : 'index.html'); } });
requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => veil.classList.add('off'), player ? 250 : 0)));

const relayout = () => { const vp = inst.layout(); weather.resize(vp.w, vp.h); km.refresh(); };
addEventListener('resize', relayout);
addEventListener('orientationchange', () => setTimeout(relayout, 200));
inst.onContact(ev => { weather.accent(ev.hard ? 2 : .6); if (ev.strength) navigator.vibrate?.(ev.hard ? [40, 30, 60] : 15); });
applyFx();
(function loop(now) { if (!paused) { perf.tick(now); inst.update(now); weather.update(Math.min(.05, (now - (loop.t || now)) / 1000)); } loop.t = now; inst.render(now); requestAnimationFrame(loop); })(performance.now());

window.__lane = inst.debug;
