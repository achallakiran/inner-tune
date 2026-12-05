// Keyframed look values (colours + numbers) interpolated over a 0..1 timeline.
// A stage describes its lighting story as keyframes; the core turns them into live values.
import * as THREE from 'three';

export function createPalette(keyframes) {
  const frames = keyframes
    .map(k => ({ t: k.t, v: toValues(k.values) }))
    .sort((a, b) => a.t - b.t);
  const out = {};
  for (const [name, val] of Object.entries(frames[0].v)) out[name] = val instanceof THREE.Color ? val.clone() : val;

  function sample(t) {
    t = Math.min(1, Math.max(0, t));
    let i = 0;
    while (i < frames.length - 2 && t > frames[i + 1].t) i++;
    const a = frames[i], b = frames[Math.min(i + 1, frames.length - 1)];
    const span = b.t - a.t || 1;
    const k = smooth(Math.min(1, Math.max(0, (t - a.t) / span)));
    for (const name of Object.keys(out)) {
      const va = a.v[name], vb = b.v[name] ?? va;
      if (va instanceof THREE.Color) out[name].copy(va).lerp(vb, k);
      else out[name] = va + (vb - va) * k;
    }
    return out;
  }
  return { sample, values: out };
}

function toValues(values) {
  const v = {};
  for (const [name, val] of Object.entries(values)) v[name] = typeof val === 'string' ? new THREE.Color(val) : val;
  return v;
}

const smooth = x => x * x * (3 - 2 * x);
