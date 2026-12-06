export default { label: 'Fog', fog: [.25, .5], create(c) {
  const b = Array.from({ length: 5 }, (_, i) => ({ x: c.rnd(), y: .28 + i * .09, w: .55 + c.rnd() * .5, v: .01 + c.rnd() * .02 }));
  return { update(dt) { const { g, W, H } = c; for (const p of b) { p.x += p.v * dt; if (p.x > 1.5) p.x = -.6; const cx = p.x * W, cy = p.y * H, rx = p.w * W * .6, ry = H * .11;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rx); gr.addColorStop(0, `rgba(${c.tone[0]},.34)`); gr.addColorStop(1, `rgba(${c.tone[0]},0)`);
    g.save(); g.translate(0, cy); g.scale(1, ry / rx); g.translate(0, -cy); g.fillStyle = gr; g.fillRect(cx - rx, cy - rx, rx * 2, rx * 2); g.restore(); } } }; } };
