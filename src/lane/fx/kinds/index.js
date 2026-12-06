// The weather registry. To add a weather: drop a file in this folder that exports { label, fog?, create(ctx) } and add one line here.
//   create(ctx) returns { update(dt), accent?(strength) }.  ctx: g (2D context), W, H, t (seconds), rnd, tone, film, has(kind).
//   fog: [nearMul, farMul] pulls the 3D distance haze closer.
import rain from './rain.js'; import snow from './snow.js'; import wind from './wind.js'; import fog from './fog.js'; import lightning from './lightning.js';
import stars from './stars.js'; import clouds from './clouds.js'; import fireflies from './fireflies.js'; import petals from './petals.js';
export const KINDS = { rain, snow, wind, fog, lightning, stars, clouds, fireflies, petals };
