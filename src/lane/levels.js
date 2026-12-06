// Lane Drive levels. A level = a song chart (+ an optional cut), a look, and how hard the road gets.
// Adding a level = add a chart, add an entry here. The engine and the world need no changes.
export const LEVELS = [
  {
    id: 'night-drive', title: 'Night Drive', piece: 'Moonlight Sonata, 3rd movement', composer: 'Beethoven',
    blurb: 'Fast and restless. The road gets rougher as the night breaks.',
    palette: 'forest', bars: null, hard: [0.3, 0.6], carColor: '#e8722a',
    load: () => import('../stages/night-drive/chart.js'),
  },
  {
    id: 'moonlight', title: 'Moonlight', piece: 'Moonlight Sonata, 1st movement', composer: 'Beethoven',
    blurb: 'Slow rolling triplets under a night sky. Gentle road, mostly soft ground.',
    palette: 'night', bars: [[1, 4], [42, 69]], hard: [0.1, 0.3], carColor: '#e8722a',
    load: () => import('../stages/moonlight-lake/chart.js'),
  },
  {
    id: 'entertainer', title: 'The Entertainer', piece: 'The Entertainer (1902)', composer: 'Scott Joplin',
    blurb: 'A jaunty ragtime romp down an old English lane, in flickering black and white.',
    palette: 'silent', film: true, bars: null, hard: [0.15, 0.5], carColor: '#2c2c2c',
    load: () => import('../stages/entertainer/chart.js'),
  },
  {
    id: 'cancan', title: 'Can-Can', piece: 'Galop infernal (Can-Can)', composer: 'Offenbach',
    blurb: 'A rainy Paris night road. Quick, cheeky and a little wild.',
    palette: 'night', weather: ['rain'], bars: null, hard: [0.15, 0.45], carColor: '#e8c64a',
    load: () => import('../stages/cancan/chart.js'),
  },
  {
    id: 'williamtell', title: 'William Tell', piece: 'William Tell Overture, finale', composer: 'Rossini',
    blurb: 'The gallop. A dusty desert road with the wind at your back.',
    palette: 'desert', weather: ['wind'], bars: null, hard: [0.2, 0.6], carColor: '#e8722a',
    load: () => import('../stages/williamtell/chart.js'),
  },
  {
    id: 'jinglebells', title: 'Jingle Bells', piece: 'Jingle Bells', composer: 'James Lord Pierpont',
    blurb: 'A short, bright snowy drive. Good for a quick run.',
    palette: 'snow', weather: ['snow'], bars: null, hard: [0.1, 0.35], carColor: '#d8312c',
    load: () => import('../stages/jinglebells/chart.js'),
  },
  {
    id: 'camptown', title: 'Camptown Races', piece: 'Camptown Races', composer: 'Stephen Foster',
    blurb: 'A sunny countryside romp with a breeze.',
    palette: 'forest', weather: ['wind'], bars: null, hard: [0.1, 0.4], carColor: '#2f78d8',
    load: () => import('../stages/camptown/chart.js'),
  },
  // 'imagine' (a chord-only arrangement) is parked: it needs a music layer that turns chords into melody and rhythm.
];
export const levelById = id => LEVELS.find(l => l.id === id) ?? LEVELS[0];
