// Skin registry: a skin is how a stage looks. { id, label, weather?:[], build(THREE, ctx) -> { background, player, hazard, lanes, update(shipZ, t, camera) } }
// A stage world (src/modes/stage/world.js) asks the registry for a skin by id; the rules and course never change.
const skins = new Map();
export const registerSkin = s => { skins.set(s.id, s); return s; };
export const getSkin = id => skins.get(id) ?? skins.values().next().value;
export const listSkins = () => [...skins.values()];
