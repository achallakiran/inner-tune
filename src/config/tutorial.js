// The tutorial script. Edit the captions or the order here; no game code needed.
//   press   the finger points at the green key; moves on after `count` presses (default 1). avoid:true also puts a red cross on the other keys.
//   hearts  spotlights the hearts and shows one being lost and refilled; moves on after `ms`.
//   end     final caption, then the tutorial closes.
export const TUTORIAL = {
  level: 'twinkle',
  steps: [
    { type: 'press', text: 'Press the green key' },
    { type: 'press', text: 'Press the green key again' },
    { type: 'press', text: "Don't press the other keys", avoid: true },
    { type: 'hearts', text: 'Hit a rock and you lose a heart. Lose all 3 and the ride stops', ms: 4200 },
    { type: 'press', count: 4, text: 'Keep following the green key' },
    { type: 'end', text: "You're ready to play!", ms: 1700 },
  ],
  oops: 'Oops! That costs a heart. Hearts refill in the tutorial',
};
