# Inner Tune

A piano journey game by Ada Studios. Each song is a small voxel world that only lives while you play:
three-finger keys on a 3×3 grid, notes gated to the song's tempo, and a story that runs from start to end
with the music. Stop playing and the world stops — and its character lets you know.

**Play the current build:** https://achallakiran.github.io/inner-tune/

## Current step: play test — Moonlight Lake

The whole first movement of the Moonlight Sonata is playable on the grid.

- **Play**: tap the brightest key. The three fainter keys show what comes next. A key fills up as its beat arrives and only plays on the beat (late is fine). You play the rippling triplets; the melody and bass join in at the right moments.
- **Story**: the lighting follows your progress through the song, from dusk to night to moonlight. The key colour changes with it: pale and cool on the warm dusk, gold on the blue night.
- **Stop playing** and the world stops. The fisherman turns to look at you, then knocks on the screen ("OI!"), then sighs and waits. Play again to carry on.
- Panel (**+**): the **Story** slider overrides the lighting, **Follow song** hands it back, **Restart**, **Keys**, **Glow**.
- URL options: `?t=0.5` fixes the lighting, `?idle=9` previews the idle reaction at 9 seconds, `?nokeys` hides the keys.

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

- Moonlight Sonata, 1st movement (Beethoven, public domain). The chart is generated from the Mutopia Project edition
  Mutopia-2007/02/11-276, typeset by Stewart Holmes, licensed CC BY-SA 2.5 (https://www.mutopiaproject.org).
  The source score is in `tools/scores/moonlight1.ly`.
- Press Start 2P font by CodeMan38, SIL Open Font License (`fonts/PressStart2P-LICENSE.txt`).
- three.js r170, MIT licence (`vendor/three/LICENSE`).
