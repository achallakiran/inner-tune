// Stage mode: the course rows drawn as a roadless stage by a skin (?game=stage&skin=space).
import { createRowsMode } from '../rows.js';
import { createStageWorld } from './world.js';

export const stageMode = createRowsMode({
  id: 'stage', label: 'Stage',
  makeWorld: (canvas, { level, params, seed }) => createStageWorld(canvas, { skinId: params.get('skin') ?? level.skin ?? 'space', color: level.carColor, seed }),
});
