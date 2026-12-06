// A body on the road: a small arcade physics model, no graphics. Spring-dampers steer it to where the press sent it,
// gravity gives it hops, and the tile it lands on changes grip, drag and roughness and can knock it off course.
// Fixed time step, so the same presses always give the same motion (and it runs in plain node for tests).
// Axes: x across the road, z along it (forward is -z), y up. Angles in radians.
import { surfaceOf } from './surfaces.js';

export const DT = 1 / 120;
const TAU = Math.PI * 2, CONTACT_R = 1.8;     // a tile "touches" once the body is this close to its row
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** tune: per-character feel. lean = how far it rolls in turns, spin = how hard it spins on a hit, hop = bounce size. */
export function createBody(tune = {}) {
  const T = { lean: 1, spin: 1, hop: 1, ...tune };
  const s = {
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ax: 0, az: 0,
    yaw: 0, yawV: 0, roll: 0, rollV: 0, pitch: 0, pitchV: 0,
    tx: 0, tz: 0, surf: surfaceOf('road'), surfT: 0, pending: null, t: 0, flip: 1, rattle: 0,
  };
  const listeners = [];
  const emit = ev => listeners.forEach(fn => fn(ev));

  function contact(tile) {
    const sf = surfaceOf(tile.kind);
    s.surf = sf;
    if (sf.hard) {
      const dir = (tile.clearX - s.x) >= 0 ? 1 : -1;
      s.surfT = 1.2;
      s.tx = tile.clearX;                              // thrown back onto the clear lane
      s.vx += dir * 5.5 * sf.impact;
      s.vz = Math.max(s.vz, 0) + 3 * sf.impact;        // bounces back off the obstacle
      s.yawV += -dir * 32 * sf.impact * T.spin;
      s.rollV += dir * 5 * sf.impact * T.lean;
      s.vy += 4.2 * sf.impact * T.hop;
    } else if (tile.kind && sf.jolt) {
      s.surfT = .9;
      s.flip = -s.flip;
      s.vy += sf.jolt * 4 * T.hop;
      s.rollV += s.flip * sf.jolt * 3.2 * T.lean;
      s.vz *= 1 - sf.drag * .6;
    }
    emit({ type: 'contact', kind: tile.kind, fx: sf.fx, hard: !!sf.hard, strength: sf.hard ? sf.impact : sf.jolt, x: s.x, y: s.y, z: s.z, vx: s.vx, vz: s.vz });
  }

  function step(dt) {
    s.t += dt;
    if (s.pending && Math.abs(s.z - s.tz) < CONTACT_R) { const p = s.pending; s.pending = null; contact(p); }
    const sf = s.surf, f = s.surfT > 0 ? Math.min(1, s.surfT / .3) : 0;
    s.surfT = Math.max(0, s.surfT - dt);
    const grip = 1 - (1 - (sf.grip ?? 1)) * f, drag = (sf.drag ?? 0) * f;

    // along the road: critically damped spring, so a press glides one row and eases to a halt; quick presses blend
    const kz = 70, cz = 2 * Math.sqrt(kz) * (1 + drag * 1.2);
    s.az = kz * (s.tz - s.z) - cz * s.vz; s.vz += s.az * dt; s.z += s.vz * dt;
    // across the road: less grip = softer spring and less damping = it slides and overshoots
    const kx = 90 * grip, cx = 2 * Math.sqrt(kx) * (.5 + .5 * grip) * (1 + drag * .8);
    s.ax = kx * (s.tx - s.x) - cx * s.vx; s.vx += s.ax * dt; s.x += s.vx * dt;

    // leaning into turns, nose dip and lift
    const rollT = clamp(-s.ax * .0012 * T.lean, -.9, .9), pitchT = clamp(s.az * .0035, -.18, .18);
    s.rollV += (-60 * (s.roll - rollT) - 9 * s.rollV) * dt; s.roll += s.rollV * dt;
    s.pitchV += (-60 * (s.pitch - pitchT) - 9 * s.pitchV) * dt; s.pitch += s.pitchV * dt;
    // yaw: faces the way it moves; after a spin it settles to the nearest whole turn
    const yawT = clamp(-s.vx * .05, -.35, .35);
    let e = s.yaw - yawT; e -= TAU * Math.round(e / TAU);
    s.yawV += (-14 * e - 6 * s.yawV) * dt; s.yaw += s.yawV * dt;
    // hops: gravity, a soft bounce, and a rattle while on a rough surface
    s.vy -= 30 * dt; s.y += s.vy * dt;
    if (s.y <= 0) { s.y = 0; if (s.vy < 0) s.vy = -s.vy * .22; if (Math.abs(s.vy) < .05) s.vy = 0; }
    const rough = (sf.bump ?? 0) * f;
    if (rough > 0 && s.y === 0) { s.rattle += dt; if (s.rattle > .055) { s.rattle = 0; s.vy += rough * 1.4 * T.hop; s.rollV += s.flip * rough * .9; s.flip = -s.flip; } }
  }

  let acc = 0;
  return {
    state: s, tune: T,
    /** Press: drive to (x, z). `tile` = { kind, clearX } is what is on that row; it takes effect when the body gets there. */
    goTo(x, z, tile = null) {
      if (s.pending) { const p = s.pending; s.pending = null; contact(p); }
      s.tx = x; s.tz = z; s.pending = tile && tile.kind ? tile : null;
    },
    teleport(x, z) {
      Object.assign(s, { x, z, tx: x, tz: z, vx: 0, vy: 0, vz: 0, y: 0, yaw: 0, yawV: 0, roll: 0, rollV: 0, pitch: 0, pitchV: 0, pending: null, surf: surfaceOf('road'), surfT: 0 });
    },
    /** Advance by real elapsed seconds; runs fixed steps. */
    update(dtReal) { acc += Math.min(dtReal, .1); while (acc >= DT) { step(DT); acc -= DT; } },
    /** Run exactly `seconds` of simulated time (for tests). */
    simulate(seconds) { for (let i = 0; i < Math.round(seconds / DT); i++) step(DT); },
    on(fn) { listeners.push(fn); },
  };
}
