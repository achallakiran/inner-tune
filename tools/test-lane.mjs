// Headless test of the Lane Drive rules. Run: node tools/test-lane.mjs
import assert from 'node:assert/strict';
import chart from '../src/stages/night-drive/chart.js';
import moon from '../src/stages/moonlight-lake/chart.js';
import imagine from '../src/stages/imagine/chart.js';
import { buildRows, createRun, HARD, SOFT, laneEdges, laneOf } from '../src/lane/engine.js';

for (const lanes of [3, 5]) {
  const rows = buildRows(chart, { lanes, seed: 7 });
  assert.ok(rows.length > 100, 'one row per playable note');

  // exactly one clear lane per row, every other lane has a hazard, the clear lane has none
  for (const r of rows) {
    assert.equal(r.haz.length, lanes);
    assert.equal(r.haz.filter(h => h === null).length, 1);
    assert.equal(r.haz[r.clear], null);
    r.haz.forEach((h, l) => { if (l !== r.clear) assert.ok(SOFT.includes(h) || HARD.includes(h), h); });
  }

  // lanes are used roughly evenly, so no lane is neglected
  const use = Array(lanes).fill(0);
  rows.forEach(r => use[r.clear]++);
  use.forEach(n => assert.ok(n > rows.length / lanes * 0.5, `lane use ${use}`));

  // deterministic: same song, same road
  assert.deepEqual(buildRows(chart, { lanes, seed: 7 }).slice(0, 20), rows.slice(0, 20));

  // a perfect run: all clear, one step per press, combo builds
  const perfect = createRun(rows, { mode: 'points' });
  rows.forEach((r, i) => {
    const res = perfect.press(r.clear, 1000 + i * 400);
    assert.equal(res.outcome, 'clear'); assert.equal(res.rowIndex, i); assert.equal(res.carLane, r.clear);
  });
  assert.ok(perfect.finished); assert.equal(perfect.press(0, 0), null);
  assert.equal(perfect.state.hards + perfect.state.softs, 0);
  assert.equal(perfect.state.best, rows.length);

  // a wrong press still steps forward; soft keeps the lane, hard throws the car back to the clear lane
  const run = createRun(rows, { mode: 'time' });
  const r0 = rows[0];
  const softLane = r0.haz.findIndex(h => h && SOFT.includes(h));
  const hardLane = r0.haz.findIndex(h => h && HARD.includes(h));
  const lane = softLane >= 0 ? softLane : hardLane;
  const res = run.press(lane, 0);
  assert.equal(run.state.index, 1);
  assert.equal(res.outcome, softLane >= 0 ? 'soft' : 'hard');
  assert.equal(res.carLane, softLane >= 0 ? softLane : r0.clear);
  assert.ok(run.state.penaltySeconds > 0);
  assert.equal(run.state.combo, 0);
  assert.ok(run.seconds(2000) >= 2 + run.state.penaltySeconds - 1e-9);
}

// hard tiles throw the car back; find one and check
{
  const rows = buildRows(chart, { lanes: 5 });
  const i = rows.findIndex(r => r.haz.some(h => h && HARD.includes(h)));
  const run = createRun(rows, { startIndex: i });
  const lane = rows[i].haz.findIndex(h => h && HARD.includes(h));
  const res = run.press(lane, 0);
  assert.equal(res.outcome, 'hard'); assert.equal(res.carLane, rows[i].clear); assert.equal(res.pressedLane, lane);
}

// hazards: soft and hard both appear, and hard share grows over the song
{
  const rows = buildRows(chart, { lanes: 5 });
  const share = rs => { let h = 0, t = 0; rs.forEach(r => r.haz.forEach(k => { if (k) { t++; if (HARD.includes(k)) h++; } })); return h / t; };
  const a = share(rows.slice(0, Math.floor(rows.length / 3))), b = share(rows.slice(-Math.floor(rows.length / 3)));
  assert.ok(a > 0.15 && a < 0.5 && b > a, `hard share ${a.toFixed(2)} -> ${b.toFixed(2)}`);
}

// pitch bands
{
  const e = laneEdges([40, 50, 60, 70, 80, 90], 3);
  assert.equal(laneOf(40, e), 0); assert.equal(laneOf(60, e), 1); assert.equal(laneOf(90, e), 2);
}
// Level 2: the first movement cut (bars 1-4 and 42-69), gentler road
{
  const rows = buildRows(moon, { lanes: 3, bars: [[1, 4], [42, 69]], hard: [0.1, 0.3] });
  assert.ok(rows.length > 300 && rows.length < 400, `rows ${rows.length}`);
  assert.ok(rows.every(r => r.bar <= 4 || r.bar >= 42));
  const hs = rs => { let h = 0, n = 0; rs.forEach(r => r.haz.forEach(k => { if (k) { n++; if (HARD.includes(k)) h++; } })); return h / n; };
  assert.ok(hs(rows) < 0.3, `gentle: ${hs(rows)}`);
  const use = [0, 0, 0]; rows.forEach(r => use[r.clear]++);
  use.forEach(n => assert.ok(n > rows.length / 3 * 0.6, `lane use ${use}`));
}
// Level 3: Imagine, a chord arrangement: 52 bars, one arpeggio per bar, calm road, all three lanes used
{
  const rows = buildRows(imagine, { lanes: 3, hard: [0.05, 0.2] });
  assert.equal(rows.length, 52 * 8);
  const use = [0, 0, 0]; rows.forEach(r => use[r.clear]++);
  use.forEach(n => assert.ok(n > rows.length / 3 * 0.6, `lane use ${use}`));
  const rows5 = buildRows(imagine, { lanes: 5, hard: [0.05, 0.2] });
  const u5 = Array(5).fill(0); rows5.forEach(r => u5[r.clear]++);
  u5.forEach(n => assert.ok(n > 20, `5-lane use ${u5}`));
}
console.log('lane engine: all tests passed');
