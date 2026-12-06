// Lane Drive engine: pure rules, no graphics, no DOM, no audio. It turns a song chart into rows
// (one clear lane per row, a hazard on every other lane) and judges each key press.
//
// Every press moves the world exactly one row ("superhot": time moves when you press), whether it was
// right or wrong. A wrong press costs something; a hard tile also throws the car back onto the clear lane.

export const SOFT = ['pothole', 'puddle', 'mud', 'sand', 'gravel'];     // small penalty, car keeps its lane
export const HARD = ['ditch', 'rock', 'car', 'tree', 'barrier'];        // big penalty, car is thrown back to the clear lane
export const isHard = kind => HARD.includes(kind);
// What a hard tile is made of (repeats set how common each is: NPC cars are the rarest, so the road is not a traffic jam).
const HARD_PICK = ['ditch', 'ditch', 'rock', 'rock', 'tree', 'barrier', 'barrier', 'car'];

// Penalties. Points mode loses points and the combo; Best Time mode adds seconds to the clock.
export const PENALTY = {
  soft: { points: 10, seconds: 0.5 },
  hard: { points: 40, seconds: 1.5 },
};

export function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/** Splits the song's pitch range into `lanes` equal-sized bands, so low notes sit left and high notes right. Returns the band edges. */
export function laneEdges(midis, lanes) {
  const sorted = [...midis].sort((a, b) => a - b);
  const edges = [];
  for (let i = 1; i < lanes; i++) edges.push(sorted[Math.floor(sorted.length * i / lanes)]);
  return edges;
}

export function laneOf(midi, edges) {
  let lane = 0;
  while (lane < edges.length && midi >= edges[lane]) lane++;
  return lane;
}

/**
 * chart: the stage chart ({ steps: [{ m, gap, bar, a }] }).
 * Returns one row per step: { clear, haz: [kind|null per lane], step, bar }.
 * bars: optional [from, to] bar ranges (a shorter cut of the song). hard: [start, end] share of hard tiles, growing over the song.
 * Hazards are seeded, so the same song always lays out the same road.
 */
export function buildRows(chart, { lanes = 3, seed = 7, bars = null, hard = [0.3, 0.6] } = {}) {
  const steps = chart.steps.filter(s => s.m && (!bars || bars.some(([a, b]) => s.bar >= a && s.bar <= b)));
  const edges = laneEdges(steps.map(s => s.m), lanes);
  return steps.map((step, i) => {
    const rnd = mulberry32(seed * 7919 + i * 104729);
    const clear = laneOf(step.m, edges);
    const hardShare = hard[0] + (hard[1] - hard[0]) * (i / Math.max(1, steps.length - 1));
    const haz = [];
    for (let l = 0; l < lanes; l++) {
      if (l === clear) { haz.push(null); continue; }
      const pool = rnd() < hardShare ? HARD_PICK : SOFT;
      haz.push(pool[Math.floor(rnd() * pool.length)]);
    }
    return { clear, haz, step, bar: step.bar };
  });
}

/**
 * One run through a set of rows. mode: 'points' | 'time'.
 * press(lane, now) → { outcome: 'clear' | 'soft' | 'hard', kind, row, carLane, ... } or null when the run is over.
 */
export function createRun(rows, { mode = 'points', startIndex = 0 } = {}) {
  const s = {
    index: startIndex,          // rows already driven
    points: 0, combo: 0, best: 0,
    clears: 0, softs: 0, hards: 0,
    penaltySeconds: 0, startedAt: null, endedAt: null,
    carLane: null,
  };
  let rowsRef = rows;

  const api = {
    mode,
    get state() { return s; },
    get length() { return rowsRef.length; },
    get finished() { return s.index >= rowsRef.length; },
    /** The row the player is about to drive over (its clear lane is the key to press). */
    next() { return rowsRef[s.index] ?? null; },
    /** Clock for Best Time mode, in seconds, penalties included. */
    seconds(now) {
      if (s.startedAt == null) return 0;
      return ((s.endedAt ?? now) - s.startedAt) / 1000 + s.penaltySeconds;
    },
    /** Swap in a rebuilt set of rows (for example after a rotation changes the lane count). Progress is kept. */
    setRows(next) { rowsRef = next; if (s.carLane != null && s.carLane >= (next[0]?.haz.length ?? 0)) s.carLane = null; },
    press(lane, now = 0) {
      if (api.finished) return null;
      if (s.startedAt == null) s.startedAt = now;
      const row = rowsRef[s.index];
      const kind = row.haz[lane] ?? null;
      let outcome, carLane = lane;
      if (lane === row.clear) {
        outcome = 'clear';
        s.clears++; s.combo++; s.best = Math.max(s.best, s.combo);
        s.points += 100 + Math.min(s.combo, 20) * 5;
      } else if (kind && HARD.includes(kind)) {
        outcome = 'hard'; s.hards++; s.combo = 0;
        s.points = Math.max(0, s.points - PENALTY.hard.points);
        s.penaltySeconds += PENALTY.hard.seconds;
        carLane = row.clear;            // thrown back onto the empty tile
      } else {
        outcome = 'soft'; s.softs++; s.combo = 0;
        s.points = Math.max(0, s.points - PENALTY.soft.points);
        s.penaltySeconds += PENALTY.soft.seconds;
      }
      s.carLane = carLane;
      const done = ++s.index >= rowsRef.length;
      if (done) s.endedAt = now;
      return { outcome, kind, row, rowIndex: s.index - 1, pressedLane: lane, carLane, done };
    },
    reset() { Object.assign(s, { index: 0, points: 0, combo: 0, best: 0, clears: 0, softs: 0, hards: 0, penaltySeconds: 0, startedAt: null, endedAt: null, carLane: null }); },
  };
  return api;
}
