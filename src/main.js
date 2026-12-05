// Stage play test: loads one stage, lets the player play the whole song on the grid, drives the story
// lighting from song progress, and runs the "stop playing → the world stops" idle reactions.
// The intro, title screen and stage cards come next.
import * as THREE from 'three';
import { createRenderer } from './core/renderer.js';
import { unlockAudio } from './core/audio.js';
import { createConductor } from './core/conductor.js';
import { loadStage } from './stages/registry.js';
import { createKeys } from './ui/keys.js';
import { createBubble } from './ui/bubble.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const core = createRenderer($('world'));
const { stage, buildScene, chart } = await loadStage(params.get('stage') ?? 'moonlight-lake');
const world = buildScene(core, stage);
const keys = createKeys($('keys'));
const bubble = createBubble($('bubble'));
const song = createConductor(chart);

// Idle escalation (seconds since the last note): the world freezes, he looks at you, he knocks, he sulks.
const IDLE = [1.6, 4, 8, 13];
const ui = { manualTod: params.has('t') ? clamp(+params.get('t')) : null, showKeys: !params.has('nokeys') };
const play = { worldTime: 0, speed: 0, tod: 0, flashAt: 0, endAt: 0, testIdle: params.has('idle') ? +params.get('idle') : null };

if (play.testIdle !== null) song.play(performance.now());   // ?idle=N previews the idle reaction at N seconds

// ---- input ----
window.addEventListener('pointerdown', e => {
  if (e.target.closest('.panel')) return;
  unlockAudio();
  const now = performance.now();
  if (song.finished) { if (now - play.endAt > 2500) { song.reset(); bubble.hide(); } return; }
  const step = song.peek();
  if (!keys.hits(step.c, e.clientX, e.clientY)) { keys.ripple(e.clientX, e.clientY, 'miss'); return; }
  const r = song.play(now);
  keys.ripple(e.clientX, e.clientY, r === 'hit' ? 'hit' : 'miss');
  if (r === 'hit') { play.flashAt = now; if (song.finished) play.endAt = now; }
});

// ---- panel ----
$('tod').addEventListener('input', e => { ui.manualTod = e.target.value / 1000; syncButtons(); });
$('follow').onclick = () => { ui.manualTod = null; syncButtons(); };
$('restart').onclick = () => { song.reset(); bubble.hide(); play.tod = 0; };
$('keysBtn').onclick = () => { ui.showKeys = !ui.showKeys; syncButtons(); };
$('fxBtn').onclick = () => { core.setGlow(!core.state.glow); syncButtons(); };
$('fold').onclick = () => { const p = $('panel'); p.classList.toggle('folded'); $('fold').textContent = p.classList.contains('folded') ? '+' : '–'; };
function syncButtons() {
  $('follow').classList.toggle('on', ui.manualTod === null);
  $('keysBtn').classList.toggle('on', ui.showKeys);
  $('fxBtn').classList.toggle('on', core.state.glow);
}
syncButtons();

// ---- reactions ----
const head = new THREE.Vector3();
function reaction(now) {
  if (song.finished) return { level: -1, react: { turn: now - play.endAt > 1500 ? 1 : 0, close: 0, emotion: 'happy' } };
  if (!song.started) return { level: 0, react: {} };
  const idle = play.testIdle ?? (now - song.lastHit) / 1000;
  const level = IDLE.filter(t => idle >= t).length;          // 0 = playing … 4 = sulking
  const react = [
    {},
    {},
    { turn: 1, close: 0.55, emotion: 'surprised' },
    { turn: 1, close: 1, lean: 1, emotion: 'angry', shake: idle - IDLE[2] < 0.5 ? 1 : 0 },
    { turn: 1, close: 0.7, emotion: stage.emotion },
  ][level];
  return { level, react };
}
function speak(level) {
  const L = stage.lines;
  if (level === -1) return performance.now() - play.endAt > 1500 ? bubble.say(L.end) : bubble.hide();
  if (!song.started) return bubble.say(L.start);
  if (level === 0) return bubble.hide();
  bubble.say(L.idle[level - 1], { shout: level === 3 });
}

// ---- frame loop ----
let last = performance.now(), frames = 0, fpsAt = last;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const { level, react } = reaction(now);

  // world time only moves while the music does (it keeps drifting after the last note)
  const moving = song.finished || (song.started && level === 0);
  play.speed += ((moving ? 1 : 0) - play.speed) * (1 - Math.exp(-dt * (moving ? 3 : 5)));
  play.worldTime += dt * play.speed;

  const target = ui.manualTod ?? song.progress();
  play.tod += (target - play.tod) * (1 - Math.exp(-dt * 1.5));
  const out = world.update(play.worldTime, dt, play.tod, react);
  core.render(play.worldTime);

  // keys: colour follows the story; they dim while he is talking to you, and vanish at the end
  keys.state.colour = out.keyColour;
  const fadeTo = !ui.showKeys || song.finished ? 0 : level >= 2 ? 0.45 : 1;
  keys.state.fade += (fadeTo - keys.state.fade) * (1 - Math.exp(-dt * 4));
  const cells = [0, 1, 2, 3].map(o => song.peek(o)?.c);
  keys.draw(now, cells, song.readiness(now), play.flashAt);

  speak(level);
  if (bubble.state.visible) {
    world.speaker(head).project(core.camera);
    bubble.place((head.x * 0.5 + 0.5) * innerWidth, (-head.y * 0.5 + 0.5) * innerHeight);
  }

  if (ui.manualTod === null) $('tod').value = Math.round(play.tod * 1000);
  $('todLabel').textContent = `bar ${song.peek()?.bar ?? chart.bars}/${chart.bars}`;
  frames++;
  if (now - fpsAt > 1000) { $('fps').textContent = `${frames} fps`; frames = 0; fpsAt = now; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function clamp(v) { return Math.min(1, Math.max(0, v)); }
