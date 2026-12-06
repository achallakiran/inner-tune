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
document.title = `Inner Tune — ${stage.title}`;
$('stageName').textContent = `play test · ${stage.title}`;
$('end').querySelector('.t').textContent = stage.title;
$('end').querySelector('.s').textContent = stage.endText ?? '';
const song = createConductor(chart, params.has('full') ? null : stage.cut);

// Idle escalation (seconds since the last note): the world freezes (no bubble), he looks at you,
// he knocks on the glass, he sulks, he falls asleep.
const IDLE = [1.6, 4.5, 9, 14, 20];
const LEVEL_LINES = [null, null, 'look', 'knock', 'sulk', null];

// Pick a random line from a pool, never the same one twice in a row.
const lastPick = {};
function pick(key, pool) {
  let i = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && i === lastPick[key]) i = (i + 1) % pool.length;
  lastPick[key] = i; return pool[i];
}
const ui = { manualTod: params.has('t') ? clamp(+params.get('t')) : null, showKeys: !params.has('nokeys') };
if (params.has('s') && !params.has('idle')) params.set('idle', '0');
const play = { worldTime: 0, speed: 0, tod: 0, story: 0, flashAt: 0, endAt: 0, level: 0, line: null, say: null, sayUntil: 0, beat: 0, startLine: null, endLine: null, testIdle: params.has('idle') ? +params.get('idle') : null };

if (play.testIdle !== null) song.play(performance.now());   // ?idle=N previews the idle reaction at N seconds

// ---- input ----
window.addEventListener('pointerdown', e => {
  if (e.target.closest('.panel')) return;
  unlockAudio();
  const now = performance.now();
  if (song.finished) return;
  const step = song.peek();
  if (!keys.hits(step.c, e.clientX, e.clientY)) { keys.ripple(e.clientX, e.clientY, 'miss'); return; }
  const r = song.play(now);
  if (r === 'hit') world.tap?.(step.c);
  keys.ripple(e.clientX, e.clientY, r === 'hit' ? 'hit' : 'miss');
  if (r === 'hit') {
    play.flashAt = now;
    if (play.level >= 3) sayFor(pick('resume', stage.lines.resume), 1800);   // he notices you came back
    if (song.finished) play.endAt = now;
  }
});

// ---- panel ----
$('tod').addEventListener('input', e => { ui.manualTod = e.target.value / 1000; syncButtons(); });
$('follow').onclick = () => { ui.manualTod = null; syncButtons(); };
$('restart').onclick = restart;
$('again').onclick = restart;
function restart() { song.reset(); bubble.hide(); Object.assign(play, { tod: 0, story: 0, beat: 0, say: null, startLine: null, endLine: null }); $('end').classList.remove('show'); }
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
function sayFor(lines, ms) { play.say = lines; play.sayUntil = performance.now() + ms; }
function reaction(now) {
  if (song.finished) return { level: -1, react: { turn: now - play.endAt > 1500 ? 1 : 0, emotion: 'happy' } };
  if (!song.started) return { level: 0, react: {} };
  const idle = play.testIdle ?? (now - song.lastHit) / 1000;
  const level = IDLE.filter(t => idle >= t).length;          // 0 = playing … 5 = asleep
  const react = [
    {}, {},
    { turn: 1, close: 0.55, emotion: 'surprised' },
    { turn: 1, close: 1, lean: 1, emotion: 'angry', shake: idle - IDLE[2] < 0.5 ? 1 : 0 },
    { turn: 1, close: 0.6, emotion: stage.emotion },
    { turn: 0, close: 0.35, sleep: 1 },
  ][level];
  return { level, react };
}
function speak(level, now) {
  const L = stage.lines;
  if (level !== play.level) {                        // a new idle level: choose its line once
    play.line = LEVEL_LINES[level] ? pick(LEVEL_LINES[level], L[LEVEL_LINES[level]]) : null;
    play.level = level;
  }
  if (level === -1) {
    play.endLine ??= pick('end', L.end);
    return now - play.endAt > 1500 ? bubble.say(play.endLine) : bubble.hide();
  }
  if (!song.started) return bubble.say(play.startLine ??= pick('start', L.start));
  if (level === 5) return bubble.say('z' + ' z Z z'.slice(0, 1 + Math.floor(now / 500) % 6), { sleepy: true });
  if (play.line) return bubble.say(play.line, { shout: level === 3 });
  if (level === 0 && play.say && now < play.sayUntil) return bubble.say(play.say);
  bubble.hide();
}
function storyBeats() {                              // short lines at story moments while playing
  const beats = stage.lines.beats;
  while (play.beat < beats.length && song.progress() >= beats[play.beat].at) {
    sayFor(pick('beat' + play.beat, beats[play.beat].pool), 2600); play.beat++;
  }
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
  const storyTarget = params.has('s') ? clamp(+params.get('s')) : song.progress();   // ?s=0.6 previews a story moment
  play.story += (storyTarget - play.story) * (1 - Math.exp(-dt * 2));
  if (song.finished && play.story > 0.999) play.story = 1;
  const cellsNow = song.finished ? [] : [0, 1, 2, 3].map(o => song.peek(o)?.c);
  const out = world.update(play.worldTime, dt, play.tod,
    { ...react, speed: play.speed, gap: song.peek()?.gap, cells: cellsNow, ready: song.readiness(now) }, play.story);
  core.render(play.worldTime);

  // keys: colour follows the story; they dim while he is talking to you, and vanish at the end
  keys.state.colour = out.keyColour;
  const fadeTo = !ui.showKeys || song.finished ? 0 : level >= 2 ? 0.45 : 1;
  keys.state.fade += (fadeTo - keys.state.fade) * (1 - Math.exp(-dt * 4));
  const cells = cellsNow;
  keys.draw(now, cells, song.readiness(now), play.flashAt);

  storyBeats();
  speak(level, now);
  $('progress').style.transform = `scaleX(${song.progress()})`;
  $('end').classList.toggle('show', song.finished && now - play.endAt > 5000);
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
