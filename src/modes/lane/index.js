// Lane Drive as a game mode: the road, the car and a piano strip. Every key press moves the road one step.
import { createRowsMode } from '../rows.js';
import { createLaneWorld } from '../../lane/world/world.js';

export const laneMode = createRowsMode({
  id: 'lane', label: 'Lane Drive',
  makeWorld: (canvas, { level, params, seed }) => createLaneWorld(canvas, { palette: params.get('pal') ?? level.palette, carColor: level.carColor, character: params.get('char') ?? level.character ?? 'car', bend: +(params.get('bend') ?? -1), seed }),
});
