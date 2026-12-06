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
  {
    id: 'happybirthday', title: 'Happy Birthday', piece: 'Happy Birthday to You', composer: 'Traditional',
    blurb: 'A party tune everyone knows. Easy and short.',
    palette: 'forest', weather: [], bars: null, hard: [0, 0.15], carColor: '#ff5fa2',
    load: () => import('../stages/happybirthday/chart.js'),
  },
  {
    id: 'twinkle', title: 'Twinkle Twinkle', piece: 'Twinkle, Twinkle, Little Star', composer: 'Mozart (Ah vous dirai-je, Maman)',
    blurb: 'A calm night drive. The gentlest level.',
    palette: 'night', weather: [], bars: null, hard: [0, 0.12], carColor: '#9ad0ff',
    load: () => import('../stages/twinkle/chart.js'),
  },
  {
    id: 'turkishmarch', title: 'Turkish March', piece: 'Rondo alla Turca', composer: 'Mozart',
    blurb: 'Fast, bright and bouncy through a windy desert bazaar road.',
    palette: 'desert', weather: ['wind'], bars: null, hard: [0.2, 0.55], carColor: '#b8312c',
    load: () => import('../stages/turkishmarch/chart.js'),
  },
  {
    id: 'nachtmusik', title: 'Eine kleine Nachtmusik', piece: 'Serenade No. 13', composer: 'Mozart',
    blurb: 'An elegant night drive with a little mist.',
    palette: 'night', weather: ['fog'], bars: null, hard: [0.12, 0.4], carColor: '#e8d27a',
    load: () => import('../stages/nachtmusik/chart.js'),
  },
  {
    id: 'odetojoy', title: 'Ode to Joy', piece: 'Symphony No. 9, finale', composer: 'Beethoven',
    blurb: 'A steady, triumphant drive into the sunrise.',
    palette: 'forest', weather: [], bars: null, hard: [0.1, 0.35], carColor: '#ffb020',
    load: () => import('../stages/odetojoy/chart.js'),
  },
  {
    id: 'mountainking', title: 'Mountain King', piece: 'In the Hall of the Mountain King', composer: 'Grieg',
    blurb: 'It starts creeping and ends in a sprint. Storm included.',
    palette: 'night', weather: ['fog', 'lightning'], bars: null, hard: [0.15, 0.7], carColor: '#8a5cf0',
    load: () => import('../stages/mountainking/chart.js'),
  },
  {
    id: 'hungariandance', title: 'Hungarian Dance 5', piece: 'Hungarian Dance No. 5', composer: 'Brahms',
    blurb: 'Fiery and full of sudden stops.',
    palette: 'forest', weather: ['wind'], bars: null, hard: [0.2, 0.6], carColor: '#d8312c',
    load: () => import('../stages/hungariandance/chart.js'),
  },
  {
    id: 'bluedanube', title: 'Blue Danube', piece: 'The Blue Danube', composer: 'Strauss II',
    blurb: 'A flowing waltz through river mist.',
    palette: 'forest', weather: ['fog'], bars: null, hard: [0.1, 0.35], carColor: '#3aa0e0',
    load: () => import('../stages/bluedanube/chart.js'),
  },
  {
    id: 'susanna', title: 'Oh! Susanna', piece: 'Oh! Susanna', composer: 'Stephen Foster',
    blurb: 'A dusty Wild West singalong.',
    palette: 'desert', weather: [], bars: null, hard: [0.1, 0.4], carColor: '#c47a2c',
    load: () => import('../stages/susanna/chart.js'),
  },
  {
    id: 'saints', title: 'When the Saints', piece: 'When the Saints Go Marching In', composer: 'Traditional',
    blurb: 'A New Orleans march in old black and white.',
    palette: 'silent', weather: [], bars: null, hard: [0.1, 0.4], carColor: '#2c2c2c', film: true,
    load: () => import('../stages/saints/chart.js'),
  },
  {
    id: 'greensleeves', title: 'Greensleeves', piece: 'Greensleeves', composer: 'Traditional',
    blurb: 'A slow, wistful drive through morning mist.',
    palette: 'forest', weather: ['fog'], bars: null, hard: [0.05, 0.25], carColor: '#6fae5a',
    load: () => import('../stages/greensleeves/chart.js'),
  },
  // 'imagine' (a chord-only arrangement) is parked: it needs a music layer that turns chords into melody and rhythm.
];
export const levelById = id => LEVELS.find(l => l.id === id) ?? LEVELS[0];
