// What each kind of tile does to a body that drives onto it. Data only: the physics reads this, the effects read `fx`.
//   grip   1 = full steering grip; lower = floaty, slides and overshoots
//   drag   0..1 = how much forward speed is lost
//   bump   0..1 = how rough it is (a buzzing rattle while the body is on it)
//   jolt   size of the hop and wobble when it first touches the tile
//   impact (hard tiles) size of the collision: spin, knock-back and throw to the clear lane
//   fx     which particle effect the contact sets off
export const SURFACES = {
  road:    { grip: 1,   drag: 0,   bump: 0,   jolt: 0,   fx: null },
  pothole: { grip: .9,  drag: .1,  bump: .6,  jolt: 1.1, fx: 'dust' },
  puddle:  { grip: .5,  drag: .15, bump: .1,  jolt: .35, fx: 'splash' },
  mud:     { grip: .45, drag: .5,  bump: .3,  jolt: .45, fx: 'mud' },
  sand:    { grip: .65, drag: .35, bump: .05, jolt: .25, fx: 'dust' },
  gravel:  { grip: .75, drag: .1,  bump: .7,  jolt: .5,  fx: 'gravel' },
  ditch:   { hard: true, impact: 1.0, fx: 'dust' },
  rock:    { hard: true, impact: 1.3, fx: 'debris' },
  car:     { hard: true, impact: 1.2, fx: 'debris' },
  tree:    { hard: true, impact: 1.4, fx: 'debris' },
  barrier: { hard: true, impact: 1.0, fx: 'debris' },
};
export const surfaceOf = kind => SURFACES[kind] ?? SURFACES.road;
