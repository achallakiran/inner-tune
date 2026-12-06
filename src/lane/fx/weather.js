// Weather for Lane Drive: a light 2D overlay that sits over the 3D world and under the film/UI layers. Each weather is a small plugin in ./kinds.
// weather.accent(strength) lets a loud note or hard hit trigger effects (lightning). Cheap on purpose: a few hundred particles.
import { KINDS } from './kinds/index.js';
export const WEATHER_KINDS = Object.keys(KINDS);
export const weatherLabel = k => KINDS[k]?.label ?? k;

export function createWeather(world, kinds = [], { film = false } = {}) {
  const ids = kinds.filter(k => KINDS[k]);
  const cv = document.createElement('canvas'); cv.id = 'weather';
  Object.assign(cv.style, { position: 'fixed', left: 0, top: 0, pointerEvents: 'none', zIndex: 3 }); document.body.appendChild(cv);
  const g = cv.getContext('2d');
  const c = { g, W: 1, H: 1, t: 0, rnd: Math.random, film, tone: film ? ['220,220,220', '245,245,245'] : ['190,205,235', '255,255,255'], has: k => ids.includes(k) };
  const fog = world.scene.fog, fog0 = fog ? { near: fog.near, far: fog.far } : null;
  if (fog) { let n = 1, f = 1; for (const id of ids) if (KINDS[id].fog) { n = Math.min(n, KINDS[id].fog[0]); f = Math.min(f, KINDS[id].fog[1]); } fog.near = fog0.near * n; fog.far = fog0.far * f; }
  const inst = ids.map(id => KINDS[id].create(c));
  let dpr = 1;
  return {
    kinds: ids,
    resize(w, h) { dpr = Math.min(window.devicePixelRatio || 1, 2); c.W = w; c.H = h; cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0); },
    update(dt) { c.t += dt; g.clearRect(0, 0, c.W, c.H); for (const i of inst) i.update(dt); },
    accent(s = 1) { for (const i of inst) i.accent?.(s); },
    dispose() { cv.remove(); if (fog0) { fog.near = fog0.near; fog.far = fog0.far; } },
  };
}
