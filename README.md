# Inner Tune

A piano journey game by Ada Studios. Each song is a small voxel world that only lives while you play:
three-finger keys on a 3×3 grid, notes gated to the song's tempo, and a story that runs from start to end
with the music. Stop playing and the world stops — and its character lets you know.

**Play the current build:** https://achallakiran.github.io/inner-tune/

## Current step: look test — Moonlight Lake

No full gameplay yet. This build exists to lock the art direction of the first stage:
minimal chunky voxels, light and atmosphere doing the work, a dark open centre for the keys.

- **Time** slider: dusk → night → moonlight (the lighting story of the stage). **Auto** plays it slowly.
- **Keys**: tap the brightest key to play the opening of the Moonlight Sonata (fainter keys = what comes next). **Dark centre**: the darkened play area.
- **Glow**: soft bloom on/off (performance check for older iPhones).
- URL options: `?t=0.5` fixes the time, `?nokeys` hides the key preview.

## Structure

```
index.html            entry page (import map → local three.js, no build step)
css/main.css
src/
  main.js             look-test loop and panel
  core/               shared engine pieces — never stage-specific
    renderer.js       renderer, camera, glow + vignette + grain finish
    voxel.js          VoxelBuilder: chunky boxes merged into one mesh per object
    sky.js            painted sky shader (gradient, swirls, stars, sun, moon)
    water.js          stylised water with broken reflection streaks
    atmosphere.js     drifting mist banks, light motes
    palette.js        keyframed lighting values over a 0..1 timeline
    noise.glsl.js     shared shader noise
  ui/keysPreview.js   feathered key glow + dark centre preview
  stages/
    registry.js       list of stages (add a folder + one entry)
    moonlight-lake/
      stage.js        data: title, piece, story, key colour, lighting keyframes
      scene.js        builds the diorama and reacts to the timeline
vendor/three/         three.js r170 (MIT) bundled locally for offline / Capacitor builds
```

## Adding a stage

1. Create `src/stages/<id>/stage.js` (data) and `scene.js` exporting `buildScene(core, stage)` that returns `{ update(time, dt, tod) }`.
2. Add one entry in `src/stages/registry.js`.
3. Open `index.html?stage=<id>`.
