export default { label: 'Snow', create(c) {
  const f = Array.from({ length: 170 }, () => ({ x: c.rnd(), y: c.rnd(), v: .05 + c.rnd() * .09, s: 1.2 + c.rnd() * 2.8, p: c.rnd() * 6.28 }));
  return { update(dt) { const { g, W, H } = c; g.fillStyle = `rgba(${c.tone[1]},.85)`;
    for (const p of f) { p.y += p.v * dt; p.p += dt * 1.3; p.x += Math.sin(p.p) * .02 * dt + (c.has('wind') ? .05 * dt : 0); if (p.y > 1.02) { p.y = -.02; p.x = c.rnd(); } if (p.x > 1.02) p.x = -.02; g.beginPath(); g.arc(p.x * W, p.y * H, p.s * .62 * (H / 700 + .4), 0, 6.283); g.fill(); } } }; } };
