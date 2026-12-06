// Game-mode registry. A mode is { id, label, create(ctx) -> instance }; the shell asks for one by id.
//   ctx      { level, song, params, els:{world,piano,hud}, seed, onFinish(result) }
//   instance { host, debug, started, viewport(), layout() -> {w,h}, start(), restart(), setScoring(m, restart), pause(on), canPause(),
//              setPixelRatio(r), update(now), render(now), onContact(cb), result() -> {big, small}, dispose() }
// host is what weather plug-ins attach to ({ scene }); null means the mode has no weather.
const modes = new Map();
export const registerMode = m => { modes.set(m.id, m); return m; };
export const getMode = id => modes.get(id) ?? modes.get('lane');
export const listModes = () => [...modes.values()];
