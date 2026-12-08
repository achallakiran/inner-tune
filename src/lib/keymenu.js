// Piano-key menus: every option sits above its key, in the key's colour (key and label match). Pressing the key (or tapping the label) picks it.
//   slots: [{ at: 'L'|'M'|'R'|'bL'|'bR', label, color, note, size?: 'big'|'small', onPick }]
//   L/M/R = left / middle / right white key; bL/bR = the two playable black keys (needs the 5-key layout).
import { playNote } from '../core/audio.js';

export function createKeyMenu({ piano, root }) {
  let active = null, wrap = null;
  const laneOf = at => { const { whites: w, blacks: b } = piano.keys(); return at === 'L' ? w[0] : at === 'M' ? w[Math.floor((w.length - 1) / 2)] : at === 'R' ? w[w.length - 1] : at === 'bL' ? b[0] : b[1]; };

  function pick(s) { piano.flash(s.lane, 'menu'); try { playNote(s.note ?? 64, .22, 1.4); } catch {} setTimeout(() => active && s.onPick(), 140); }
  root.addEventListener('pointerdown', e => {   // capture: while a menu is up the piano is the menu, never the game
    if (!active) return;
    e.stopPropagation(); e.preventDefault();
    const k = e.target.closest('[data-lane]'); if (!k) return;
    const s = active.find(x => x.lane === +k.dataset.lane); if (s) pick(s);
  }, true);

  function place() {
    if (!active) return;
    const top = root.getBoundingClientRect().top;
    for (const s of active) {
      const key = root.querySelector(`[data-lane="${s.lane}"]`); if (!key || !s.el) continue;
      const r = key.getBoundingClientRect(), black = s.at[0] === 'b';
      s.el.style.left = (r.left + r.width / 2) + 'px'; s.el.style.top = (black ? top - 96 : top - (s.size === 'big' ? 66 : 54)) + 'px';
      if (!s.wide) s.el.style.maxWidth = Math.max(70, black ? r.width * 2.4 : r.width - 8) + 'px';
    }
  }
  return {
    show(slots) {
      this.hide();
      active = slots.map(s => ({ ...s, lane: laneOf(s.at) })).filter(s => s.lane != null);
      piano.setMenu(Object.fromEntries(active.map(s => [s.lane, s.color])));
      wrap = document.createElement('div'); wrap.id = 'klabels'; document.body.appendChild(wrap);
      for (const s of active) {
        const el = document.createElement('button'); el.className = 'kl ' + (s.size ?? '') + (s.at[0] === 'b' ? ' blk' : ''); el.textContent = s.label; el.style.setProperty('--kc', s.color);
        el.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); pick(s); }); wrap.appendChild(el); s.el = el;
      }
      place();
    },
    /** Call after the piano was re-laid out (rotation, resize). */
    refresh() { if (!active) return; const slots = active; this.show(slots.map(({ lane, el, ...s }) => s)); },
    hide() { active = null; wrap?.remove(); wrap = null; piano.setMenu(null); },
    get on() { return !!active; },
  };
}
