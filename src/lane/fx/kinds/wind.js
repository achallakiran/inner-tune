export default { label: 'Wind', create(c) {
  const l = Array.from({ length: 36 }, () => ({ x: c.rnd(), y: .15 + c.rnd() * .8, v: .25 + c.rnd() * .5, s: 2 + c.rnd() * 3, p: c.rnd() * 6.28 }));
  return { update(dt) { const { g, W, H } = c; if (c.has('snow')) return;
    for (const p of l) { p.x += p.v * dt * .55; p.p += dt * 4; if (p.x > 1.05) { p.x = -.05; p.y = .15 + c.rnd() * .8; } g.fillStyle = c.film ? 'rgba(240,240,240,.8)' : 'rgba(228,190,110,.85)'; g.save(); g.translate(p.x * W, p.y * H + Math.sin(p.p) * 10); g.rotate(p.p); g.fillRect(-p.s, -p.s * .5, p.s * 2, p.s); g.restore(); }
    g.strokeStyle = `rgba(${c.tone[1]},.14)`; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i < 7; i++) { const y = ((i * .137 + c.t * .05 * (1 + i % 3)) % 1) * H, x = (((c.t * .35 * (1 + i % 2)) + i * .21) % 1.2 - .1) * W; g.moveTo(x, y); g.lineTo(x + W * .14, y - 4); } g.stroke(); } }; } };
