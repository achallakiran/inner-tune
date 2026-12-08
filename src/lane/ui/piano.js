// The piano at the bottom of Lane Drive: one white key per lane (black keys are decoration only).
// One finger at a time: a second touch while one is down is ignored (no chords). The key under the clear lane glows green.
export function createPiano(root, onPress) {
  const down = new Set();
  let lanes = 0, clear = -1, flashes = [], menu = null;

  root.addEventListener('pointerdown', e => {
    const key = e.target.closest('[data-lane]');
    if (!key || down.size > 0) return;
    e.preventDefault();
    down.add(e.pointerId);
    onPress(+key.dataset.lane);
  });
  const up = e => down.delete(e.pointerId);
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('lostpointercapture', up);

  function paint() {
    root.querySelectorAll('.wkey, .bkey[data-lane]').forEach(el => {
      const l = +el.dataset.lane, f = flashes.find(x => x.lane === l);
      if (menu) { const c = menu[l]; el.dataset.state = c ? (f ? 'menuhit' : 'menu') : 'off'; if (c) { el.style.setProperty('--kc', c); el.style.setProperty('--kg', c + '99'); } else el.style.removeProperty('--kc'); return; }
      el.style.removeProperty('--kc'); el.style.removeProperty('--kg');
      el.dataset.state = f ? f.kind : l === clear ? 'clear' : '';
    });
  }

  return {
    /** Rebuild for a lane count, laid out under the lanes: width LWpx centred in W, height KH. */
    layout(W, KH, LWpx, n, war = false) {
      lanes = n;
      root.style.height = KH + 'px';
      root.innerHTML = '<div class="deck"></div>';
      const deck = root.firstChild; deck.style.width = LWpx + 'px'; deck.style.left = (W - LWpx) / 2 + 'px';
      if (war) {   // tank: three white keys (lanes 0, 2, 4) and two black keys you can press (lanes 1, 3)
        for (const i of [0, 2, 4]) { const k = document.createElement('div'); k.className = 'wkey'; k.dataset.lane = i; deck.appendChild(k); }
        for (const i of [1, 3]) { const b = document.createElement('div'); b.className = 'bkey play'; b.dataset.lane = i; b.style.left = (i === 1 ? 33.333 : 66.666) + '%'; deck.appendChild(b); }
        paint(); return;
      }
      for (let i = 0; i < n; i++) { const k = document.createElement('div'); k.className = 'wkey'; k.dataset.lane = i; deck.appendChild(k); }
      for (let i = 1; i < n; i++) { const b = document.createElement('div'); b.className = 'bkey'; b.style.left = (i / n * 100) + '%'; deck.appendChild(b); }
      paint();
    },
    /** Menu mode: { lane: '#rrggbb' } paints those keys in their colour and dims the rest (null = back to normal play). */
    setMenu(map) { menu = map; paint(); },
    /** The playable keys in left-to-right order: white keys, and black keys that can be pressed (tank/Santa/menu layout). */
    keys() { return { whites: [...root.querySelectorAll('.wkey')].map(e => +e.dataset.lane), blacks: [...root.querySelectorAll('.bkey.play')].map(e => +e.dataset.lane) }; },
    /** The key to press now (the clear lane of the next row). */
    setClear(lane) { clear = lane; paint(); },
    /** Show how a press went: 'clear' | 'soft' | 'hard'. */
    flash(lane, kind) {
      const f = { lane, kind }; flashes.push(f); paint();
      setTimeout(() => { flashes = flashes.filter(x => x !== f); paint(); }, 280);
    },
  };
}
