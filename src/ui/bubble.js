// Pixel comic speech bubble that follows a point on screen (the character's head).
export function createBubble(el) {
  const state = { text: '', visible: false, shout: false };
  function say(lines, { shout = false } = {}) {
    const text = Array.isArray(lines) ? lines.join('\n') : lines;
    if (text === state.text && state.visible && shout === state.shout) return;
    state.text = text; state.visible = true; state.shout = shout;
    el.textContent = text;
    el.classList.toggle('shout', shout);
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    el.classList.add('show');
  }
  function hide() { if (!state.visible) return; state.visible = false; state.text = ''; el.classList.remove('show'); }
  /** x, y in CSS pixels: the bubble's tail points at this spot. */
  function place(x, y) {
    const w = el.offsetWidth, h = el.offsetHeight;
    const left = Math.min(window.innerWidth - w - 8, Math.max(8, x - w * 0.3));
    const top = Math.max(8, y - h - 22);
    el.style.transform = `translate(${left}px, ${top}px)`;
    el.style.setProperty('--tail', `${Math.min(w - 20, Math.max(12, x - left - 8))}px`);
  }
  return { say, hide, place, state };
}
