// Ballet formations on every song: deterministic, first/last bar circle, never three bars of one shape, a real mix.
// Run: node tools/test-formations.mjs
import assert from 'node:assert/strict';
import { LEVELS } from '../src/lane/levels.js';
import { buildRows } from '../src/lane/engine.js';
import { loadSong, songToChart } from '../src/engine/song.js';
import { planFormations } from '../src/modes/ballet/formations.js';
let songs = 0; const tot = [0, 0, 0];
for (const lv of LEVELS) {
  const rows = buildRows(songToChart(await loadSong(lv)), { lanes: 3, seed: 7, bars: lv.bars, hard: lv.hard });
  const f = planFormations(rows, 7); assert.deepEqual(f, planFormations(rows, 7)); assert.equal(f.length, rows.length);
  assert.equal(f[0], 0); assert.equal(f.at(-1), 0);
  const seq = f.filter((x, i) => i === 0 || rows[i].bar !== rows[i - 1].bar);
  for (let i = 2; i < seq.length; i++) assert.ok(!(seq[i] === seq[i - 1] && seq[i] === seq[i - 2]), `${lv.id}: 3 in a row at bar ${i}`);
  seq.forEach(x => tot[x]++); songs++;
}
console.log(`formations ok: ${songs} songs, bars circle/line/cross = ${tot.join('/')}`);
