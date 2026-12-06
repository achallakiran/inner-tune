// Stage mode: the course rows drawn as a roadless stage by a skin (?game=stage&skin=space|clown|ballet|war).
import { createRowsMode } from '../rows.js';
import { createStageWorld } from './world.js';
import { createClownWorld } from '../clown/world.js';
import { createBalletWorld } from '../ballet/world.js';
import { createWarWorld } from '../war/world.js';

export const stageMode = createRowsMode({
  id: 'stage', label: 'Stage',
  makeWorld: (canvas, { level, params, seed }) => {
    const skin = params.get('skin') ?? level.skin ?? 'space';
    if (skin === 'ballet') return createBalletWorld(canvas, { seed });
    if (skin === 'war') return createWarWorld(canvas, { seed });
    return skin === 'clown' ? createClownWorld(canvas, { seed, maxBalls: [2, 4, 6].includes(+params.get('balls')) ? +params.get('balls') : 6 }) : createStageWorld(canvas, { skinId: skin, color: level.carColor, seed });
  },
});
