// Stage mode: the course rows drawn as a roadless stage by a skin (?game=stage&skin=space|war|santa).
import { createRowsMode } from '../rows.js';
import { createStageWorld } from './world.js';
import { createWarWorld } from '../war/world.js';
import { createSantaWorld } from '../santa/world.js';

export const stageMode = createRowsMode({
  id: 'stage', label: 'Stage',
  makeWorld: (canvas, { level, params, seed }) => {
    const skin = params.get('skin') ?? level.skin ?? 'space';
    if (skin === 'war') return createWarWorld(canvas, { seed });
    if (skin === 'santa') return createSantaWorld(canvas, { seed });
    return createStageWorld(canvas, { skinId: skin, color: level.carColor, seed });
  },
});
