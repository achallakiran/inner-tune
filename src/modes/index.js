import { registerMode } from '../engine/registry.js';
import { laneMode } from './lane/index.js';
import { blankMode } from './blank/index.js';
registerMode(laneMode); registerMode(blankMode);
