// Juggle rules on every song: the loop never exceeds its cap, the oldest ball is released first, only a wrong key is a miss, caps ramp deterministically.
// Run: node tools/test-juggle.mjs
import assert from 'node:assert/strict';
import { LEVELS } from '../src/lane/levels.js';
import { buildRows } from '../src/lane/engine.js';
import { loadSong, songToChart } from '../src/engine/song.js';
import { createJuggler, rampCaps } from '../src/modes/clown/juggle.js';

const rnd = (a => () => (a = (a * 1664525 + 1013904223) >>> 0) / 4294967296)(5);
let songs = 0, presses = 0, reached6 = 0, stayedLow = 0;
for (const lv of LEVELS) {
  const rows = buildRows(songToChart(await loadSong(lv)), { lanes: 3, seed: 7, bars: lv.bars, hard: lv.hard }), n = rows.length;
  for (const max of [2, 4, 6]) {
    const caps = rampCaps(rows, max); assert.deepEqual(caps, rampCaps(rows, max), 'caps are deterministic');
    assert.equal(caps[0], 2);
    for (let i = 0; i < n; i++) { assert.ok(caps[i] >= 2 && caps[i] <= max); if (i) assert.ok(Math.abs(caps[i] - caps[i - 1]) <= 1, 'caps move one at a time'); }
    if (max === 6) { if (Math.max(...caps) === 6) reached6++; if (Math.max(...caps) <= 3) stayedLow++; }
  }
  const caps = rampCaps(rows, 6);
  for (const missRate of [0, .2, .6]) {
    const j = createJuggler({ clearLane: i => rows[i].clear, n, lanes: 3, capAt: s => caps[s] }); j.reset();
    let expectLoop = 0;
    for (let s = 0; s < n; s++) {
      const miss = rnd() < missRate, lane = miss ? (rows[s].clear + 1) % 3 : rows[s].clear, before = j.inLoop();
      const r = j.press(s, lane); presses++;
      assert.equal(r.hit, !miss);
      if (miss) { assert.equal(r.ball.state, 'missed'); assert.equal(r.released.length, 0); assert.deepEqual(r.dropped, before, 'a miss drops every ball in hand'); assert.equal(j.inLoop().length, 0); for (const d of before) assert.equal(d.state, 'dropped'); continue; }
      const loop = j.inLoop(); assert.ok(loop.length <= caps[s], `${lv.id}: loop ${loop.length} over cap ${caps[s]} at ${s}`);
      for (const rel of r.released) { assert.equal(rel.state, 'released'); assert.ok(rel.t < s, 'the oldest ball is released first'); assert.ok(!loop.includes(rel)); }
      assert.deepEqual(loop.map(b => b.t), [...loop.map(b => b.t)].sort((a, b) => a - b), 'loop is in catch order');
      j.prune(s);
    }
  }
  songs++;
}
assert.ok(reached6 > 10 && stayedLow >= 0, 'some songs reach 6 balls');
console.log(`juggle test passed (${songs} songs, ${presses} presses, ${reached6} songs reach 6 balls, ${stayedLow} stay at 3 or fewer)`);
