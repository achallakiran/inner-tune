// Slow, glowing fireflies drifting through the air.
export default { label: 'Fireflies', create(c) {
  const f = Array.from({ length: 26 }, () => ({ x: c.rnd(), y: .25 + c.rnd() * .55, p: c.rnd() * 6.28, v: .02 + c.rnd() * .03 }));
  return { update(dt) { const { g, W, H } = c; for (const p of f) { p.p += dt * (.6 + p.v * 10); p.x += Math.cos(p.p) * p.v * dt; p.y += Math.sin(p.p * .8) * p.v * dt * .6; if (p.x < -.05) p.x = 1.05; if (p.x > 1.05) p.x = -.05;
    const a = .25 + .75 * Math.max(0, Math.sin(c.t * .9 + p.p * 3)), x = p.x * W, y = p.y * H, r = 9 * (H / 700 + .5); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,244,170,${a})`); gr.addColorStop(.25, `rgba(255,230,140,${a * .5})`); gr.addColorStop(1, 'rgba(255,230,140,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } } }; } };
