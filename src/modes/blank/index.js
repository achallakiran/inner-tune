// A deliberately tiny second mode that proves the interface: a coloured screen, tap to count, five taps finish. Use ?game=blank.
export const blankMode = {
  id: 'blank', label: 'Blank test',
  create({ level, els, onFinish }) {
    const cv = els.world, g = cv.getContext('2d');
    let started = false, paused = false, taps = 0, w = 0, h = 0;
    const hue = () => (taps * 47 + 200) % 360;
    const draw = () => { g.fillStyle = `hsl(${hue()} 60% 40%)`; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '28px sans-serif'; g.textAlign = 'center'; g.fillText(`${level.title}: ${taps} / 5`, w / 2, h / 2); };
    const tap = () => { if (!started || paused) return; taps++; draw(); if (taps >= 5) onFinish?.(inst.result()); };
    cv.addEventListener('pointerdown', tap);
    const inst = {
      host: null, started: false, debug: { get taps() { return taps; }, press: tap },
      viewport: () => ({ w: innerWidth, h: innerHeight }),
      layout() { w = cv.width = innerWidth; h = cv.height = innerHeight; cv.style.width = w + 'px'; cv.style.height = h + 'px'; draw(); return { w, h }; },
      start() { started = inst.started = true; taps = 0; draw(); },
      restart() { taps = 0; draw(); },
      setScoring() {}, canPause: () => started && taps < 5, pause(on) { paused = on; }, setPixelRatio() {}, onContact() {},
      update() {}, render() {}, result: () => ({ big: `${taps} taps`, small: 'blank test mode' }), dispose() { cv.removeEventListener('pointerdown', tap); },
    };
    inst.layout();
    return inst;
  },
};
