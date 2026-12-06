// Safety net: every level's chart must load and build valid rows; a golden file pins chart + row output so refactors can't change songs silently.
// Run: node tools/test-all.mjs        Update golden after an intended change: node tools/test-all.mjs --update
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { LEVELS } from '../src/lane/levels.js';
import { buildRows, createRun, HARD, SOFT } from '../src/lane/engine.js';
import { loadSong, songToChart, validateSong, toSong } from '../src/engine/song.js';

const GOLD = new URL('../tests/golden.json', import.meta.url), update = process.argv.includes('--update');
const gold = existsSync(GOLD) ? JSON.parse(readFileSync(GOLD, 'utf8')) : {}, out = {};
const h = o => createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 12);
const ids = new Set();

for (const lv of LEVELS) {
  assert.ok(!ids.has(lv.id), `duplicate id ${lv.id}`); ids.add(lv.id);
  for (const f of ['title', 'piece', 'composer', 'palette', 'bars', 'hard']) assert.ok(lv[f] !== undefined, `${lv.id} missing ${f}`);
  const raw = (await lv.load()).default;
  const song = await loadSong(lv);
  assert.deepEqual(validateSong(song), [], `${lv.id} song invalid`);
  const chart = songToChart(song);
  assert.equal(h(chart), h({ bpm: raw.bpm, bars: raw.bars, steps: raw.steps.map(x => ({ c: x.c, m: x.m, gap: x.gap, bar: x.bar, a: x.a })) }), `${lv.id} song round trip`);
  assert.ok(Array.isArray(chart) ? chart.length > 20 : chart.steps?.length > 20 || Object.keys(chart).length, `${lv.id} chart empty`);
  const entry = { chart: h(chart) };
  for (const lanes of [3, 5]) {
    const rows = buildRows(chart, { lanes, seed: 7, bars: lv.bars, hard: lv.hard });
    assert.ok(rows.length > 20, `${lv.id} too few rows`);
    for (const r of rows) {
      assert.equal(r.haz.length, lanes);
      assert.equal(r.haz.filter(x => x === null).length, 1, `${lv.id} needs exactly one clear lane`);
      assert.equal(r.haz[r.clear], null);
      r.haz.forEach((x, l) => { if (l !== r.clear) assert.ok(SOFT.includes(x) || HARD.includes(x), `${lv.id} bad hazard ${x}`); });
    }
    const run = createRun(rows, { mode: 'points' });
    rows.forEach(r => run.press(r.clear, 0));
    assert.equal(run.state.clears, rows.length, `${lv.id} perfect run`);
    entry['rows' + lanes] = h(rows); entry['n' + lanes] = rows.length;
  }
  out[lv.id] = entry;
}
if (update || !Object.keys(gold).length) { writeFileSync(GOLD, JSON.stringify(out, null, 1)); console.log(`golden written for ${LEVELS.length} levels`); }
else {
  for (const id of Object.keys(out)) assert.deepEqual(out[id], gold[id], `${id} changed (re-run with --update if intended)`);
  for (const id of Object.keys(gold)) assert.ok(out[id], `${id} disappeared`);
  console.log(`golden matches for ${LEVELS.length} levels`);
}
console.log(`all-levels test passed (${LEVELS.length} levels x 3 and 5 lanes)`);
