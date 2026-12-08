// Rows mode: any world that draws the course rows (one clear lane per note) under the piano strip. Lane Drive and the stage skins share it.
// A world is { setRows, layout, teleport, drive, onContact, update, render, setPixelRatio, host?, defaultWeather? } (see src/modes/lane/index.js for the road world).
import { buildRows, createRun } from '../lane/engine.js';
import { createPiano } from '../lane/ui/piano.js';
import { createHud } from '../lane/ui/hud.js';
import { songToChart } from '../engine/song.js';
import { playNote } from '../core/audio.js';
import { createDamageFx } from '../lib/damagefx.js';
import { HEARTS } from '../config/campaign.js';

export const createRowsMode = ({ id, label, makeWorld }) => ({
  id, label,
  create({ level, song, params, els, seed = 7, onFinish, onHearts }) {
    const chart = songToChart(song);
    const ROWOPTS = n => ({ lanes: n, seed, bars: level.bars, hard: (params.get('skin') ?? level.skin) === 'bangalore' && id === 'stage' ? [.72, .85] : level.hard });   // Bangalore: mostly traffic, fewer potholes
    let scoring = params.get('mode') === 'time' ? 'time' : 'points', started = false, paused = false, pausedAt = 0;
    let run = null, lanes = 0, dbgRows = [];
    // hearts: a damaging hit costs one; the vehicle smokes more each time and stops when they are gone. Off in the admin shell unless ?hearts=1.
    const heartsOn = params.has('admin') ? params.get('hearts') === '1' : true;
    let lives = HEARTS.max, lost = false, lastT = performance.now();

    const world = makeWorld(els.world, { level, params, seed });
    const hud = createHud(els.hud);
    const dmgfx = world.scene && world.damageAnchor ? createDamageFx(world.scene, world.damageAnchor) : null;

    const newRun = () => { dbgRows = buildRows(chart, ROWOPTS(lanes)); return createRun(dbgRows, { mode: scoring }); };
    function shape() {
      const W = innerWidth, H = innerHeight, portrait = H > W;
      const war = id === 'stage' && ['war', 'santa'].includes(params.get('skin') ?? level.skin);   // tank and Santa: 3 white keys steer, 2 black keys fire or drop gifts
      const bang = id === 'stage' && (params.get('skin') ?? level.skin) === 'bangalore';   // Bangalore: 3 lanes, white keys only
      const n = war ? 5 : bang ? 3 : +params.get('lanes') || (portrait ? 3 : 5);
      const KH = portrait ? Math.round(H * .24) : Math.min(130, Math.max(80, Math.round(H * .25)));
      const LW = portrait ? W : Math.min(W * .62, 640);
      return { W, H, KH, LW, n, war };
    }
    function rebuild(first = false) {
      const { W, H, KH, LW, n, war } = shape();
      const rows = buildRows(chart, ROWOPTS(n));
      if (!run) run = createRun(rows, { mode: scoring });
      else run.setRows(rows);
      if (n !== lanes || first) { lanes = n; world.setRows(rows, n); }
      world.layout(W, H, KH, LW);
      piano.layout(W, KH, LW, n, war);
      document.querySelector('#hud .bar').style.top = (H - KH - 3) + 'px';
      world.teleport(run.state.index, run.state.carLane ?? Math.floor(n / 2));
      piano.setClear(run.next()?.clear ?? -1);
      return { w: W, h: H - KH };
    }
    const piano = createPiano(els.piano, lane => {
      if (!started || !run || run.finished || paused || lost) return;
      const res = run.press(lane, performance.now());
      if (!res) return;
      const step = res.row.step;
      if (res.outcome === 'clear') {
        playNote(step.m, .22, 2.6);
        for (const [d, midi] of step.a) playNote(midi, midi < 52 ? .17 : .26, midi < 52 ? 4.2 : 3.0, d);
      } else playNote(step.m - 1, .09, .5);             // a dull, off-key knock: the song stumbles
      world.drive({ index: run.state.index, lane: res.pressedLane, clearLane: res.row.clear, kind: res.kind, outcome: res.outcome });
      piano.flash(res.pressedLane, res.outcome);
      piano.setClear(run.next()?.clear ?? -1);
      if (heartsOn && (res.outcome === 'hard' || (HEARTS.lossOn === 'any' && res.outcome !== 'clear'))) {
        lives = Math.max(0, lives - 1); dmgfx?.set(HEARTS.max - lives); onHearts?.(lives, HEARTS.max, true);
        if (lives === 0) { lost = true; setTimeout(() => onFinish?.(inst.result()), 1500); return; }
      }
      if (res.done) onFinish?.(inst.result());
    });

    const inst = {
      host: world.scene ? world : null, defaultWeather: world.defaultWeather,
      get started() { return started; },
      viewport() { const { W, H, KH } = shape(); return { w: W, h: H - KH }; },
      layout: rebuild,
      start() { started = true; lives = HEARTS.max; lost = false; run = newRun(); rebuild(); onHearts?.(lives, HEARTS.max, false); },
      restart() { run.reset(); lives = HEARTS.max; lost = false; dmgfx?.set(0); onHearts?.(lives, HEARTS.max, false); rebuild(); },
      get piano() { return piano; },
      get lives() { return lives; }, get heartsOn() { return heartsOn; }, get lost() { return lost; },
      /** Refill the hearts and clear the damage (the tutorial does this after every hit). */
      refill() { lives = HEARTS.max; lost = false; dmgfx?.set(0); onHearts?.(lives, HEARTS.max, false); },
      setScoring(m, restart = false) { scoring = m; if (restart) { run = newRun(); rebuild(); } },
      canPause: () => started && !!run && !run.finished,
      pause(on) {
        if (on === paused) return;
        paused = on;
        if (on) pausedAt = performance.now();
        else if (run.state.startedAt != null) run.state.startedAt += performance.now() - pausedAt;
      },
      setPixelRatio(r) { world.setPixelRatio(r); if (started) rebuild(); },
      onContact: cb => world.onContact(cb),
      update(now) { world.update(now); const dt = (now - lastT) / 1000; lastT = now; dmgfx?.update(dt); },
      render(now) { world.render(); hud.update(run, now); },
      result() {
        const s = run.state, time = run.mode === 'time';
        return { lost, points: s.points, big: lost ? 'Out of hearts' : time ? `${run.seconds(performance.now()).toFixed(1)} s` : `${s.points.toLocaleString('en-US')} pts`,
                 small: `${s.clears} clear · ${s.softs} soft hits · ${s.hards} hard hits · best combo ${s.best}` };
      },
      dispose() {},
      debug: { world, get rows() { return dbgRows; }, get run() { return run; },
        press(l) { const el = document.querySelector(`[data-lane="${l}"]`); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })); } },
    };
    rebuild(true);
    return inst;
  },
});
