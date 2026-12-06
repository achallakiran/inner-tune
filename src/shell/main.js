// Shell: everything around a game mode: song picker, start/pause/end cards, reject list, effects switches, weather, FPS.
// A game mode (src/modes/*) draws the game; the shell never touches its rows, lanes or world.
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

const params = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const SEED = 7, level = levelById(params.get('level')), song = await loadSong(level);
let mode = params.get('mode') === 'time' ? 'time' : 'points';
let paused = false, wxKinds = [], weather, syncFxChips = null, lastFx = {};

const NO_WEATHER = { kinds: [], resize() {}, update() {}, accent() {}, dispose() {} };
const perf = createPerf({ onChange: applyFx });
const inst = getMode(params.get('game') ?? level.mode ?? 'lane').create({
  level, song, params, seed: SEED, els: { world: $('world'), piano: $('piano'), hud: $('hud') },
  onFinish: res => { $('endT').textContent = res.big; $('endS').textContent = res.small; $('end').style.display = 'flex'; },
});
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
  document.body.classList.toggle('nofx', !f.look); document.body.classList.toggle('nohints', !f.hints);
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
  if (!inst.canPause() || on === paused) return;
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
createChips($('pChar'), [['car', 'Car'], ['bike', 'Bike']], params.get('char') ?? level.character ?? 'car', c => goLevel(level.id, { char: c, mode }));
createChips($('pWx'), WEATHER_KINDS.map(k => [k, weatherLabel(k)]), weather.kinds, ks => { wxKinds = ks; mkWeather(); }, { multi: true });
const fxItems = [...FEATURES, ['hints', 'Hints'], ['meter', 'FPS'], ['auto', 'Auto']];
createChips($('pFx'), fxItems, fxItems.map(f => f[0]).filter(k => perf.state[k]), ks => { for (const [k] of fxItems) perf.set(k, ks.includes(k)); }, { multi: true });
createChips($('pSnd'), [['echo', 'Space echo']], isEcho() ? ['echo'] : [], ks => setEcho(ks.includes('echo')), { multi: true });
const curGame = params.get('game') ?? level.mode ?? 'lane';
createChips($('pStage'), [['lane', 'Road'], ['space', 'Space'], ['clown', 'Clown']], curGame === 'stage' ? (params.get('skin') ?? level.skin ?? 'space') : 'lane', v => v === 'lane' ? goLevel(level.id, { game: null, skin: null }) : goLevel(level.id, { game: 'stage', skin: v }));
const isClown = curGame === 'stage' && (params.get('skin') ?? level.skin) === 'clown'; $('rBalls').style.display = isClown ? '' : 'none';
createChips($('pBalls'), [['2', '2'], ['4', '4'], ['6', '6']], params.get('balls') ?? '6', v => goLevel(level.id, { balls: v }));
syncFxChips = f => document.querySelectorAll('#pFx button').forEach(b => b.classList.toggle('on', !!f[b.dataset.v]));
function setMode(m) { mode = m; $('mPoints').classList.toggle('on', m === 'points'); $('mTime').classList.toggle('on', m === 'time'); inst.setScoring(m); }
$('mPoints').onclick = () => setMode('points'); $('mTime').onclick = () => setMode('time'); setMode(mode);
$('go').onclick = () => { unlockAudio(); inst.start(); $('start').style.display = 'none'; $('pauseBtn').style.display = 'block'; };
$('again').onclick = () => { inst.restart(); $('end').style.display = 'none'; };
if (params.has('go')) { setTimeout(() => $('go').click(), 0); }

const relayout = () => { const vp = inst.layout(); weather.resize(vp.w, vp.h); };
addEventListener('resize', relayout);
addEventListener('orientationchange', () => setTimeout(relayout, 200));
inst.onContact(ev => { weather.accent(ev.hard ? 2 : .6); if (ev.strength) navigator.vibrate?.(ev.hard ? [40, 30, 60] : 15); });
applyFx();
(function loop(now) { if (!paused) { perf.tick(now); inst.update(now); weather.update(Math.min(.05, (now - (loop.t || now)) / 1000)); } loop.t = now; inst.render(now); requestAnimationFrame(loop); })(performance.now());

window.__lane = inst.debug;
