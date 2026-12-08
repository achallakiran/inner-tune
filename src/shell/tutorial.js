// Tutorial runner: a pointing finger, a caption, red crosses on the keys to avoid, and the hearts. The script is src/config/tutorial.js.
import { TUTORIAL } from '../config/tutorial.js';
const $ = id => document.getElementById(id);

export function runTutorial({ inst, showHearts, onDone }) {
  const cap = $('cap'), finger = $('finger'), tut = $('tut'), steps = TUTORIAL.steps;
  document.body.classList.add('tutorial'); tut.classList.add('on');
  let i = -1, base = 0, step = null, timer = 0, oopsUntil = 0, done = false;
  const run = () => inst.debug.run, keyEl = l => document.querySelector(`#piano [data-lane="${l}"]`);
  const setCap = t => { if (cap.textContent !== t) { cap.textContent = t; cap.classList.remove('pop'); void cap.offsetWidth; cap.classList.add('pop'); } };
  const crosses = [];
  const cross = n => { while (crosses.length < n) { const d = document.createElement('div'); d.className = 'xmark'; d.textContent = '✕'; tut.appendChild(d); crosses.push(d); } };

  function next() {
    i++; step = steps[i]; base = run().state.index; clearTimeout(timer);
    if (!step) return finish();
    setCap(step.text);
    if (step.type === 'hearts') {
      $('hearts').classList.add('spot'); showHearts(3, 3, false);
      timer = setTimeout(() => showHearts(2, 3, true), 900); setTimeout(() => showHearts(3, 3, false), 2300);
      timer = setTimeout(() => { $('hearts').classList.remove('spot'); next(); }, step.ms);
    } else if (step.type === 'end') timer = setTimeout(finish, step.ms);
  }
  function finish() { if (done) return; done = true; tut.classList.remove('on'); document.body.classList.remove('tutorial'); onDone(); }

  (function frame() {
    if (done) return;
    const nx = run().next(), el = nx && keyEl(nx.clear), on = step && step.type === 'press' && el;
    finger.classList.toggle('on', !!on);
    if (on) {
      const r = el.getBoundingClientRect(); finger.style.transform = `translate(${r.left + r.width / 2}px, ${r.top + r.height * .38}px)`;
      if (run().state.index - base >= (step.count ?? 1)) next();
    }
    const others = step && step.avoid && nx ? [...document.querySelectorAll('#piano .wkey')].filter(k => +k.dataset.lane !== nx.clear) : [];
    cross(others.length); crosses.forEach((d, n) => { const k = others[n]; d.style.display = k ? 'block' : 'none'; if (k) { const r = k.getBoundingClientRect(); d.style.transform = `translate(${r.left + r.width / 2}px, ${r.top + r.height * .38}px)`; } });
    if (oopsUntil && performance.now() > oopsUntil) { oopsUntil = 0; setCap(step?.text ?? ''); }
    requestAnimationFrame(frame);
  })();

  next();
  return {
    // called when a wrong key cost a heart: say so, then refill (the tutorial never runs out)
    onHit() { setCap(TUTORIAL.oops); oopsUntil = performance.now() + 2200; setTimeout(() => { inst.refill(); }, 700); },
  };
}
