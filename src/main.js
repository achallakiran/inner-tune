// Look-test entry point: loads one stage, runs its lighting timeline, and overlays playable keys.
// The intro, title screen, stage cards and real play grid come in the next step.
import { createRenderer } from './core/renderer.js';
import { loadStage } from './stages/registry.js';
import { createKeysPreview, chartToSequence } from './ui/keysPreview.js';

const $ = id => document.getElementById(id);
const core = createRenderer($('world'));
const { stage, buildScene } = await loadStage(new URLSearchParams(location.search).get('stage') ?? 'moonlight-lake');
const world = buildScene(core, stage);
const keys = createKeysPreview($('keys'), { colour: stage.keys.colour, sequence: chartToSequence(stage.chart) });

const ui = { auto: true, tod: 0, dir: 1 };
const AUTO_SECONDS = 45;
const labelFor = t => (t < 0.2 ? 'dusk' : t < 0.6 ? 'night' : 'moonlight');

const params = new URLSearchParams(location.search);
if (params.has('t')) { ui.tod = Math.min(1, Math.max(0, +params.get('t'))); ui.auto = false; }
if (params.has('nokeys')) keys.state.keys = false;

function syncButtons() {
  $('auto').classList.toggle('on', ui.auto);
  $('keysBtn').classList.toggle('on', keys.state.keys);
  $('wellBtn').classList.toggle('on', keys.state.well);
  $('fxBtn').classList.toggle('on', core.state.glow);
}
$('tod').addEventListener('input', e => { ui.tod = e.target.value / 1000; ui.auto = false; syncButtons(); });
$('auto').onclick = () => { ui.auto = !ui.auto; syncButtons(); };
$('keysBtn').onclick = () => { keys.state.keys = !keys.state.keys; syncButtons(); };
$('wellBtn').onclick = () => { keys.state.well = !keys.state.well; syncButtons(); };
$('fxBtn').onclick = () => { core.setGlow(!core.state.glow); syncButtons(); };
$('fold').onclick = () => { const p = $('panel'); p.classList.toggle('folded'); $('fold').textContent = p.classList.contains('folded') ? '+' : '–'; };
syncButtons();

let last = performance.now(), frames = 0, fpsAt = last;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const time = now / 1000;
  if (ui.auto) {
    ui.tod += ui.dir * dt / AUTO_SECONDS;
    if (ui.tod >= 1.08) ui.dir = -1;
    if (ui.tod <= -0.04) ui.dir = 1;
  }
  const tod = Math.min(1, Math.max(0, ui.tod));
  world.update(time, dt, tod);
  core.render(time);
  keys.draw(now);
  if (ui.auto) $('tod').value = Math.round(tod * 1000);
  $('todLabel').textContent = labelFor(tod);
  frames++;
  if (now - fpsAt > 1000) { $('fps').textContent = `${frames} fps`; frames = 0; fpsAt = now; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
