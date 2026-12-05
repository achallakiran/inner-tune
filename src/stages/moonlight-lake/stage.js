// Stage description: everything here is data. The scene code reads it; the core never hard-codes a stage.
export default {
  id: 'moonlight-lake',
  title: 'Moonlight Lake',
  piece: 'Moonlight Sonata, 1st movement',
  composer: 'Ludwig van Beethoven',
  mood: 'quiet, longing, accepting',
  story: 'An old fisherman rows out alone at dusk. Night falls, mist rolls in, the moon breaks through, and the lake glows.',

  // Song length: the story cut plays the opening, then jumps to the return of the theme (bar 42 = bar 5)
  // and the coda. ?full plays all 69 bars.
  cut: [[1, 4], [42, 69]],

  // The fisherman's story, as fractions of the song (0 = first note, 1 = last).
  story: {
    rowOut: [0.0, 0.12], cast: [0.12, 0.16], lantern: [0.24, 0.27],
    bite: [0.5, 0.6], reel: [0.6, 0.64], release: [0.72, 0.75],
    lookUp: [0.78, 0.9], rowHome: [0.9, 0.99],
  },

  // What he says. Each moment has a few lines; one is picked at random, never the same twice in a row.
  lines: {
    start: [['The lake is waiting…'], ['Play, and I’ll row.'], ['One more night on the water.']],
    beats: [
      { at: 0.17, pool: [['Now… we wait.'], ['Quiet now.'], ['Easy does it.']] },
      { at: 0.5, pool: [['A bite!'], ['Oh! Something’s there…'], ['Hold on, hold on…']] },
      { at: 0.65, pool: [['Look at you.'], ['Such a little one.'], ['Silver as the moon.']] },
      { at: 0.73, pool: [['Go on, little one.'], ['Back you go.'], ['Not tonight, friend.']] },
      { at: 0.8, pool: [['There she is.'], ['The moon came after all.']] },
    ],
    // Idle escalation. (Level 1, the first second or two, just freezes the world, with no bubble.)
    look: [['Hello?'], ['The lake went still…'], ['Did you… stop?'], ['Psst.', 'The music?'], ['Everything froze…']],
    knock: [['OI!', 'Keep playing!'], ['HEY!', 'The fish can hear', 'the silence!'], ['KNOCK KNOCK!', 'Anyone in there?'], ['OI!', 'My oar is stuck', 'in mid-air!']],
    sulk: [['*sigh*', 'I’ll wait.'], ['Fine.', 'I have all night.'], ['The moon won’t rise', 'by itself, you know…'], ['…I’ll just sit here.']],
    resume: [['Ah. There it is.'], ['That’s better.'], ['Back to it.'], ['Finally!']],
    end: [['Thank you.', 'Good night.'], ['Thank you.', 'Same time tomorrow?']],
  },
  emotion: 'sad',  // drives the eyes in the close-up: sad | angry | surprised | happy

  // Lighting story, driven by progress through the song: 0 = first note (dusk) … 1 = last note (moonlight).
  // keyColour contrasts with the scene: cool pale keys on the warm dusk, warm gold keys on the blue night.
  palette: [
    { t: 0.0, values: {
      skyTop: '#27305c', skyHorizon: '#e8955a', swirl: '#f3b877', swirlAmt: 0.65, stars: 0.12,
      sunElev: 0.035, sunCol: '#ffa760', sunInt: 1.1, moonElev: -0.08, moonCol: '#c9d4f5', moonInt: 0.0,
      hemiSky: '#a08cb8', hemiGround: '#2b1f28', hemiInt: 1.1, sunLight: 1.4, moonLight: 0.0,
      fog: '#7d5f78', fogNear: 30, fogFar: 260,
      waterDeep: '#141b34', waterHorizon: '#d8895a',
      mist: '#d9a58f', mistAmt: 0.32, lantern: 0.7, windows: 0.55, motes: 0.15, exposure: 1.05,
      keyColour: '#d6e6ff',
    } },
    { t: 0.22, values: {
      skyTop: '#1a2250', skyHorizon: '#9a6a7a', swirl: '#b38aa0', swirlAmt: 0.6, stars: 0.45,
      sunElev: -0.06, sunCol: '#ff8a50', sunInt: 0.35, moonElev: -0.02, moonCol: '#b8c4ea', moonInt: 0.1,
      hemiSky: '#6c6aa0', hemiGround: '#151424', hemiInt: 1.1, sunLight: 0.3, moonLight: 0.2,
      fog: '#3b3558', fogNear: 28, fogFar: 230,
      waterDeep: '#0c1128', waterHorizon: '#7a5a78',
      mist: '#8e7f9e', mistAmt: 0.45, lantern: 1.1, windows: 1.0, motes: 0.6, exposure: 1.1,
      keyColour: '#e8e4ff',
    } },
    { t: 0.5, values: {
      skyTop: '#0a1230', skyHorizon: '#1e2b58', swirl: '#34497e', swirlAmt: 0.55, stars: 0.95,
      sunElev: -0.2, sunCol: '#ff8a50', sunInt: 0.0, moonElev: 0.045, moonCol: '#aebde6', moonInt: 0.45,
      hemiSky: '#3f5094', hemiGround: '#0a0d1c', hemiInt: 1.15, sunLight: 0.0, moonLight: 0.55,
      fog: '#121a38', fogNear: 25, fogFar: 200,
      waterDeep: '#050a1c', waterHorizon: '#1e2c58',
      mist: '#4d5d92', mistAmt: 0.6, lantern: 1.5, windows: 1.35, motes: 1.0, exposure: 1.3,
      keyColour: '#fad796',
    } },
    { t: 1.0, values: {
      skyTop: '#0d1a42', skyHorizon: '#2c4078', swirl: '#6a88c8', swirlAmt: 0.8, stars: 0.65,
      sunElev: -0.3, sunCol: '#ff8a50', sunInt: 0.0, moonElev: 0.13, moonCol: '#e4eaff', moonInt: 1.0,
      hemiSky: '#6a80c4', hemiGround: '#0e1328', hemiInt: 1.35, sunLight: 0.0, moonLight: 1.5,
      fog: '#1c2a55', fogNear: 30, fogFar: 240,
      waterDeep: '#06102a', waterHorizon: '#3b5592',
      mist: '#8193c6', mistAmt: 0.35, lantern: 1.3, windows: 1.2, motes: 0.8, exposure: 1.35,
      keyColour: '#fad796',
    } },
  ],
  sunAzimuth: -0.06,   // radians, 0 = straight ahead
  moonAzimuth: -0.26,
};
