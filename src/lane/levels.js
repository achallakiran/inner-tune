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
  // 'imagine' (a chord-only arrangement) is parked: it needs a music layer that turns chords into melody and rhythm.
];
export const levelById = id => LEVELS.find(l => l.id === id) ?? LEVELS[0];
