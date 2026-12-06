// Soft pastel clouds drifting across the sky.
export default { label: 'Clouds', create(c) {
  const k = Array.from({ length: 6 }, (_, i) => ({ x: c.rnd() * 1.4 - .2, y: .06 + c.rnd() * .3, w: .22 + c.rnd() * .22, v: .006 + c.rnd() * .012 }));
  return { update(dt) { const { g, W, H } = c; for (const p of k) { p.x += p.v * dt; if (p.x > 1.3) p.x = -.3; const cx = p.x * W, cy = p.y * H, r = p.w * W;
    for (const [dx, dy, s] of [[0, 0, 1], [-.5, .1, .7], [.5, .08, .75], [.15, -.12, .65]]) { const gr = g.createRadialGradient(cx + dx * r, cy + dy * r * .4, 0, cx + dx * r, cy + dy * r * .4, r * s * .6); gr.addColorStop(0, 'rgba(255,238,250,.5)'); gr.addColorStop(1, 'rgba(255,238,250,0)'); g.fillStyle = gr; g.fillRect(cx + dx * r - r, cy + dy * r * .4 - r, r * 2, r * 2); } } } }; } };
