// Stage mode: the course rows drawn as a roadless stage by a skin (?game=stage&skin=space|clown).
import { createRowsMode } from '../rows.js';
import { createStageWorld } from './world.js';
import { createClownWorld } from '../clown/world.js';

export const stageMode = createRowsMode({
  id: 'stage', label: 'Stage',
  makeWorld: (canvas, { level, params, seed }) => {
    const skin = params.get('skin') ?? level.skin ?? 'space';
    return skin === 'clown' ? createClownWorld(canvas, { seed }) : createStageWorld(canvas, { skinId: skin, color: level.carColor, seed });
  },
});
