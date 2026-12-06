// Lane Drive play test: the road, the car and a piano under it. Press the green key; every press moves the road one step.
// URL options: ?level=night-drive|moonlight  ?pal=forest|desert|night (overrides the level's look)  ?lanes=3|5 (default: 3 portrait, 5 landscape)  ?mode=points|time  ?bend=0 (straight road)  ?wx=rain,snow,wind,fog,lightning,stars,clouds,fireflies,petals (weather, combine with commas)
import { LEVELS, levelById } from './levels.js';
import { createWeather, WEATHER_KINDS, weatherLabel } from './fx/weather.js';
import { createSongPicker, createChips } from './ui/menu.js';
import { unlockAudio, playNote } from '../core/audio.js';
import { buildRows, createRun } from './engine.js';
import { createLaneWorld } from './world/world.js';
import { createPiano } from './ui/piano.js';
import { createHud } from './ui/hud.js';
import { loadSong, songToChart } from '../engine/song.js';
import { createPerf, FEATURES } from './perf.js';

const params = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const SEED = 7, level = levelById(params.get('level')), song = await loadSong(level), chart = songToChart(song);
const wx = (params.get('wx') ?? (level.weather || []).join(',')).split(',').filter(Boolean);
const ROWOPTS = n => ({ lanes: n, seed: SEED, bars: level.bars, hard: level.hard });
let mode = params.get('mode') === 'time' ? 'time' : 'points', started = false;

let weather, dbgRows = [];
const perf = createPerf({ onChange: applyFx });
let lastFx = {};
function applyFx(f = perf.state) {
  if (f.sharp !== lastFx.sharp) { world.setPixelRatio(f.sharp ? Math.min(devicePixelRatio || 1, 2) : 1); if (started) rebuild(); }
  if (f.weather !== lastFx.weather) mkWeather();
  document.body.classList.toggle('nofx', !f.look);
  syncFxChips?.(f); lastFx = { ...f };
}
let syncFxChips = null;
const newRun = () => { dbgRows = buildRows(chart, ROWOPTS(lanes)); return createRun(dbgRows, { mode }); };
const world = createLaneWorld($('world'), { palette: params.get('pal') ?? level.palette, carColor: level.carColor, character: params.get('char') ?? level.character ?? 'car', bend: +(params.get('bend') ?? -1), seed: SEED });
let wxKinds = wx;
const mkWeather = () => { weather?.dispose(); weather = createWeather(world, perf.state.weather ? wxKinds : [], { film: !!level.film }); if (typeof shape === 'function' && started) { const { W, H, KH } = shape(); weather.resize(W, H - KH); } };
mkWeather();
const hud = createHud($('hud'));
let run = null, lanes = 0;

function shape() {
  const W = innerWidth, H = innerHeight, portrait = H > W;
  const n = +params.get('lanes') || (portrait ? 3 : 5);
  const KH = portrait ? Math.round(H * .24) : Math.min(130, Math.max(80, Math.round(H * .25)));
  const LW = portrait ? W : Math.min(W * .62, 640);
  return { W, H, KH, LW, n };
}

function rebuild(first = false) {
  const { W, H, KH, LW, n } = shape();
  const rows = buildRows(chart, ROWOPTS(n));
  if (!run) run = createRun(rows, { mode });
  else run.setRows(rows);
  if (n !== lanes || first) { lanes = n; world.setRows(rows, n); }
  world.layout(W, H, KH, LW);
  weather.resize(W, H - KH);
  piano.layout(W, KH, LW, n);
  document.querySelector('#hud .bar').style.top = (H - KH - 3) + 'px';
  world.teleport(run.state.index, run.state.carLane ?? Math.floor(n / 2));
  piano.setClear(run.next()?.clear ?? -1);
}

const piano = createPiano($('piano'), lane => {
  if (!started || !run || run.finished || paused) return;
  const res = run.press(lane, performance.now());
  if (!res) return;
  const step = res.row.step;
  if (res.outcome === 'clear') {
    playNote(step.m, .22, 2.6);
    for (const [d, midi] of step.a) playNote(midi, midi < 52 ? .17 : .26, midi < 52 ? 4.2 : 3.0, d);
  } else playNote(step.m - 1, .09, .5);             // a dull, off-key knock: the song stumbles
  world.drive({ index: run.state.index, lane: res.pressedLane, clearLane: res.row.clear, kind: res.kind, outcome: res.outcome });
  piano.flash(res.pressedLane, res.outcome);
  piano.setClear(run.next()?.clear ?? -1);
  if (res.done) finish();
});

function finish() {
  const s = run.state, time = run.mode === 'time';
  $('endT').textContent = time ? `${run.seconds(performance.now()).toFixed(1)} s` : `${s.points.toLocaleString('en-US')} pts`;
  $('endS').textContent = `${s.clears} clear · ${s.softs} soft hits · ${s.hards} hard hits · best combo ${s.best}`;
  $('end').style.display = 'flex';
}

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
let paused = false, pausedAt = 0;
function setPaused(on) {
  if (!started || !run || run.finished || on === paused) return;
  paused = on; $('pause').style.display = on ? 'flex' : 'none';
  perf.pause(); if (on) pausedAt = performance.now();
  else if (run.state.startedAt != null) { run.state.startedAt += performance.now() - pausedAt; }
}
$('pauseBtn').onclick = () => setPaused(true);
$('pResume').onclick = () => setPaused(false);
$('pRestart').onclick = () => { run.reset(); rebuild(); setPaused(false); };
addEventListener('keydown', e => { if (e.key === 'Escape') setPaused(!paused); });
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });
createSongPicker($('pSong'), visible(), level.id, id => goLevel(id));
createChips($('pMode'), [['points', 'Points'], ['time', 'Best Time']], mode, m => { setMode(m); run = newRun(); rebuild(); setPaused(false); });
createChips($('pChar'), [['car', 'Car'], ['bike', 'Bike']], params.get('char') ?? level.character ?? 'car', c => goLevel(level.id, { char: c, mode }));
createChips($('pWx'), WEATHER_KINDS.map(k => [k, weatherLabel(k)]), weather.kinds, ks => { wxKinds = ks; mkWeather(); }, { multi: true });
const fxItems = [...FEATURES, ['meter', 'FPS'], ['auto', 'Auto']];
createChips($('pFx'), fxItems, fxItems.map(f => f[0]).filter(k => perf.state[k]), ks => { for (const [k] of fxItems) perf.set(k, ks.includes(k)); }, { multi: true });
syncFxChips = f => document.querySelectorAll('#pFx button').forEach(b => b.classList.toggle('on', !!f[b.dataset.v]));
function setMode(m) { mode = m; $('mPoints').classList.toggle('on', m === 'points'); $('mTime').classList.toggle('on', m === 'time'); }
$('mPoints').onclick = () => setMode('points'); $('mTime').onclick = () => setMode('time'); setMode(mode);
$('go').onclick = () => { unlockAudio(); started = true; run = newRun(); rebuild(); $('start').style.display = 'none'; $('pauseBtn').style.display = 'block'; };
$('again').onclick = () => { run.reset(); rebuild(); $('end').style.display = 'none'; };
if (params.has('go')) { setTimeout(() => $('go').click(), 0); }

addEventListener('resize', () => rebuild());
addEventListener('orientationchange', () => setTimeout(rebuild, 200));
world.onContact(ev => { weather.accent(ev.hard ? 2 : .6); if (ev.strength) navigator.vibrate?.(ev.hard ? [40, 30, 60] : 15); });
rebuild(true); applyFx();
(function loop(now) { if (!paused) { perf.tick(now); world.update(now); weather.update(Math.min(.05, (now - (loop.t || now)) / 1000)); } loop.t = now; world.render(); hud.update(run, now); requestAnimationFrame(loop); })(performance.now());

window.__lane = { world, get rows() { return dbgRows; }, get run() { return run; }, press(l) { const el = document.querySelector(`[data-lane="${l}"]`); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })); } };
