// Weather for Lane Drive: a light 2D overlay (rain, snow, wind, fog, lightning) that sits over the 3D world and under the film/UI layers.
// Cheap on purpose: a few hundred particles and a handful of gradients, so older phones keep their frame rate.
// kinds: 'rain' | 'snow' | 'wind' | 'fog' | 'lightning' (combine freely).  weather.accent(strength) can trigger a flash on a loud note.
import * as THREE from 'three';
export const WEATHER_KINDS = ['rain', 'snow', 'wind', 'fog', 'lightning'];

export function createWeather(world, kinds = [], { film = false } = {}) {
  const on = new Set(kinds.filter(k => WEATHER_KINDS.includes(k)));
  const cv = document.createElement('canvas'); cv.id = 'weather';
  Object.assign(cv.style, { position: 'fixed', left: 0, top: 0, pointerEvents: 'none', zIndex: 3 });
  document.body.appendChild(cv);
  const g = cv.getContext('2d'); let W = 1, H = 1, dpr = 1;
  const rnd = Math.random;
  const fog = world.scene.fog, fog0 = fog ? { near: fog.near, far: fog.far } : null;
  if (on.has('fog') && fog) { fog.near = fog0.near * .25; fog.far = fog0.far * .5; }
  if (on.has('rain') && fog) { fog.near = fog0.near * .6; fog.far = fog0.far * .75; }
  const tone = film ? ['220,220,220', '245,245,245'] : ['190,205,235', '255,255,255'];
  const rain = Array.from({ length: 260 }, () => ({ x: rnd(), y: rnd(), v: .9 + rnd() * .7, l: .5 + rnd() }));
  const snow = Array.from({ length: 170 }, () => ({ x: rnd(), y: rnd(), v: .05 + rnd() * .09, s: 1.2 + rnd() * 2.8, p: rnd() * 6.28 }));
  const leaves = Array.from({ length: 36 }, () => ({ x: rnd(), y: .15 + rnd() * .8, v: .25 + rnd() * .5, s: 2 + rnd() * 3, p: rnd() * 6.28 }));
  const banks = Array.from({ length: 5 }, (_, i) => ({ x: rnd(), y: .28 + i * .09, w: .55 + rnd() * .5, v: .01 + rnd() * .02 }));
  let flash = 0, nextBolt = 3 + rnd() * 4, t = 0, boltX = .5;

  function resize(w, h) { dpr = Math.min(window.devicePixelRatio || 1, 2); W = w; H = h; cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function bolt() { flash = 1; boltX = .15 + rnd() * .7; setTimeout(() => { flash = Math.max(flash, .7); }, 90); }

  function update(dt) {
    t += dt; g.clearRect(0, 0, W, H);
    if (on.has('fog')) for (const b of banks) {
      b.x += b.v * dt; if (b.x > 1.5) b.x = -.6;
      const cx = b.x * W, cy = b.y * H, rx = b.w * W * .6, ry = H * .11;
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rx); gr.addColorStop(0, `rgba(${tone[0]},.34)`); gr.addColorStop(1, `rgba(${tone[0]},0)`);
      g.save(); g.translate(0, cy); g.scale(1, ry / rx); g.translate(0, -cy); g.fillStyle = gr; g.fillRect(cx - rx, cy - rx, rx * 2, rx * 2); g.restore();
    }
    if (on.has('rain')) {
      g.strokeStyle = `rgba(${tone[0]},.42)`; g.lineWidth = 1.2; g.beginPath();
      const slant = .18 + (on.has('wind') ? .25 : 0);
      for (const d of rain) { d.y += d.v * dt * 1.1; d.x -= d.v * dt * slant * .5; if (d.y > 1) { d.y = -.05; d.x = rnd() * 1.3; } if (d.x < -.05) d.x += 1.2;
        const x = d.x * W, y = d.y * H, L = 14 * d.l * (H / 600 + .5); g.moveTo(x, y); g.lineTo(x + L * slant, y - L); }
      g.stroke();
    }
    if (on.has('snow')) {
      g.fillStyle = `rgba(${tone[1]},.85)`;
      for (const f of snow) { f.y += f.v * dt; f.p += dt * 1.3; f.x += Math.sin(f.p) * .02 * dt + (on.has('wind') ? .05 * dt : 0); if (f.y > 1.02) { f.y = -.02; f.x = rnd(); } if (f.x > 1.02) f.x = -.02;
        g.beginPath(); g.arc(f.x * W, f.y * H, f.s * .62 * (H / 700 + .4), 0, 6.283); g.fill(); }
    }
    if (on.has('wind') && !on.has('snow')) {
      for (const l of leaves) { l.x += l.v * dt * .55; l.p += dt * 4; if (l.x > 1.05) { l.x = -.05; l.y = .15 + rnd() * .8; }
        const x = l.x * W, y = l.y * H + Math.sin(l.p) * 10; g.fillStyle = film ? 'rgba(240,240,240,.8)' : 'rgba(228,190,110,.85)';
        g.save(); g.translate(x, y); g.rotate(l.p); g.fillRect(-l.s, -l.s * .5, l.s * 2, l.s); g.restore(); }
      g.strokeStyle = `rgba(${tone[1]},.14)`; g.lineWidth = 1; g.beginPath();
      for (let i = 0; i < 7; i++) { const y = ((i * .137 + t * .05 * (1 + i % 3)) % 1) * H, x = (((t * .35 * (1 + i % 2)) + i * .21) % 1.2 - .1) * W; g.moveTo(x, y); g.lineTo(x + W * .14, y - 4); }
      g.stroke();
    }
    if (on.has('lightning')) {
      nextBolt -= dt; if (nextBolt <= 0) { bolt(); nextBolt = 4 + rnd() * 7; }
      if (flash > .02) {
        g.fillStyle = `rgba(235,240,255,${Math.min(.75, flash * .7)})`; g.fillRect(0, 0, W, H);
        if (flash > .6) { g.strokeStyle = `rgba(255,255,255,${flash})`; g.lineWidth = 2.5; g.beginPath(); let x = boltX * W, y = 0; g.moveTo(x, y); while (y < H * .42) { x += (rnd() - .5) * 36; y += 14 + rnd() * 16; g.lineTo(x, y); } g.stroke(); }
        flash *= Math.pow(.02, dt * 1.6);
      }
    }
  }
  /** A loud note or a hard hit: with lightning on, sometimes strike. */
  function accent(strength = 1) { if (on.has('lightning') && flash < .1 && rnd() < .18 * strength) { bolt(); nextBolt = Math.max(nextBolt, 3); } }
  return { resize, update, accent, kinds: [...on], dispose() { cv.remove(); if (fog0) { fog.near = fog0.near; fog.far = fog0.far; } } };
}
