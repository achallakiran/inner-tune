// Pink petals tumbling down.
export default { label: 'Petals', create(c) {
  const f = Array.from({ length: 40 }, () => ({ x: c.rnd(), y: c.rnd(), v: .06 + c.rnd() * .07, s: 3 + c.rnd() * 3, p: c.rnd() * 6.28 }));
  return { update(dt) { const { g, W, H } = c; for (const p of f) { p.y += p.v * dt; p.p += dt * 2; p.x += Math.sin(p.p * .7) * .03 * dt + .01 * dt; if (p.y > 1.03) { p.y = -.03; p.x = c.rnd(); } if (p.x > 1.03) p.x = -.03;
    g.fillStyle = 'rgba(255,190,215,.85)'; g.save(); g.translate(p.x * W, p.y * H); g.rotate(p.p); g.scale(1, .55 + .45 * Math.sin(p.p * 1.3)); g.beginPath(); g.ellipse(0, 0, p.s * 1.4, p.s * .8, 0, 0, 6.283); g.fill(); g.restore(); } } }; } };
