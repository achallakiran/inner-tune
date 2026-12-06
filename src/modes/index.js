import { registerMode } from '../engine/registry.js';
import { laneMode } from './lane/index.js';
import { stageMode } from './stage/index.js';
import { blankMode } from './blank/index.js';
registerMode(laneMode); registerMode(stageMode); registerMode(blankMode);
