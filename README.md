# Inner Tune

A piano journey game by Ada Studios. Each song is a small voxel world that only lives while you play:
three-finger keys on a 3×3 grid, notes gated to the song's tempo, and a story that runs from start to end
with the music. Stop playing and the world stops — and its character lets you know.

**Play the current build:** https://achallakiran.github.io/inner-tune/

## Current step: play test — Moonlight Lake

- **Play**: tap the brightest key. The three fainter keys show what comes next. A key fills up as its beat arrives and only plays on the beat (late is fine). You play the rippling triplets; the melody and bass join in on their own.
- **Length**: by default you play the *story cut*: the opening (bars 1–4), then the return of the theme and the coda (bars 42–69), about 2½ minutes. Add `?full` to play all 69 bars (about 5 minutes). The thin line at the bottom shows how far you are.
- **Story**: he rows out from the pier, casts, lights his lantern, gets a bite, holds up a little silver fish and lets it go, looks up at the moon, and rows home. The lighting goes from dusk to night to moonlight, and the keys turn from pale blue to gold.
- **Stop playing** and the world freezes. Then he turns to you, knocks on the screen, sulks, and finally falls asleep. Every line is picked at random from a few, so it changes each time. Play again and he notices.
- **End**: he thanks you, and a "Play again" card appears.
- Panel (**+**): **Story** slider overrides the lighting, **Follow song**, **Restart**, **Keys**, **Glow**.
- URL options: `?full`, `?t=0.5` lighting, `?s=0.66` story moment, `?idle=25` idle reaction at 25 s, `?nokeys`.

## Second stage (prototype): Night Drive

Open the panel (**+**) and pick **Night Drive**, or use `?stage=night-drive`. Music: the finale of the Moonlight Sonata (bars 1-40 and a closing chord, steady 132 bpm).

- The road and car are on the left; the 3×3 keys are a map of the road patch around the car. **Column = lane, row = distance** (top = far ahead).
- Tap the bright key and the car glides to that spot on the beat. Each tap also sets off that beat's arpeggio flourish, so the movement, the sound and the tap are one thing. The three fainter glows on the road are the next spots.
- Tempo drives the world: the road speed, the lamps and the field of view follow the song's tempo. Stop, and the road freezes and the car honks.
- Night turns to dawn as you play; the key colour goes from cyan to warm white.
- `tools/ly2chart.py ... --every 1/4` is the beat mode used for this chart (one tap per beat; the rest of the beat plays on its own).

## Third mode (prototype): Lane Drive

Open `lane.html` (or the **Lane Drive** chip in the panel). A piano-tiles style car game on the Night Drive song.

- A road with a car above a piano: **3 white keys in portrait, 5 in landscape** (turn the phone and the lanes rebuild; you keep your place). One finger at a time, no chords.
- Every row has **one clear lane**, shown by the **green key**; every other lane has a hazard. Press the green key to drive on.
- **Every press moves the road one step**, right or wrong. A wrong press costs points (Points mode) or seconds (Best Time mode). Soft tiles (pothole, puddle, mud, sand, gravel) jiggle the car; hard tiles (ditch, boulder, NPC car, tree, barrier) spin it and throw it back onto the clear lane.
- Clear lane = the pitch band of the note (low notes left, high notes right). Hazards are seeded, so a song always lays out the same road, with more hard tiles later in the song.
- **Levels** (`src/lane/levels.js`): 1 *Night Drive* (3rd movement, 138 rows, forest road, rougher later) and 2 *Moonlight* (1st movement, bars 1-4 and 42-69, 344 rows of slow triplets, night road, mostly soft ground). Pick on the start card or `?level=night-drive|moonlight`. 3 *Imagine* (a chord-progression arrangement, 52 bars, 416 rows of arpeggios, desert sunset road, calm). A new level = a chart + one entry. `tools/chords2chart.mjs` turns a chord list into a chart.
- Modes: **Points** and **Best Time**. URL options: `?level=...`, `?pal=forest|desert|night`, `?lanes=3|5`, `?mode=time`, `?bend=0` (straight road).
- Not done yet: voxel splash/dust/mud/debris effects, screen drops, a stage written from the score's chords, bonus effects, title-screen card.

Layers (each swappable): **music** (chart + `tools/chords2chart.mjs`, `ly2chart.py`) → **course** (`engine.js`: rows, hazards, scoring) → **physics** (`src/lane/physics/`: a spring-damper body with gravity and hops; surfaces change grip, drag and roughness; hard tiles spin it and throw it to the clear lane; emits contact events; `node tools/test-physics.mjs`) → **characters** (`src/lane/characters/`: car and bike, `?char=bike`; a character is a model + a feel) → **effects** (`world/fx.js`: voxel splash, mud, dust, gravel, debris and haptics, all driven by contact events). **Levels (61, famous first; see src/lane/levels.js):** Night Drive, Moonlight, Happy Birthday, Twinkle Twinkle, Turkish March, Eine kleine Nachtmusik, Ode to Joy, Mountain King (speeds up, `--ramp`), Hungarian Dance 5, Blue Danube, Oh! Susanna, When the Saints (film look), Greensleeves, The Entertainer (silent film), Can-Can (rain), William Tell (wind), Jingle Bells (snow), Camptown Races. **Weather** is a plugin: `?wx=rain,snow,wind,fog,lightning` on any level (`src/lane/fx/weather.js`). Charts come from public-domain ABC scores via `tools/abc2chart.mjs` (key signatures, repeats, endings, `--loops`).

The *The Entertainer* level (Joplin, 1902, public domain; `tools/abc2chart.mjs` turns an ABC score into a chart) plays in a black-and-white silent-film look (`film:true`: grey palette, grain, vignette, flicker, scratches). The *Imagine* level is parked: a chord-only chart needs a music layer that turns chords into melody and rhythm.

Code: `src/lane/engine.js` (rules, no graphics; `node tools/test-lane.mjs`), `src/lane/world/` (road, patches, props, camera), `src/lane/ui/` (piano, score), `src/shell/main.js` (menus, pause, reject list, effects), `src/modes/lane/` (Lane Drive as a mode), `src/engine/registry.js`. Add a game with `registerMode({id, label, create(ctx)})`; try `?game=blank`.

## Structure

```
index.html            entry page (import map → local three.js, no build step)
css/main.css
src/
  main.js             play loop, idle reactions, panel
  core/               shared engine pieces — never stage-specific
    renderer.js       renderer, camera, glow + vignette + grain finish
    voxel.js          VoxelBuilder: chunky boxes merged into one mesh per object
    sky.js            painted sky shader (gradient, swirls, stars, sun, moon)
    water.js          stylised water with broken reflection streaks
    atmosphere.js     drifting mist banks, light motes
    palette.js        keyframed lighting values over a 0..1 timeline
    noise.glsl.js     shared shader noise
    audio.js          Web Audio piano voice
    conductor.js      walks the song chart: tempo gating, melody/bass scheduling, progress
  ui/keys.js          feathered keys + dark play area (right side of the screen)
  ui/bubble.js        pixel comic speech bubble
  stages/
    registry.js       list of stages (add a folder + one entry)
    moonlight-lake/
      stage.js        data: title, piece, story, key colour, lighting keyframes
      scene.js        builds the diorama, reacts to the story and to the player stopping
      chart.js        generated song chart (do not edit by hand)
tools/ly2chart.py     turns a LilyPond score into a chart.js
fonts/                Press Start 2P pixel font
vendor/three/         three.js r170 (MIT) bundled locally for offline / Capacitor builds
```

## Adding a stage

1. Create `src/stages/<id>/stage.js` (data) and `scene.js` exporting `buildScene(core, stage)` that returns `{ update(time, dt, tod, react), speaker() }`, plus `chart.js` from `tools/ly2chart.py`.
2. Add one entry in `src/stages/registry.js`.
3. Open `index.html?stage=<id>`.

## Credits

- Moonlight Sonata, 1st and 3rd movements (Beethoven, public domain). The charts are generated from the Mutopia Project edition
  Mutopia-2007/02/11-276, typeset by Stewart Holmes, licensed CC BY-SA 2.5 (https://www.mutopiaproject.org).
  The source scores are in `tools/scores/moonlight1.ly` and `moonlight3.ly` (3rd movement typeset by Chris Sawer and Stewart Holmes).
- Press Start 2P font by CodeMan38, SIL Open Font License (`fonts/PressStart2P-LICENSE.txt`).
- three.js r170, MIT licence (`vendor/three/LICENSE`).

**Menus.** Comic-style start card and pause menu (Bangers font, SIL OFL). Pause with the button at the top, `Esc`, or by leaving the tab: change song, mode, car or bike, and toggle weather live. The clock stops while paused. Menu code: `src/lane/ui/menu.js`.

**Weather mods.** Each weather is one small file in `src/lane/fx/kinds/` (rain, snow, wind, fog, lightning, stars, clouds, fireflies, petals). To add one: write `{ label, fog?, create(ctx) → { update(dt), accent?() } }` and add a line to `kinds/index.js`; it then appears in the pause menu and works in `?wx=`. Levels can also set `look:'dream'` (soft glow + pastel haze) or `film:true`.

## Tests
`node tools/test-lane.mjs`, `node tools/test-physics.mjs`, `node tools/test-all.mjs` (every level, 3 and 5 lanes, golden snapshot in tests/golden.json; add `--update` after an intended change).

## Performance switches
Pause menu, Effects row: Sharp (full pixel ratio), Weather, Film/Glow, FPS meter, Auto. Auto turns the costliest effect off when FPS stays under 40 for 3 seconds (this session only). Your own choices are saved.

## Song model
`src/engine/song.js`: `toSong(chart)`, `songToChart(song)`, `validateSong`, `loadSong(level)`. Old chart files load through the adapter; the golden test proves courses are unchanged.

## Which build am I playing?
The start card and pause menu end with a "Build: ..." line (label and IST time). `node tools/stamp.mjs "label"` updates it; run it before each push.

## Stage mode and skins
`?game=stage&skin=space` (or pause menu, Stage row). A skin is `registerSkin({id, label, weather?, build(THREE, ctx)})` in `src/skins/`; see `src/skins/space.js`. Browser checks live in `tools/browser/`.
- Tank war track: `lane.html?game=stage&skin=war` (3D preview: `war.html`). 3 white keys drive, 2 black keys fire the cannon.
