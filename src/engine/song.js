// Song model v1: the one shape every game mode reads. Old chart files ({bpm, bars, steps[{c,m,gap,bar,a}]}) load through toSong().
//   Song  { id, title, composer, license, bpm, bars, events[], sections[] }
//   (pitch 0 = a rest/marker step; bass = [[delaySeconds, midi], ...])
//   event { t, pitch, dur, strength, bar, beat, cell, bass[] }   t and dur in seconds; cell = piano grid cell used by Lane Drive
export const SONG_VERSION = 1;

export function toSong(chart, meta = {}) {
  const steps = chart.steps ?? [];
  let t = 0;
  const events = steps.map(s => {
    const e = { t: +t.toFixed(4), pitch: s.m, dur: s.gap, strength: s.s ?? 1, bar: s.bar, beat: s.beat ?? 0, cell: s.c, bass: s.a ?? [] };
    t += s.gap; return e;
  });
  const bars = chart.bars ?? (events.at(-1)?.bar ?? 0);
  return {
    v: SONG_VERSION, id: meta.id ?? 'song', title: meta.title ?? '', composer: meta.composer ?? '', license: meta.license ?? 'public-domain tune',
    bpm: chart.bpm ?? 120, bars, events, sections: meta.sections ?? [{ name: 'all', from: 0, to: bars }],
  };
}

// The adapter Lane Drive uses today (and the golden test pins): Song -> chart.
export function songToChart(song) {
  return { bpm: song.bpm, bars: song.bars, steps: song.events.map(e => ({ c: e.cell, m: e.pitch, gap: e.dur, bar: e.bar, a: e.bass })) };
}

export function validateSong(song) {
  const err = [];
  if (!song.events?.length) err.push('no events');
  let t = 0;
  song.events?.forEach((e, i) => {
    if (!(e.dur > 0)) err.push(`event ${i}: dur`);
    if (!Number.isInteger(e.pitch) || (e.pitch !== 0 && (e.pitch < 21 || e.pitch > 108))) err.push(`event ${i}: pitch ${e.pitch}`);
    if (Math.abs(e.t - t) > 0.01) err.push(`event ${i}: t drifts`);
    t += e.dur;
  });
  return err;
}

export const songSeconds = s => s.events.reduce((a, e) => a + e.dur, 0);

// Load a level's chart as a Song. `level` is an entry of src/lane/levels.js.
export async function loadSong(level) {
  return toSong((await level.load()).default, { id: level.id, title: level.title, composer: level.composer });
}
