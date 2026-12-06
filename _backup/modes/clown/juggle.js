// Juggle rules for the clown stage, no graphics.
// Every step (one note) has one ball falling from the sky to a lane. The right key catches it and adds it to the juggling loop.
// The loop holds up to `cap` balls (2 at the start, more as the song gets busier, at most 6). When it is full, the oldest ball is released backwards. A release is not a miss.
// A wrong key is the only miss: that ball hits the floor and the clown loses every ball in his hands.

export const BALL_COLORS = ['#e63946', '#2f7fe0', '#ff8a1f', '#3dcf6e', '#8a4fe0', '#ffd34d'];

/**
 * Balls allowed in the loop at each step. Starts at 2; at each new bar it moves one towards a target set by how busy
 * that bar is (steps in the bar, scaled between the sparsest and busiest bar of the song), so slow pieces stay low.
 * `max` caps it (2, 4 or 6). Pure function of the rows, so the same song gives the same counts every time.
 */
export function rampCaps(rows, max = 6) {
  const n = rows.length, caps = new Array(n).fill(2), per = new Map();
  for (const r of rows) per.set(r.bar, (per.get(r.bar) ?? 0) + 1);
  const dens = [...per.values()], lo = Math.min(...dens, 99), hi = Math.max(...dens, 0), span = Math.max(1, hi - lo);
  let cap = 2, bar = null;
  for (let i = 0; i < n; i++) {
    if (rows[i].bar !== bar) {
      const first = bar === null; bar = rows[i].bar;
      if (!first) {
      const target = Math.round(2 + (per.get(bar) - lo) / span * (max - 2));
      cap += Math.sign(Math.min(max, Math.max(2, target)) - cap); }
    }
    caps[i] = Math.min(max, Math.max(2, cap));
  }
  return caps;
}

/**
 * clearLane(step) -> lane of the ball due at that step. capAt(step) -> loop size allowed then.
 * Balls: { t, color, state: 'air' | 'loop' | 'released' | 'missed' }.
 */
export function createJuggler({ clearLane, n, lanes, capAt = () => 6 }) {
  let balls = new Map(), loop = [], colorN = 0;
  const colorOf = t => BALL_COLORS[t % BALL_COLORS.length];
  const ball = t => { let b = balls.get(t); if (!b && t >= 0 && t < n) { b = { t, color: colorOf(t), state: 'air' }; balls.set(t, b); } return b ?? null; };
  void colorN; void lanes;

  function reset() { balls = new Map(); loop = []; }

  /** Judge a press at `step` in `lane`. Returns what happened so the world can animate it. */
  function press(step, lane) {
    const b = ball(step), hit = lane === clearLane(step), out = { step, lane, hit, ball: b, released: [], dropped: [] };
    if (!b) return out;
    if (!hit) { b.state = 'missed'; for (const d of loop) d.state = 'dropped'; out.dropped = loop; loop = []; return out; }
    b.state = 'loop'; loop.push(b);
    while (loop.length > Math.max(1, capAt(step))) { const r = loop.shift(); r.state = 'released'; out.released.push(r); }
    return out;
  }

  const get = t => ball(t);
  const inLoop = () => loop.slice();
  const prune = step => { for (const t of [...balls.keys()]) if (t < step - 6 && balls.get(t).state !== 'loop') balls.delete(t); };
  return { reset, press, get, inLoop, prune };
}
