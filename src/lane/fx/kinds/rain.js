export default { label: 'Rain', fog: [.6, .75], create(c) {
  const d = Array.from({ length: 260 }, () => ({ x: c.rnd(), y: c.rnd(), v: .9 + c.rnd() * .7, l: .5 + c.rnd() }));
  return { update(dt) { const { g, W, H } = c; g.strokeStyle = `rgba(${c.tone[0]},.42)`; g.lineWidth = 1.2; g.beginPath(); const slant = .18 + (c.has('wind') ? .25 : 0);
    for (const p of d) { p.y += p.v * dt * 1.1; p.x -= p.v * dt * slant * .5; if (p.y > 1) { p.y = -.05; p.x = c.rnd() * 1.3; } if (p.x < -.05) p.x += 1.2; const x = p.x * W, y = p.y * H, L = 14 * p.l * (H / 600 + .5); g.moveTo(x, y); g.lineTo(x + L * slant, y - L); } g.stroke(); } }; } };
