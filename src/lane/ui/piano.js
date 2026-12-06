// The piano at the bottom of Lane Drive: one white key per lane (black keys are decoration only).
// One finger at a time: a second touch while one is down is ignored (no chords). The key under the clear lane glows green.
export function createPiano(root, onPress) {
  const down = new Set();
  let lanes = 0, clear = -1, flashes = [], preview = [];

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
    root.querySelectorAll('.wkey').forEach(el => {
      const l = +el.dataset.lane, f = flashes.find(x => x.lane === l);
      el.dataset.state = f ? f.kind : l === clear ? 'clear' : '';
      let b = el.querySelector('.badge'); const pv = preview.map((p, i) => ({ ...p, i })).filter(p => p.lane === l);
      if (!pv.length) { b?.remove(); return; }
      if (!b) { b = document.createElement('span'); b.className = 'badge'; el.appendChild(b); }
      b.innerHTML = pv.map(p => `<i style="background:${p.color}">${p.i + 1}</i>`).join('');
    });
  }

  return {
    /** Rebuild for a lane count, laid out under the lanes: width LWpx centred in W, height KH. */
    layout(W, KH, LWpx, n) {
      lanes = n;
      root.style.height = KH + 'px';
      root.innerHTML = '<div class="deck"></div>';
      const deck = root.firstChild; deck.style.width = LWpx + 'px'; deck.style.left = (W - LWpx) / 2 + 'px';
      for (let i = 0; i < n; i++) { const k = document.createElement('div'); k.className = 'wkey'; k.dataset.lane = i; deck.appendChild(k); }
      for (let i = 1; i < n; i++) { const b = document.createElement('div'); b.className = 'bkey'; b.style.left = (i / n * 100) + '%'; deck.appendChild(b); }
      paint();
    },
    /** The key to press now (the clear lane of the next row). */
    setClear(lane) { clear = lane; paint(); },
    /** Numbered badges on the keys of the next balls: [{ lane, color }, ...] in order (clown stage). */
    setPreview(list) { preview = list ?? []; paint(); },
    /** Show how a press went: 'clear' | 'soft' | 'hard'. */
    flash(lane, kind) {
      const f = { lane, kind }; flashes.push(f); paint();
      setTimeout(() => { flashes = flashes.filter(x => x !== f); paint(); }, 280);
    },
  };
}
