// Playable key grid over the world: a soft dark centre plus borderless, feathered keys.
// Tap the brightest key to play the next note; the three fainter keys show what comes next.
// (Tempo gating, scoring and the idle reactions arrive with the game skeleton.)
import { unlockAudio, playNote } from '../core/audio.js';

const LEVELS = [0.46, 0.22, 0.10, 0.05];

/** Turn a stage chart into a flat list of { cell, midi, bass }. */
export function chartToSequence(chart) {
  const seq = []; let row = -1, prev = '';
  for (const [bass, reps, tri] of chart) {
    const key = tri.join();
    for (let k = 0; k < reps; k++) {
      if (k === 0 && (bass !== null || key !== prev)) row = (row + 1) % 3;
      tri.forEach((midi, c) => seq.push({ cell: row * 3 + c, midi, bass: k === 0 && c === 0 ? bass : null }));
    }
    prev = key;
  }
  return seq;
}

export function createKeysPreview(canvas, { colour = '250,215,150', sequence, onNote } = {}) {
  const ctx = canvas.getContext('2d');
  const state = { keys: true, well: true, colour, i: 0, flash: 0, ripples: [] };
  let W = 0, H = 0, pr = 1;

  function resize() {
    pr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * pr; canvas.height = H * pr;
  }
  window.addEventListener('resize', resize);
  resize();

  function layout() {
    const gw = W * 0.56, gh = H * 0.82, g = Math.min(gw, gh) * 0.07;
    const sw = (gw - 2 * g) / 3, sh = (gh - 2 * g) / 3, x0 = (W - gw) / 2, y0 = (H - gh) / 2 + H * 0.03;
    return { gw, gh, g, sw, sh, x0, y0 };
  }
  function cellRect(cell, L = layout()) {
    const r = Math.floor(cell / 3), c = cell % 3;
    return { x: L.x0 + c * (L.sw + L.g), y: L.y0 + r * (L.sh + L.g), w: L.sw, h: L.sh, g: L.g };
  }

  window.addEventListener('pointerdown', e => {
    if (!state.keys || e.target.closest('.panel')) return;
    unlockAudio();
    const step = sequence[state.i], R = cellRect(step.cell);
    const inside = e.clientX >= R.x - R.g && e.clientX <= R.x + R.w + R.g && e.clientY >= R.y - R.g * 1.6 && e.clientY <= R.y + R.h + R.g;
    state.ripples.push({ x: e.clientX, y: e.clientY, t: performance.now(), hit: inside });
    if (!inside) return;
    playNote(step.midi);
    if (step.bass) { playNote(step.bass, 0.3, 4.5); playNote(step.bass + 12, 0.14, 4); }
    state.flash = performance.now();
    onNote?.(step);
    state.i = (state.i + 1) % sequence.length;
  });

  function draw(now) {
    ctx.setTransform(pr, 0, 0, pr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const L = layout();
    if (state.well) {
      const cx = L.x0 + L.gw / 2, cy = L.y0 + L.gh / 2, r = Math.max(L.gw, L.gh) * 0.62;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, L.gh / L.gw * 1.15);
      const grd = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
      grd.addColorStop(0, 'rgba(2,4,14,0.42)'); grd.addColorStop(0.6, 'rgba(2,4,14,0.25)'); grd.addColorStop(1, 'rgba(2,4,14,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    if (!state.keys) return;
    const seen = new Set();
    for (let s = 0; s < 4; s++) {
      const cell = sequence[(state.i + s) % sequence.length].cell;
      if (seen.has(cell)) continue; seen.add(cell);
      const R = cellRect(cell, L), rad = Math.min(R.w, R.h) * 0.62;
      ctx.save(); ctx.translate(R.x + R.w / 2, R.y + R.h / 2); ctx.scale(R.w / R.h, 1);
      const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
      const a = LEVELS[s];
      grd.addColorStop(0, `rgba(${state.colour},${a})`);
      grd.addColorStop(0.62, `rgba(${state.colour},${a * 0.92})`);
      grd.addColorStop(0.82, `rgba(${state.colour},${a * 0.45})`);
      grd.addColorStop(1, `rgba(${state.colour},0)`);
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    state.ripples = state.ripples.filter(r => now - r.t < 600);
    for (const r of state.ripples) {
      const k = (now - r.t) / (r.hit ? 600 : 320);
      if (k > 1) continue;
      ctx.strokeStyle = r.hit ? `rgba(${state.colour},${1 - k})` : `rgba(255,255,255,${0.3 * (1 - k)})`;
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x, r.y, 8 + k * 40, 0, Math.PI * 2); ctx.stroke();
    }
  }
  return { draw, state };
}
