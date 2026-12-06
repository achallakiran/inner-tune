// Lane Drive play test: the road, the car and a piano under it. Press the green key; every press moves the road one step.
// URL options: ?level=night-drive|moonlight  ?pal=forest|desert|night (overrides the level's look)  ?lanes=3|5 (default: 3 portrait, 5 landscape)  ?mode=points|time  ?bend=0 (straight road)  ?wx=rain,snow,wind,fog,lightning (weather, combine with commas)
import { LEVELS, levelById } from './levels.js';
import { createWeather } from './fx/weather.js';
import { unlockAudio, playNote } from '../core/audio.js';
import { buildRows, createRun } from './engine.js';
import { createLaneWorld } from './world/world.js';
import { createPiano } from './ui/piano.js';
import { createHud } from './ui/hud.js';

const params = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const SEED = 7, level = levelById(params.get('level')), chart = (await level.load()).default;
const wx = (params.get('wx') ?? (level.weather || []).join(',')).split(',').filter(Boolean);
const ROWOPTS = n => ({ lanes: n, seed: SEED, bars: level.bars, hard: level.hard });
let mode = params.get('mode') === 'time' ? 'time' : 'points', started = false;

let weather;
const world = createLaneWorld($('world'), { palette: params.get('pal') ?? level.palette, carColor: level.carColor, character: params.get('char') ?? level.character ?? 'car', bend: +(params.get('bend') ?? -1), seed: SEED });
weather = createWeather(world, wx, { film: !!level.film });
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
  if (!started || !run || run.finished) return;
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
$('lvTitle').textContent = level.title; $('lvPiece').textContent = `${level.piece} · ${level.composer}`; $('lvBlurb').textContent = level.blurb;
{ const sel = $('levels');
  sel.innerHTML = LEVELS.map(l => `<option value="${l.id}"${l.id === level.id ? ' selected' : ''}>${l.title} — ${l.composer}</option>`).join('');
  sel.onchange = () => { const q = new URLSearchParams(location.search); q.set('level', sel.value); q.delete('wx'); q.delete('pal'); location.search = q.toString(); }; }
function setMode(m) { mode = m; $('mPoints').classList.toggle('on', m === 'points'); $('mTime').classList.toggle('on', m === 'time'); }
$('mPoints').onclick = () => setMode('points'); $('mTime').onclick = () => setMode('time'); setMode(mode);
$('go').onclick = () => { unlockAudio(); started = true; run = createRun(buildRows(chart, ROWOPTS(lanes)), { mode }); rebuild(); $('start').style.display = 'none'; };
$('again').onclick = () => { run.reset(); rebuild(); $('end').style.display = 'none'; };
if (params.has('go')) { setTimeout(() => $('go').click(), 0); }

addEventListener('resize', () => rebuild());
addEventListener('orientationchange', () => setTimeout(rebuild, 200));
world.onContact(ev => { weather.accent(ev.hard ? 2 : .6); if (ev.strength) navigator.vibrate?.(ev.hard ? [40, 30, 60] : 15); });
rebuild(true);
(function loop(now) { world.update(now); weather.update(Math.min(.05, (now - (loop.t || now)) / 1000)); loop.t = now; world.render(); hud.update(run, now); requestAnimationFrame(loop); })(performance.now());

window.__lane = { world, get run() { return run; }, press(l) { const el = document.querySelector(`[data-lane="${l}"]`); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })); } };
