// The play grid, drawn over the world on its own canvas: a soft dark area plus borderless, feathered keys.
// The brightest key is the note to play; the three fainter ones show what comes next. A key "fills up"
// as its beat approaches and only plays once it is full (tempo gating lives in the conductor).
const LEVELS = [0.5, 0.22, 0.10, 0.05];

export function createKeys(canvas) {
  const ctx = canvas.getContext('2d');
  const state = { colour: '250,215,150', fade: 1, ripples: [] };
  let W = 0, H = 0, pr = 1;

  function resize() {
    pr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * pr; canvas.height = H * pr;
  }
  window.addEventListener('resize', resize);
  resize();

  // Grid sits on the right; the world's story plays out on the left.
  function layout() {
    const gw = W * 0.56, gh = H * 0.82, g = Math.min(gw, gh) * 0.07;
    const sw = (gw - 2 * g) / 3, sh = (gh - 2 * g) / 3;
    const x0 = W - gw - Math.max(W * 0.035, 16), y0 = (H - gh) / 2 + H * 0.03;
    return { gw, gh, g, sw, sh, x0, y0 };
  }
  function cellRect(cell, L = layout()) {
    const r = Math.floor(cell / 3), c = cell % 3;
    return { x: L.x0 + c * (L.sw + L.g), y: L.y0 + r * (L.sh + L.g), w: L.sw, h: L.sh, g: L.g };
  }
  /** Generous hit area: the key plus half the gap around it, a little more above (fingers land high). */
  function hits(cell, x, y) {
    const R = cellRect(cell);
    return x >= R.x - R.g && x <= R.x + R.w + R.g && y >= R.y - R.g * 1.6 && y <= R.y + R.h + R.g;
  }
  function ripple(x, y, kind) { state.ripples.push({ x, y, t: performance.now(), kind }); }

  function blob(R, alpha) {
    const rad = Math.min(R.w, R.h) * 0.62;
    ctx.save(); ctx.translate(R.x + R.w / 2, R.y + R.h / 2); ctx.scale(R.w / R.h, 1);
    const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
    grd.addColorStop(0, `rgba(${state.colour},${alpha})`);
    grd.addColorStop(0.62, `rgba(${state.colour},${alpha * 0.92})`);
    grd.addColorStop(0.82, `rgba(${state.colour},${alpha * 0.45})`);
    grd.addColorStop(1, `rgba(${state.colour},0)`);
    ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }

  /** cells: upcoming grid cells (current first). readiness: 0..1 fill of the current key. */
  function draw(now, cells, readiness, flashAt = 0) {
    ctx.setTransform(pr, 0, 0, pr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const L = layout(), f = state.fade;
    if (f > 0.01) {
      const cx = L.x0 + L.gw / 2, cy = L.y0 + L.gh / 2, r = Math.max(L.gw, L.gh) * 0.62;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, L.gh / L.gw * 1.15);
      const grd = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
      grd.addColorStop(0, `rgba(2,4,14,${0.42 * f})`); grd.addColorStop(0.6, `rgba(2,4,14,${0.25 * f})`); grd.addColorStop(1, 'rgba(2,4,14,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();

      const seen = new Set();
      cells.slice(0, 4).forEach((cell, s) => {
        if (cell == null || seen.has(cell)) return; seen.add(cell);
        let a = LEVELS[s];
        if (s === 0) {
          const flash = Math.max(0, 1 - (now - flashAt) / 180);
          a = LEVELS[0] * (0.3 + 0.7 * readiness) + flash * 0.25;
          if (readiness >= 1) a += Math.sin(now / 220) * 0.03;
        }
        blob(cellRect(cell, L), a * f);
      });
    }
    state.ripples = state.ripples.filter(r => now - r.t < 600);
    for (const r of state.ripples) {
      const k = Math.max(0, now - r.t) / (r.kind === 'hit' ? 600 : 320);
      if (k > 1) continue;
      ctx.strokeStyle = r.kind === 'hit' ? `rgba(${state.colour},${1 - k})` : `rgba(255,255,255,${0.3 * (1 - k)})`;
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x, r.y, 8 + k * (r.kind === 'hit' ? 40 : 18), 0, Math.PI * 2); ctx.stroke();
    }
  }
  return { draw, hits, ripple, state };
}
