// Stage description: everything here is data. The scene code reads it; the core never hard-codes a stage.
export default {
  id: 'moonlight-lake',
  title: 'Moonlight Lake',
  piece: 'Moonlight Sonata, 1st movement',
  composer: 'Ludwig van Beethoven',
  mood: 'quiet, longing, accepting',
  story: 'An old fisherman rows out alone at dusk. Night falls, mist rolls in, the moon breaks through, a glowing fish rises — and he lets it go.',

  // Play-grid look for this stage
  keys: { colour: '250,215,150' },

  // Lighting story: the timeline runs 0 (dusk) → 0.45 (night) → 1 (moonlight). Colours are sRGB hex.
  palette: [
    { t: 0.0, values: {
      skyTop: '#27305c', skyHorizon: '#e8955a', swirl: '#f3b877', swirlAmt: 0.65, stars: 0.12,
      sunElev: 0.035, sunCol: '#ffa760', sunInt: 1.1, moonElev: -0.08, moonCol: '#c9d4f5', moonInt: 0.0,
      hemiSky: '#a08cb8', hemiGround: '#2b1f28', hemiInt: 1.1, sunLight: 1.4, moonLight: 0.0,
      fog: '#7d5f78', fogNear: 30, fogFar: 260,
      waterDeep: '#141b34', waterHorizon: '#d8895a',
      mist: '#d9a58f', mistAmt: 0.32, lantern: 0.7, windows: 0.55, motes: 0.15, exposure: 1.05,
    } },
    { t: 0.45, values: {
      skyTop: '#0a1230', skyHorizon: '#1e2b58', swirl: '#34497e', swirlAmt: 0.55, stars: 0.95,
      sunElev: -0.2, sunCol: '#ff8a50', sunInt: 0.0, moonElev: 0.045, moonCol: '#aebde6', moonInt: 0.45,
      hemiSky: '#3f5094', hemiGround: '#0a0d1c', hemiInt: 1.15, sunLight: 0.0, moonLight: 0.55,
      fog: '#121a38', fogNear: 25, fogFar: 200,
      waterDeep: '#050a1c', waterHorizon: '#1e2c58',
      mist: '#4d5d92', mistAmt: 0.6, lantern: 1.5, windows: 1.35, motes: 1.0, exposure: 1.3,
    } },
    { t: 1.0, values: {
      skyTop: '#0d1a42', skyHorizon: '#2c4078', swirl: '#6a88c8', swirlAmt: 0.8, stars: 0.65,
      sunElev: -0.3, sunCol: '#ff8a50', sunInt: 0.0, moonElev: 0.13, moonCol: '#e4eaff', moonInt: 1.0,
      hemiSky: '#6a80c4', hemiGround: '#0e1328', hemiInt: 1.35, sunLight: 0.0, moonLight: 1.5,
      fog: '#1c2a55', fogNear: 30, fogFar: 240,
      waterDeep: '#06102a', waterHorizon: '#3b5592',
      mist: '#8193c6', mistAmt: 0.35, lantern: 1.3, windows: 1.2, motes: 0.8, exposure: 1.35,
    } },
  ],
  sunAzimuth: 0.18,   // radians, 0 = straight ahead
  moonAzimuth: -0.2,

  // Opening of the 1st movement: [bass MIDI or null, repeats, [low, mid, high] of the three-note group].
  // A new chord moves the group to the next row of the grid.
  chart: [
    [37, 4, [56, 61, 64]], [35, 4, [56, 61, 64]],
    [33, 2, [57, 61, 64]], [30, 2, [57, 62, 66]],
    [32, 1, [56, 60, 66]], [null, 1, [56, 61, 64]], [null, 1, [56, 61, 63]], [null, 1, [54, 60, 63]],
    [37, 4, [52, 56, 61]],
  ],
};
