// Preview of the play grid over the world: a soft dark centre plus borderless, feathered keys.
// Here it only plays back a pattern so the look can be judged; the real input grid comes later.
const LEVELS = [0.46, 0.22, 0.10, 0.05];

export function createKeysPreview(canvas, { colour = '250,215,150', pattern = [0, 1, 2], stepMs = 320 } = {}) {
  const ctx = canvas.getContext('2d');
  const state = { keys: true, well: true, colour, i: 0, last: 0, pattern };
  let W = 0, H = 0, pr = 1;

  function resize() {
    pr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * pr; canvas.height = H * pr;
  }
  window.addEventListener('resize', resize);
  resize();

  function layout() {
    const gw = W * 0.56, gh = H * 0.82, g = Math.min(gw, gh) * 0.07;
    const sw = (gw - 2 * g) / 3, sh = (gh - 2 * g) / 3, x0 = (W - gw) / 2, y0 = (H - gh) / 2 + H * 0.03;
    return { gw, gh, g, sw, sh, x0, y0 };
  }

  function draw(now) {
    if (now - state.last > stepMs) { state.i = (state.i + 1) % state.pattern.length; state.last = now; }
    ctx.setTransform(pr, 0, 0, pr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const L = layout();
    if (state.well) {
      const cx = L.x0 + L.gw / 2, cy = L.y0 + L.gh / 2;
      const r = Math.max(L.gw, L.gh) * 0.62;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, L.gh / L.gw * 1.15);
      const grd = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
      grd.addColorStop(0, 'rgba(2,4,14,0.42)'); grd.addColorStop(0.6, 'rgba(2,4,14,0.25)'); grd.addColorStop(1, 'rgba(2,4,14,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    if (!state.keys) return;
    const seen = new Set();
    for (let s = 0; s < 4; s++) {
      const k = state.pattern[(state.i + s) % state.pattern.length];
      if (seen.has(k)) continue; seen.add(k);
      const r = Math.floor(k / 3), c = k % 3;
      const cx = L.x0 + c * (L.sw + L.g) + L.sw / 2, cy = L.y0 + r * (L.sh + L.g) + L.sh / 2;
      const rad = Math.min(L.sw, L.sh) * 0.62;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(L.sw / L.sh, 1);
      const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
      const a = LEVELS[s];
      grd.addColorStop(0, `rgba(${state.colour},${a})`);
      grd.addColorStop(0.62, `rgba(${state.colour},${a * 0.92})`);
      grd.addColorStop(0.82, `rgba(${state.colour},${a * 0.45})`);
      grd.addColorStop(1, `rgba(${state.colour},0)`);
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }
  return { draw, state };
}
