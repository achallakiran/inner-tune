// Night Drive: a lone driver, a night road, and the music as the road. Prototype stage.
export default {
  id: 'night-drive',
  title: 'Night Drive',
  piece: 'Moonlight Sonata, 3rd movement',
  composer: 'Ludwig van Beethoven',
  mood: 'urgent, restless, breaking through',
  story: 'A driver leaves a sleeping town at midnight. The road climbs, the night gets faster, and the sun is waiting at the top.',
  endText: 'The sun is up. She made it.',
  cut: null,                       // the chart is already cut (bars 1-40 + closing chord)
  emotion: 'angry',

  lines: {
    start: [['Engine on.', 'Tap the glow.'], ['The road is waiting…'], ['Ready when you are.']],
    beats: [
      { at: 0.06, pool: [['Here we go.'], ['Lights on.']] },
      { at: 0.4, pool: [['Faster!'], ['Hold the line!'], ['Keep up!']] },
      { at: 0.75, pool: [['Almost there!'], ['I see light ahead!']] },
    ],
    look: [['Hello?'], ['The road stopped…'], ['Did you leave?']],
    knock: [['HONK HONK!', 'Keep playing!'], ['BEEP BEEP!', 'The engine is running!'], ['HEY!', 'I’m not parked here!']],
    sulk: [['*sigh*', 'Fine. I’ll wait.'], ['The sun can wait.', 'I guess…']],
    resume: [['Finally!'], ['Back on the road.'], ['Okay, okay, go!']],
    end: [['Sunrise!', 'Thank you.'], ['We made it.', 'Thank you.']],
  },

  // Story lighting from song progress: midnight → deep night → first light.
  palette: [
    { t: 0.0, values: {
      skyTop: '#070b24', skyHorizon: '#1b2650', swirl: '#2b3b78', swirlAmt: 0.5, stars: 1.0,
      sunElev: -0.3, sunCol: '#ff9a55', sunInt: 0.0, moonElev: 0.2, moonCol: '#c9d4f5', moonInt: 0.8,
      hemiSky: '#4a5aa0', hemiGround: '#0a0d1c', hemiInt: 1.5, sunLight: 0.0, moonLight: 1.4,
      fog: '#10173a', fogNear: 25, fogFar: 230, mist: '#46548c', mistAmt: 0.5, lamp: 1.2, exposure: 1.4,
      keyColour: '#5ce1e6',
    } },
    { t: 0.6, values: {
      skyTop: '#0a1030', skyHorizon: '#33306a', swirl: '#5a4a96', swirlAmt: 0.7, stars: 0.8,
      sunElev: -0.2, sunCol: '#ff8a50', sunInt: 0.0, moonElev: 0.3, moonCol: '#c9d4f5', moonInt: 0.6,
      hemiSky: '#5a58a8', hemiGround: '#120d20', hemiInt: 1.5, sunLight: 0.0, moonLight: 1.1,
      fog: '#231f50', fogNear: 25, fogFar: 230, mist: '#6a5a9a', mistAmt: 0.5, lamp: 1.3, exposure: 1.4,
      keyColour: '#8fd8ff',
    } },
    { t: 0.88, values: {
      skyTop: '#2c2e6c', skyHorizon: '#e07a6a', swirl: '#f0a070', swirlAmt: 0.8, stars: 0.2,
      sunElev: 0.02, sunCol: '#ffb070', sunInt: 0.9, moonElev: 0.1, moonCol: '#c9d4f5', moonInt: 0.1,
      hemiSky: '#a0809c', hemiGround: '#2a1d28', hemiInt: 1.1, sunLight: 1.2, moonLight: 0.2,
      fog: '#9a6a78', fogNear: 30, fogFar: 260, mist: '#e0a090', mistAmt: 0.45, lamp: 0.6, exposure: 1.1,
      keyColour: '#ffe6b8',
    } },
    { t: 1.0, values: {
      skyTop: '#4a5a9c', skyHorizon: '#ffc080', swirl: '#ffd9a0', swirlAmt: 0.7, stars: 0.0,
      sunElev: 0.07, sunCol: '#ffd08a', sunInt: 1.2, moonElev: -0.1, moonCol: '#c9d4f5', moonInt: 0.0,
      hemiSky: '#c0a0b0', hemiGround: '#3a2c34', hemiInt: 1.2, sunLight: 1.6, moonLight: 0.0,
      fog: '#c08a80', fogNear: 35, fogFar: 280, mist: '#ffc8a0', mistAmt: 0.4, lamp: 0.2, exposure: 1.05,
      keyColour: '#fff3d6',
    } },
  ],
  sunAzimuth: 0.25,
  moonAzimuth: -0.3,
};
