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
  {
    id: 'lullaby', title: "Brahms' Lullaby", piece: "Wiegenlied, Op. 49 No. 4", composer: "Brahms",
    blurb: "A dreamy drift through pastel clouds and fireflies. The gentlest ride.",
    palette: 'dream', weather: ["stars", "clouds", "fireflies"], bars: null, hard: [0, 0.06], carColor: '#ffb6d9', look: 'dream',
    load: () => import('../stages/lullaby/chart.js'),
  },
  {
    id: 'furelise', title: "Fur Elise", piece: "Bagatelle No. 25", composer: "Beethoven",
    blurb: "A quiet rainy night drive.",
    palette: 'night', weather: ["rain"], bars: null, hard: [0.08, 0.3], carColor: '#d9b3ff',
    load: () => import('../stages/furelise/chart.js'),
  },
  {
    id: 'beethoven5', title: "Beethoven's 5th", piece: "Symphony No. 5, opening", composer: "Beethoven",
    blurb: "Da-da-da-DUM. A storm that does not let up.",
    palette: 'night', weather: ["rain", "lightning"], bars: null, hard: [0.3, 0.8], carColor: '#c8312c',
    load: () => import('../stages/beethoven5/chart.js'),
  },
  {
    id: 'swanlake', title: "Swan Lake", piece: "Swan Lake, theme", composer: "Tchaikovsky",
    blurb: "A snowy moonlit lake road, slow and graceful.",
    palette: 'night', weather: ["snow", "stars"], bars: null, hard: [0.05, 0.25], carColor: '#f4f4ff',
    load: () => import('../stages/swanlake/chart.js'),
  },
  {
    id: 'toreador', title: "Toreador Song", piece: "Carmen, Toreador Song", composer: "Bizet",
    blurb: "A proud, dusty ride into the arena.",
    palette: 'desert', weather: ["wind"], bars: null, hard: [0.15, 0.5], carColor: '#d8312c',
    load: () => import('../stages/toreador/chart.js'),
  },
  {
    id: 'valkyries', title: "Ride of the Valkyries", piece: "Die Walkure, Act III", composer: "Wagner",
    blurb: "Thunder, rain and a charging tempo.",
    palette: 'night', weather: ["rain", "lightning", "wind"], bars: null, hard: [0.3, 0.8], carColor: '#7a4cf0',
    load: () => import('../stages/valkyries/chart.js'),
  },
  {
    id: 'radetzky', title: "Radetzky March", piece: "Radetzky March, Op. 228", composer: "Strauss I",
    blurb: "A brisk parade drive with a breeze.",
    palette: 'forest', weather: ["wind"], bars: null, hard: [0.1, 0.4], carColor: '#ffd34d',
    load: () => import('../stages/radetzky/chart.js'),
  },
  {
    id: 'morningmood', title: "Morning Mood", piece: "Peer Gynt, Morning Mood", composer: "Grieg",
    blurb: "A misty sunrise. Easy and calm.",
    palette: 'forest', weather: ["fog", "clouds"], bars: null, hard: [0, 0.2], carColor: '#ffb020',
    load: () => import('../stages/morningmood/chart.js'),
  },
  {
    id: 'donnaemobile', title: "La donna e mobile", piece: "Rigoletto", composer: "Verdi",
    blurb: "A cheerful, swaggering drive under falling petals.",
    palette: 'forest', weather: ["petals"], bars: null, hard: [0.1, 0.4], carColor: '#e8722a',
    load: () => import('../stages/donnaemobile/chart.js'),
  },
  {
    id: 'spring', title: "Spring", piece: "The Four Seasons, Spring", composer: "Vivaldi",
    blurb: "Bright, bouncy and blossoming.",
    palette: 'forest', weather: ["petals", "clouds"], bars: null, hard: [0.05, 0.25], carColor: '#6fae5a',
    load: () => import('../stages/spring/chart.js'),
  },
  {
    id: 'weddingmarch', title: "Wedding March", piece: "A Midsummer Night's Dream", composer: "Mendelssohn",
    blurb: "A white winter wedding procession.",
    palette: 'snow', weather: ["petals"], bars: null, hard: [0.05, 0.3], carColor: '#ffffff',
    load: () => import('../stages/weddingmarch/chart.js'),
  },
  {
    id: 'canon', title: "Canon in D", piece: "Canon in D", composer: "Pachelbel",
    blurb: "A warm, golden evening drive.",
    palette: 'desert', weather: ["clouds"], bars: null, hard: [0.05, 0.3], carColor: '#e8c64a',
    load: () => import('../stages/canon/chart.js'),
  },
  {
    id: 'sugarplum', title: "Sugar Plum Fairy", piece: "The Nutcracker", composer: "Tchaikovsky",
    blurb: "Twinkling, tinkling pastel dreamland.",
    palette: 'dream', weather: ["stars", "petals"], bars: null, hard: [0.05, 0.25], carColor: '#ff9fd0', look: 'dream',
    load: () => import('../stages/sugarplum/chart.js'),
  },
  {
    id: 'habanera', title: "Habanera", piece: "Carmen", composer: "Bizet",
    blurb: "A slinky, sultry drive among the fireflies.",
    palette: 'night', weather: ["fireflies"], bars: null, hard: [0.15, 0.45], carColor: '#d8312c',
    load: () => import('../stages/habanera/chart.js'),
  },
  // 'imagine' (a chord-only arrangement) is parked: it needs a music layer that turns chords into melody and rhythm.
  {
    id: "silentnight", title: "Silent Night", piece: "Silent Night", composer: "Franz Xaver Gruber",
    blurb: "A calm snowy night drive. Slow and gentle.",
    palette: "snow", weather: ["snow", "stars"], bars: null, hard: [0.08, 0.28], carColor: "#c8d8f0",
    load: () => import('../stages/silentnight/chart.js'),
  },
  {
    id: "deckhalls", title: "Deck the Halls", piece: "Deck the Halls", composer: "Traditional Welsh air",
    blurb: "Festive and quick, with falling snow.",
    palette: "snow", weather: ["snow"], bars: null, hard: [0.12, 0.4], carColor: "#2f9e44",
    load: () => import('../stages/deckhalls/chart.js'),
  },
  {
    id: "joyworld", title: "Joy to the World", piece: "Joy to the World", composer: "Lowell Mason, after Handel",
    blurb: "Bright and bold, a cheerful snowy run.",
    palette: "snow", weather: ["snow", "clouds"], bars: null, hard: [0.1, 0.35], carColor: "#d8312c",
    load: () => import('../stages/joyworld/chart.js'),
  },
  {
    id: "auldlangsyne", title: "Auld Lang Syne", piece: "Auld Lang Syne", composer: "Traditional Scottish",
    blurb: "A warm, easy night ride to close the year.",
    palette: "night", weather: ["stars", "fireflies"], bars: null, hard: [0.08, 0.3], carColor: "#e8b23a",
    load: () => import('../stages/auldlangsyne/chart.js'),
  },
  {
    id: "yankeedoodle", title: "Yankee Doodle", piece: "Yankee Doodle", composer: "Traditional",
    blurb: "Marching tune, short and snappy.",
    palette: "forest", weather: ["clouds", "wind"], bars: null, hard: [0.12, 0.4], carColor: "#2a5fd0",
    load: () => import('../stages/yankeedoodle/chart.js'),
  },
  {
    id: "amazinggrace", title: "Amazing Grace", piece: "Amazing Grace", composer: "John Newton, tune New Britain",
    blurb: "Slow and open, a quiet country road.",
    palette: "forest", weather: ["fog"], bars: null, hard: [0.08, 0.28], carColor: "#8aa0b8",
    load: () => import('../stages/amazinggrace/chart.js'),
  },
  {
    id: "clairdelune", title: "Clair de Lune", piece: "Clair de Lune", composer: "Claude Debussy",
    blurb: "Dreamy and long, moonlit and soft.",
    palette: "dream", weather: ["stars", "fireflies"], bars: null, hard: [0.08, 0.3], carColor: "#b8a8e8",
    load: () => import('../stages/clairdelune/chart.js'),
  },
  {
    id: "minuetg", title: "Minuet in G", piece: "Minuet in G", composer: "Christian Petzold",
    blurb: "A tidy baroque dance, steady and light.",
    palette: "forest", weather: ["petals"], bars: null, hard: [0.1, 0.35], carColor: "#e8c24a",
    load: () => import('../stages/minuetg/chart.js'),
  },
  {
    id: "hallelujah", title: "Hallelujah Chorus", piece: "Hallelujah Chorus", composer: "George Frideric Handel",
    blurb: "Grand and loud, with storm and lightning.",
    palette: "night", weather: ["lightning", "rain"], bars: null, hard: [0.14, 0.45], carColor: "#f0d060",
    load: () => import('../stages/hallelujah/chart.js'),
  },
  {
    id: "merrychristmas", title: "We Wish You a Merry Christmas", piece: "We Wish You a Merry Christmas", composer: "Traditional English carol",
    blurb: "Short and jolly. Santa season.",
    palette: "snow", weather: ["snow"], bars: null, hard: [0.1, 0.35], carColor: "#d8312c",
    load: () => import('../stages/merrychristmas/chart.js'),
  },
];
// Most recognisable first (Ravi: many players cannot recognise some piano songs, so famous ones lead the list).
const FAME = ['happybirthday', 'jinglebells', 'silentnight', 'twinkle', 'furelise', 'beethoven5', 'odetojoy', 'weddingmarch', 'joyworld', 'canon', 'cancan', 'turkishmarch', 'auldlangsyne', 'amazinggrace', 'hallelujah', 'williamtell', 'swanlake', 'deckhalls', 'yankeedoodle', 'merrychristmas', 'moonlight', 'clairdelune', 'minuetg', 'mountainking', 'lullaby', 'bluedanube', 'nachtmusik', 'sugarplum', 'entertainer', 'saints', 'greensleeves', 'habanera', 'toreador', 'valkyries', 'radetzky', 'susanna', 'camptown', 'spring', 'hungariandance', 'morningmood', 'donnaemobile', 'night-drive'];
const rank = id => { const i = FAME.indexOf(id); return i < 0 ? 999 : i; };
LEVELS.sort((a, b) => rank(a.id) - rank(b.id));
export const levelById = id => LEVELS.find(l => l.id === id) ?? LEVELS[0];
