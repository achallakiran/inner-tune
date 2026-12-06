// Juggle schedule: pure rules for the clown stage, no graphics.
// Every step (one note) has one ball due. A correct press catches it and throws it straight back up: that ball is the one due two steps later.
// A wrong press misses the ball (it falls and bounces away) and a fresh ball drops in for that later step, so the course never stalls.
// At most two balls are ever in the air: those due at step+1 and step+2.

export const BALL_COLORS = ['#e63946', '#2f7fe0', '#ff8a1f', '#3dcf6e', '#8a4fe0', '#ffd34d'];

/** Which hand takes a lane: the outer lanes are fixed; the middle lanes use the hand that was not used last. */
export function handFor(lane, lanes, last) {
  if (lane <= 0) return 'L';
  if (lane >= lanes - 1) return 'R';
  return last === 'L' ? 'R' : 'L';
}

/**
 * clearLane(step) -> lane of the ball due at that step.  n = number of steps.  rnd = seeded random for fresh ball colours.
 * Balls are plain objects: { t, color, fresh, origin: { step, lane, hand } | null, state: 'air' | 'caught' | 'missed' }.
 */
export function createJuggler({ clearLane, n, lanes, rnd = Math.random }) {
  let balls = new Map(), lastHand = 'R', colorN = 0;
  const newColor = () => BALL_COLORS[colorN++ % BALL_COLORS.length];
  const fresh = t => { const b = { t, color: newColor(), fresh: true, origin: null, state: 'air' }; balls.set(t, b); return b; };
  void rnd;

  function reset(start = 0) {
    balls = new Map(); lastHand = 'R'; colorN = 0;
    for (const t of [start, start + 1]) if (t < n) fresh(t);
  }

  /** Judge a press at `step` in `lane`. Returns what happened so the world can animate it. */
  function press(step, lane) {
    const ball = balls.get(step), hit = lane === clearLane(step), hand = handFor(lane, lanes, lastHand);
    lastHand = hand;
    const out = { step, lane, hit, hand, ball: ball ?? null, thrown: null, spawned: null };
    if (!ball) return out;
    if (hit) {
      ball.state = 'caught'; ball.hand = hand;
      if (step + 2 < n) out.thrown = (() => { const b = { t: step + 2, color: ball.color, fresh: false, origin: { step, lane, hand }, state: 'air' }; balls.set(b.t, b); return b; })();
    } else {
      ball.state = 'missed';
      if (step + 2 < n) out.spawned = fresh(step + 2);
    }
    return out;
  }

  /** Balls still to be caught (state 'air'), nearest first. */
  const air = () => [...balls.values()].filter(b => b.state === 'air').sort((a, b) => a.t - b.t);
  const get = t => balls.get(t) ?? null;
  const prune = step => { for (const t of [...balls.keys()]) if (t < step - 2) balls.delete(t); };
  return { reset, press, air, get, prune, get lastHand() { return lastHand; } };
}
