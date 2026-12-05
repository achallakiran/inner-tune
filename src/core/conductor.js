// Conductor: walks through a stage chart. Each note becomes playable only when its beat arrives
// (tempo gating); playing late is always allowed. Melody and bass notes attached to a step are
// scheduled on the audio clock so they keep the song's real rhythm.
import { playNote } from './audio.js';

const EARLY_ALLOWANCE = 0.72;   // a note may be played this fraction of its beat gap after the previous one

/** bars: optional list of [from, to] bar ranges to play (a shorter cut of the song). */
export function createConductor(chart, bars = null) {
  const steps = bars ? chart.steps.filter(st => bars.some(([a, b]) => st.bar >= a && st.bar <= b)) : chart.steps;
  const s = { i: 0, lastHit: 0, readyAt: 0, started: false, finished: false };

  return {
    get length() { return steps.length; },
    get index() { return s.i; },
    get started() { return s.started; },
    get finished() { return s.finished; },
    get lastHit() { return s.lastHit; },
    progress() { return steps.length > 1 ? s.i / (steps.length - 1) : 0; },
    peek(offset = 0) { return steps[s.i + offset]; },
    /** 0 → just played, 1 → this note is ready to be played. */
    readiness(now) {
      if (!s.started) return 1;
      const span = s.readyAt - s.lastHit;
      return span <= 0 ? 1 : Math.min(1, Math.max(0, (now - s.lastHit) / span));
    },
    /** Returns 'hit', 'early' or 'done'. */
    play(now) {
      if (s.finished) return 'done';
      if (s.started && now < s.readyAt) return 'early';
      const step = steps[s.i];
      if (step.m) playNote(step.m, 0.2, 2.6);
      for (const [delay, midi] of step.a) {
        const bass = midi < 52;
        playNote(midi, bass ? 0.17 : 0.26, bass ? 4.2 : 3.0, delay);
      }
      s.started = true;
      s.lastHit = now;
      s.readyAt = now + step.gap * 1000 * EARLY_ALLOWANCE;
      if (s.i >= steps.length - 1) { s.finished = true; return 'hit'; }
      s.i++;
      return 'hit';
    },
    reset() { Object.assign(s, { i: 0, lastHit: 0, readyAt: 0, started: false, finished: false }); },
  };
}
