// Performance budget: a small FPS meter plus switches for every heavy visual feature.
// Each feature is a named switch; auto-quality turns the most expensive ones off, in order, when FPS stays low.
const KEY = 'innertune.fx';
export const FEATURES = [ // ordered by cost, most expensive first (auto-quality drops them in this order)
  ['sharp', 'Sharp'],     // full device pixel ratio (off = 1x)
  ['weather', 'Weather'],
  ['look', 'Film/Glow'],  // film grain and dream glow overlays
];
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };

export function createPerf({ onChange, floor = 40, hold = 3 } = {}) {
  const saved = load();
  const st = { sharp: true, weather: true, look: true, auto: true, meter: false, hints: true, ...saved };
  let warm = 0, frames = 0, acc = 0, fps = 60, low = 0, last = 0, dropped = [];
  const emit = (persist = true) => { if (persist) save(userSet); onChange?.({ ...st }); };
  const userSet = { ...saved }; // auto-quality drops last for this session only; only your own choices are saved
  const meter = document.createElement('div');
  meter.id = 'fpsMeter'; document.body.appendChild(meter);
  const show = () => { meter.style.display = st.meter ? 'block' : 'none'; };
  show();
  return {
    state: st,
    get fps() { return fps; },
    get dropped() { return dropped; },
    set(k, v) { st[k] = v; userSet[k] = v; if (v) dropped = dropped.filter(x => x !== k); show(); emit(); },
    // call once per frame with the rAF timestamp; paused frames are skipped by the caller
    tick(now) {
      if (last) { acc += now - last; frames++; }
      last = now;
      if (acc >= 1000) {
        fps = Math.round(frames * 1000 / acc); frames = 0; acc = 0;
        if (st.meter) meter.textContent = `${fps} fps${dropped.length ? ' · off: ' + dropped.join(',') : ''}`;
        if ((warm += 1) < 4) { low = 0; } else if (st.auto && fps < floor) {
          if (++low >= hold) { low = 0; const k = FEATURES.map(f => f[0]).find(f => st[f]); if (k) { st[k] = false; dropped.push(k); emit(false); } }
        } else low = 0;
      }
    },
    pause() { last = 0; }, // avoid a huge delta after the pause menu
  };
}
