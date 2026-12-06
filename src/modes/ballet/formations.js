// Ballet formations: which dance shape each bar uses. Pure and seeded, so a song always gets the same dance.
// 0 circle (slots on a ring, extras orbit it), 1 line (slots on a line, extras sway), 2 cross (extras cross through the centre).
export const FORMS = [{ id: 0, name: 'circle', arc: 1 }, { id: 1, name: 'line', arc: 0 }, { id: 2, name: 'cross', arc: 0 }];

const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// rows: [{bar}] from buildRows. Returns one formation id per row.
export function planFormations(rows, seed = 7) {
  const bars = [];
  for (const r of rows) { if (!bars.length || bars.at(-1).bar !== r.bar) bars.push({ bar: r.bar, n: 0 }); bars.at(-1).n++; }
  const rnd = rng(seed * 313 + 11), perBar = []; let prev = -1, rep = 0;
  bars.forEach((b, i) => {
    let w = [b.n <= 4 ? 2 : 1, b.n >= 6 ? 2.6 : 1, i % 4 === 3 ? 3 : .4];   // slow bars circle, busy bars line up, phrase ends cross through
    if (i === 0 || i === bars.length - 1) w = [1, 0, 0];                     // first and last bar are the circle
    else if (prev >= 0 && rep >= 2) w[prev] = 0;                              // never the same shape three bars running
    let roll = rnd() * w.reduce((a, b) => a + b, 0), f = 0;
    for (; f < 2; f++) { if (roll < w[f]) break; roll -= w[f]; }
    if (w[f] === 0) f = w.findIndex(x => x > 0);
    rep = f === prev ? rep + 1 : 1; prev = f; perBar.push(f);
  });
  const n = perBar.length; if (n > 3 && perBar[n - 2] === 0 && perBar[n - 3] === 0) perBar[n - 2] = 1;   // the closing circle must not make three in a row
  const out = []; let bi = -1, last = null;
  for (const r of rows) { if (r.bar !== last) { bi++; last = r.bar; } out.push(perBar[bi]); }
  return out;
}
