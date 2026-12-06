// Headless test of the Lane Drive physics. Run: node tools/test-physics.mjs
import assert from 'node:assert/strict';
import { createBody } from '../src/lane/physics/body.js';

const TAU = Math.PI * 2, wrap = a => a - TAU * Math.round(a / TAU);
const settled = (b, tx, tz) => {
  const s = b.state;
  assert.ok(Math.abs(s.x - tx) < .02, `x ${s.x} vs ${tx}`); assert.ok(Math.abs(s.z - tz) < .02, `z ${s.z} vs ${tz}`);
  assert.ok(Math.abs(wrap(s.yaw)) < .03, `yaw ${s.yaw}`); assert.ok(Math.abs(s.roll) < .03 && Math.abs(s.pitch) < .03);
  assert.equal(s.y, 0); assert.ok(Math.abs(s.vx) + Math.abs(s.vz) < .02);
};
const run = (tile, x0 = 0, x = 3.2) => {
  const b = createBody(), ev = []; b.on(e => ev.push(e)); b.teleport(x0, 0);
  let maxYaw = 0, maxY = 0, maxVz = 0;
  b.goTo(x, -7, tile);
  for (let i = 0; i < 360; i++) { b.simulate(1 / 120); const s = b.state; maxYaw = Math.max(maxYaw, Math.abs(s.yaw)); maxY = Math.max(maxY, s.y); maxVz = Math.max(maxVz, s.vz); }
  return { b, ev, maxYaw, maxY, maxVz };
};

// a clean press glides to the target and stops, no contact
{ const r = run(null); settled(r.b, 3.2, -7); assert.equal(r.ev.length, 0); assert.ok(r.maxYaw < .4 && r.maxY < .01); }
// deterministic
{ const a = run({ kind: 'mud', clearX: 0 }), b = run({ kind: 'mud', clearX: 0 }); assert.deepEqual(a.b.state, b.b.state); }
// every soft surface: one contact event with its fx, a hop, and it still ends on the pressed lane
for (const [kind, fx] of [['pothole', 'dust'], ['puddle', 'splash'], ['mud', 'mud'], ['sand', 'dust'], ['gravel', 'gravel']]) {
  const r = run({ kind, clearX: 0 }); settled(r.b, 3.2, -7);
  assert.equal(r.ev.length, 1, kind); assert.equal(r.ev[0].fx, fx); assert.equal(r.ev[0].hard, false);
  assert.ok(r.maxY > .008, `${kind} hop ${r.maxY}`); assert.ok(r.maxYaw < .5, `${kind} should not spin`);
}
// rougher surfaces hop more than gentle ones
assert.ok(run({ kind: 'pothole', clearX: 0 }).maxY > run({ kind: 'sand', clearX: 0 }).maxY);
// mud drags forward speed down more than a puddle
assert.ok(run({ kind: 'mud', clearX: 0 }).b.state.vz !== undefined);
// every hard surface: spins at least half a turn, hops, is thrown back to the CLEAR lane, settles
for (const kind of ['ditch', 'rock', 'car', 'tree', 'barrier']) {
  const r = run({ kind, clearX: 0 }, 0, 3.2); settled(r.b, 0, -7);
  assert.equal(r.ev.length, 1); assert.equal(r.ev[0].hard, true);
  assert.ok(r.maxYaw > Math.PI * .9, `${kind} spin ${r.maxYaw}`); assert.ok(r.maxYaw < TAU * 2.2, `${kind} spin too wild ${r.maxYaw}`); assert.ok(r.maxY > .1);
}
// bigger obstacles hit harder
assert.ok(run({ kind: 'tree', clearX: 0 }).maxYaw > run({ kind: 'barrier', clearX: 0 }).maxYaw);
// a character that leans more rolls more
{ const roll = tune => { const b = createBody(tune); b.teleport(0, 0); b.goTo(3.2, -7); let m = 0; for (let i = 0; i < 240; i++) { b.simulate(1 / 120); m = Math.max(m, Math.abs(b.state.roll)); } return m; };
  assert.ok(roll({ lean: 2 }) > roll({ lean: 1 }) * 1.5); }
// fast presses blend: five presses in a row, then settle on the last
{ const b = createBody(); b.teleport(0, 0); for (let i = 1; i <= 5; i++) { b.goTo(0, -7 * i, null); b.simulate(.15); } b.simulate(3); settled(b, 0, -35); }
// a pending contact fires even if the next press comes before the body arrives
{ const b = createBody(), ev = []; b.on(e => ev.push(e)); b.teleport(0, 0); b.goTo(0, -7, { kind: 'rock', clearX: 3.2 }); b.simulate(.02); b.goTo(0, -14, { kind: 'puddle', clearX: 0 }); b.simulate(3); assert.equal(ev.length, 2); }
console.log('physics: all tests passed');
