// Lane Drive play test: the road, the car and a piano under it. Press the green key; every press moves the road one step.
// URL options: ?pal=forest|desert|night  ?lanes=3|5 (default: 3 portrait, 5 landscape)  ?mode=points|time  ?bend=0 (straight road)
import chart from '../stages/night-drive/chart.js';
import { unlockAudio, playNote } from '../core/audio.js';
import { buildRows, createRun } from './engine.js';
import { createLaneWorld } from './world/world.js';
import { createPiano } from './ui/piano.js';
import { createHud } from './ui/hud.js';

const params = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const SEED = 7;
let mode = params.get('mode') === 'time' ? 'time' : 'points', started = false;

const world = createLaneWorld($('world'), { palette: params.get('pal') ?? 'forest', bend: +(params.get('bend') ?? -1), seed: SEED });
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
  const rows = buildRows(chart, { lanes: n, seed: SEED });
  if (!run) run = createRun(rows, { mode });
  else run.setRows(rows);
  if (n !== lanes || first) { lanes = n; world.setRows(rows, n); world.setCarLane(run.state.carLane ?? Math.floor(n / 2)); }
  world.layout(W, H, KH, LW);
  piano.layout(W, KH, LW, n);
  document.querySelector('#hud .bar').style.top = (H - KH - 3) + 'px';
  world.stepTo(run.state.index, true);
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
  world.setCarLane(res.carLane);
  world.stepTo(run.state.index);
  if (res.outcome !== 'clear') { world.react(res.outcome); navigator.vibrate?.(res.outcome === 'hard' ? [40, 30, 60] : 15); }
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

function setMode(m) { mode = m; $('mPoints').classList.toggle('on', m === 'points'); $('mTime').classList.toggle('on', m === 'time'); }
$('mPoints').onclick = () => setMode('points'); $('mTime').onclick = () => setMode('time'); setMode(mode);
$('go').onclick = () => { unlockAudio(); started = true; run = createRun(buildRows(chart, { lanes, seed: SEED }), { mode }); rebuild(); $('start').style.display = 'none'; };
$('again').onclick = () => { run.reset(); world.setCarLane(Math.floor(lanes / 2)); rebuild(); $('end').style.display = 'none'; };
if (params.has('go')) { setTimeout(() => $('go').click(), 0); }

addEventListener('resize', () => rebuild());
addEventListener('orientationchange', () => setTimeout(rebuild, 200));
rebuild(true);
(function loop(now) { world.update(now); world.render(); hud.update(run, now); requestAnimationFrame(loop); })(performance.now());

window.__lane = { world, get run() { return run; }, press(l) { const el = document.querySelector(`[data-lane="${l}"]`); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })); } };
