// Juggle schedule rules on every song: at most two balls in the air, throws land two steps later in the right lane, misses are replaced.
// Run: node tools/test-juggle.mjs
import assert from 'node:assert/strict';
import { LEVELS } from '../src/lane/levels.js';
import { buildRows } from '../src/lane/engine.js';
import { loadSong, songToChart } from '../src/engine/song.js';
import { createJuggler, handFor } from '../src/modes/clown/juggle.js';

assert.equal(handFor(0, 3, 'R'), 'L'); assert.equal(handFor(2, 3, 'L'), 'R');
assert.equal(handFor(1, 3, 'L'), 'R'); assert.equal(handFor(1, 3, 'R'), 'L');
assert.equal(handFor(2, 5, 'R'), 'L'); assert.equal(handFor(2, 5, 'L'), 'R');

const rnd = (a => () => (a = (a * 1664525 + 1013904223) >>> 0) / 4294967296)(5);
let songs = 0, presses = 0;
for (const lv of LEVELS) {
  const rows = buildRows(songToChart(await loadSong(lv)), { lanes: 3, seed: 7, bars: lv.bars, hard: lv.hard }), n = rows.length;
  for (const missRate of [0, .2, .6]) {
    const j = createJuggler({ clearLane: i => rows[i].clear, n, lanes: 3 }); j.reset(0);
    for (let s = 0; s < n; s++) {
      const air = j.air();
      assert.ok(air.length <= 2, `${lv.id}: ${air.length} balls in the air at step ${s}`);
      assert.equal(air.length, Math.min(2, n - s), `${lv.id}: expected ${Math.min(2, n - s)} balls due at step ${s}`);
      assert.deepEqual(air.map(b => b.t), [s, s + 1].filter(t => t < n), `${lv.id}: balls due`);
      const miss = rnd() < missRate, lane = miss ? (rows[s].clear + 1) % 3 : rows[s].clear;
      const r = j.press(s, lane); presses++;
      assert.equal(r.hit, !miss);
      if (!miss) {
        assert.equal(r.hand, lane === 0 ? 'L' : lane === 2 ? 'R' : r.hand);
        if (s + 2 < n) { assert.equal(r.thrown.t, s + 2); assert.equal(r.thrown.color, r.ball.color, 'a thrown ball keeps its colour'); assert.equal(r.thrown.origin.lane, lane); }
        else assert.equal(r.thrown, null);
      } else if (s + 2 < n) { assert.ok(r.spawned.fresh && r.spawned.t === s + 2, 'a miss is replaced by a fresh ball'); assert.equal(r.thrown, null); }
      j.prune(s + 1);
    }
    assert.equal(j.air().length, 0, `${lv.id}: nothing left in the air at the end`);
  }
  songs++;
}
console.log(`juggle test passed (${songs} songs, ${presses} presses)`);
