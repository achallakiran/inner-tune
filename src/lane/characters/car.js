// Character: the car. A chunky voxel hatchback, one lane wide. Heavy and planted: it leans little and spins hard when it hits something.
import { makeCar } from '../world/props.js';

export default {
  id: 'car', title: 'Car',
  tune: { lean: .45, spin: 1, hop: 1 },
  build(k, { color = '#e8722a', laneW = 3.2 } = {}) { return makeCar(k, color, laneW); },
};
