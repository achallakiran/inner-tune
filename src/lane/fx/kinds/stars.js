// Twinkling stars in the sky and the odd shooting star (dream and night stages).
export default { label: 'Stars', create(c) {
  const s = Array.from({ length: 80 }, () => ({ x: c.rnd(), y: c.rnd() * .42, r: .6 + c.rnd() * 1.6, p: c.rnd() * 6.28, f: .6 + c.rnd() * 1.6 }));
  let shoot = null, next = 3 + c.rnd() * 4;
  return { update(dt) { const { g, W, H } = c; for (const p of s) { const a = .35 + .65 * (.5 + .5 * Math.sin(c.t * p.f + p.p)); g.fillStyle = `rgba(255,246,220,${a})`; g.beginPath(); g.arc(p.x * W, p.y * H, p.r * (H / 700 + .5), 0, 6.283); g.fill(); }
    next -= dt; if (!shoot && next <= 0) { shoot = { x: .2 + c.rnd() * .6, y: .03 + c.rnd() * .12, t: 0 }; next = 5 + c.rnd() * 6; }
    if (shoot) { shoot.t += dt; const k = shoot.t / .8, x = (shoot.x - k * .22) * W, y = (shoot.y + k * .12) * H; const gr = g.createLinearGradient(x, y, x + 90, y - 48); gr.addColorStop(0, `rgba(255,255,255,${1 - k})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90, y - 48); g.stroke(); if (k >= 1) shoot = null; } } }; } };
