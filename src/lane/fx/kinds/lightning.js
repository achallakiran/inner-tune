export default { label: 'Lightning', create(c) {
  let flash = 0, next = 3 + c.rnd() * 4, bx = .5;
  const bolt = () => { flash = 1; bx = .15 + c.rnd() * .7; setTimeout(() => { flash = Math.max(flash, .7); }, 90); };
  return { accent(s) { if (flash < .1 && c.rnd() < .18 * s) { bolt(); next = Math.max(next, 3); } },
    update(dt) { const { g, W, H } = c; next -= dt; if (next <= 0) { bolt(); next = 4 + c.rnd() * 7; } if (flash <= .02) return;
      g.fillStyle = `rgba(235,240,255,${Math.min(.75, flash * .7)})`; g.fillRect(0, 0, W, H);
      if (flash > .6) { g.strokeStyle = `rgba(255,255,255,${flash})`; g.lineWidth = 2.5; g.beginPath(); let x = bx * W, y = 0; g.moveTo(x, y); while (y < H * .42) { x += (c.rnd() - .5) * 36; y += 14 + c.rnd() * 16; g.lineTo(x, y); } g.stroke(); }
      flash *= Math.pow(.02, dt * 1.6); } }; } };
