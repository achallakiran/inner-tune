// Characters: what the player drives. A character is { id, title, tune, build(kit, options) → Object3D }.
//   tune  → how the physics body feels (lean, spin, hop)
//   build → the voxel model, facing -z, standing on y = 0, centred on the lane
// Adding a character = one file with that shape + one line here. The world, physics and levels need no changes.
import car from './car.js';
import bike from './bike.js';
import clown from './clown.js';

export const CHARACTERS = { car, bike, clown };
export const getCharacter = id => CHARACTERS[id] ?? CHARACTERS.car;
