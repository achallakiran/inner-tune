// Convert a single-voice ABC tune (melody + optional chord symbols) into an Inner Tune chart.
// usage: node tools/abc2chart.mjs SCORE.abc OUT.js [--bpm 132 (quarter notes/min)] [--loops N] [--ramp 0.4 (speed up by that fraction over the song)] [--order "Tune 1,Tune 2"] [--credit "..."]
// Handles key signatures, inline key changes, |: :| repeats with 1st/2nd endings, ties, broken rhythm (> <), triplets (3, chords [..] (top note kept).
import fs from 'fs';
const [src, out, ...rest] = process.argv.slice(2);
const opt = k => { const i = rest.indexOf('--' + k); return i < 0 ? null : rest[i + 1]; };
const bpm = +(opt('bpm') || 120);
const credit = opt('credit') || '';
const lines = fs.readFileSync(src, 'utf8').split('\n');
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hdr = k => { const l = lines.find(l => l.startsWith(k + ':')); return l ? l.slice(2).trim() : null; };
const meter = (hdr('M') || '4/4').split('/').map(Number);
let L = (hdr('L') || (meter[0] / meter[1] < .75 ? '1/16' : '1/8')).split('/').map(Number);
const unit = 60 / bpm * 4 * L[0] / L[1];

// ---- key signatures
const FIFTHS = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7 };
const MODE = { '': 0, maj: 0, major: 0, ion: 0, ionian: 0, mix: -1, mixolydian: -1, dor: -2, dorian: -2, min: -3, m: -3, minor: -3, aeo: -3, aeolian: -3, phr: -4, phrygian: -4, lyd: 1, lydian: 1, loc: -5, locrian: -5 };
const SH = ['F', 'C', 'G', 'D', 'A', 'E', 'B'], FL = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
function keySig(k) {
  const m = k.trim().match(/^([A-G])([#b]?)\s*([A-Za-z]*)/); if (!m) return {};
  const f = (FIFTHS[m[1] + m[2]] ?? 0) + (MODE[m[3].toLowerCase()] ?? 0);
  const o = {}; if (f > 0) SH.slice(0, f).forEach(l => o[l] = 1); if (f < 0) FL.slice(0, -f).forEach(l => o[l] = -1); return o;
}
// ---- tokenise
let bodyStart = lines.findIndex(l => l.startsWith('K:'));
const sectionNames = lines.filter(l => l.startsWith('P:')).map(l => l.slice(2).trim());
let body = lines.slice(bodyStart + 1).filter(l => !/^%/.test(l)).join('\n');
const key0 = keySig(lines[bodyStart].slice(2));
function lenOf(n, sl, def = 1) { let v = n ? +n : def; if (sl) { const m = sl.match(/^(\/+)(\d*)$/); if (m) v = m[2] ? v / +m[2] : v / Math.pow(2, m[1].length); } return v; }
function tokenise(text) {
  const toks = []; let key = { ...key0 }, acc = {}, bar = 1, trip = 0, brk = 0, chord = null;
  const re = /"([^"]*)"|!([^!]*)!|\[([A-Za-z]):([^\]]*)\]|\(([2-9])|(\|:|:\||::|\|\]|\|\||\|)(?:\s*\[?([12])(?![\d\/]))?|\[((?:[\^_=]*[A-Ga-g][',]*\d*\/*\d*)+)\](\d*)(\/*\d*)|([\^_=]{0,2})([A-Ga-g])([',]*)(\d*)(\/*\d*)(-?)([<>]?)|[zx](\d*)(\/*\d*)|\S/g;
  let m; while ((m = re.exec(text))) {
    if (m[1] !== undefined) { if (/^[A-G]/.test(m[1])) chord = m[1]; continue; }
    if (m[2] !== undefined) continue;
    if (m[3]) { if (m[3] === 'K') { key = keySig(m[4]); } continue; }
    if (m[5]) { trip = 3; continue; }
    if (m[6]) { const b = m[6]; toks.push({ t: 'bar', start: b === '|:' || b === '::', end: b === ':|' || b === '::', ending: m[7] ? +m[7] : 0 }); if (b !== '|:') { /* bar number assigned later */ } acc = {}; continue; }
    if (m[8] !== undefined) { // chord: keep the top note
      const ns = [...m[8].matchAll(/([\^_=]*)([A-Ga-g])([',]*)/g)].map(x => pitch(x[1], x[2], x[3])); let top = Math.max(...ns);
      toks.push({ t: 'note', m: top, len: lenOf(m[9], m[10]), tie: false, chord }); chord = null; continue;
    }
    if (m[12]) {
      const p = pitch(m[11], m[12], m[13]); let len = lenOf(m[14], m[15]);
      if (trip) { len *= 2 / 3; trip--; }
      if (brk) { len *= brk > 0 ? .5 : 1.5; brk = 0; }
      if (m[17] === '>') { len *= 1.5; brk = 1; } else if (m[17] === '<') { len *= .5; brk = -1; }
      toks.push({ t: 'note', m: p, len, tie: m[16] === '-', chord }); chord = null; continue;
    }
    if (m[0][0] === 'z' || m[0][0] === 'x') { toks.push({ t: 'rest', len: lenOf(m[18], m[19]) }); continue; }
  }
  function pitch(a, L, o) {
    const up = L === L.toLowerCase(); let oct = up ? 5 : 4; for (const c of o) oct += c === "'" ? 1 : -1;
    const k = L.toUpperCase() + oct;
    if (a) acc[k] = a.includes('^') ? a.length : a.includes('_') ? -a.length : 0;
    const semis = k in acc ? acc[k] : (key[L.toUpperCase()] || 0);
    return 12 * (oct + 1) + PC[L.toUpperCase()] + semis;
  }
  return toks;
}
// ---- split into sections if the file has P: parts
let order = opt('order');
let toks = [];
if (sectionNames.length && order) {
  const secs = {}; let cur = null;
  for (const l of lines.slice(bodyStart + 1)) { const p = l.match(/^P:(.*)/); if (p) { cur = p[1].trim(); secs[cur] = ''; continue; } if (cur && !/^[A-Z]:|^%/.test(l)) secs[cur] += '\n' + l; }
  for (const n of order.split(',').map(s => s.trim())) toks.push(...tokenise(secs[n]), { t: 'bar', start: false, end: false, ending: 0, join: true });
} else toks = tokenise(body);
// ---- expand repeats
const play = []; { let i = 0, repStart = 0, second = false, guard = 0;
  while (i < toks.length && guard++ < 20000) {
    const t = toks[i];
    if (t.t === 'bar') {
      if (t.ending === 1 && second) { while (i < toks.length && !(toks[i].t === 'bar' && toks[i].ending === 2)) i++; continue; }
      if (t.end && !second) { second = true; i = repStart; continue; }
      if (t.end && second) second = false;
      if (t.start) { repStart = i + 1; second = false; }
    }
    play.push(t); i++;
  } }
const loops = +(opt('loops') || 1); if (loops > 1) { const one = play.slice(); for (let k = 1; k < loops; k++) play.push(...one); }
// ---- build steps
const PCN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const steps = []; let bar = 1, last = null;
for (const t of play) {
  if (t.t === 'bar') { if (last || steps.length) bar++; continue; }
  if (t.t === 'rest') { if (last) last.gap += t.len * unit; continue; }
  if (last && last.tied) { last.gap += t.len * unit; last.tied = t.tie; continue; }
  const s = { c: t.m % 9, m: t.m, gap: t.len * unit, bar, a: [] };
  if (t.chord) { const r = 36 + PCN[t.chord[0]] + (t.chord[1] === '#' ? 1 : t.chord[1] === 'b' ? -1 : 0); s.a.push([0, r], [0, r + 7]); }
  s.tied = t.tie; steps.push(s); last = s;
}
const ramp = +(opt('ramp') || 0); if (ramp) steps.forEach((s, i) => s.gap *= 1 - ramp * i / steps.length);
for (const s of steps) { delete s.tied; s.gap = +s.gap.toFixed(3); }
const nb = new Set(steps.map(s => s.bar)); let n = 0; const remap = {}; [...nb].sort((a, b) => a - b).forEach(b => remap[b] = ++n); for (const s of steps) s.bar = remap[s.bar];
const bars = n;
const title = hdr('T') || src;
fs.writeFileSync(out, `// Generated by tools/abc2chart.mjs from ${src}. ${credit}\n// Each step: c = grid cell, m = MIDI note, gap = seconds to the next note, bar = bar number, a = bass notes sounded automatically.\nexport default ${JSON.stringify({ bpm, bars, steps })};\n`);
console.log(title, '| steps', steps.length, 'bars', bars, 'seconds', steps.reduce((t, s) => t + s.gap, 0).toFixed(1), 'range', Math.min(...steps.map(s => s.m)), Math.max(...steps.map(s => s.m)));
