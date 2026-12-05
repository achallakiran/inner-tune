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
