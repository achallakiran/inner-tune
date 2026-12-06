# Inner Tune: engine implementation plan

Status: proposal for review. Nothing in this plan is built yet. Written 2026-12-06.

## 1. Goal

One pipeline that takes any song and produces a playable stage:

    song -> notes and chords -> analysis -> stage -> physics -> skin

and lets different **games** (Lane Drive today; a clown circus game and a tank game next) and different **visual styles** plug into the same pipeline without touching the song or stage code.

### What "done" means (testable)

1. A new song is added by dropping in a score file plus, at most, a few lines of metadata. No game code changes.
2. A new look (film, dream, sepia, pixel) or weather is one file and shows up in the menus.
3. A second game mode runs from the same song data, using the same physics, effects and menus.
4. A stage can be generated from a song with no hand-tuning, and any generated choice can be overridden by hand.
5. Every existing level keeps working through every step (checked by automated tests, not by eye).

### Non-goals (for now)

Online features, accounts, user-made songs from audio files, a level editor, monetisation.

## 2. Where we are

Built and working: Lane Drive with 32 levels; chart converters (ABC, LilyPond, chord list); course rules (`engine.js`); spring-damper physics body with surfaces and contact events; two characters (car, bike); effects (voxel particles, haptics); weather plug-ins (9 kinds); looks (film, dream); comic-style menus and pause menu; headless tests for rules and physics.

Missing for the goal: a shared song format, an analyser, a stage director, a game-mode interface, a look-plug-in interface, regression tests across all levels, and a second game mode to prove the interfaces.

## 3. Target architecture

Each layer has one job and a small data contract. Layers talk only through these contracts.

| # | Layer | Input -> output | Notes |
|---|---|---|---|
| 1 | **Song** | score file -> `Song` | Importers: ABC, LilyPond, chord list. Existing `chart.js` files load through an adapter. |
| 2 | **Analysis** | `Song` -> `Analysis` | Pure, deterministic functions: key, major/minor, tempo, note density, loudness-like energy per bar, pitch range, sections. |
| 3 | **Stage director** | `Analysis` (+ overrides) -> `StageSpec` | Rules table: mood -> palette, terrain roughness, hazard density curve, weather, looks, time of day, landmarks per section. Same input always gives the same output. |
| 4 | **Game mode** | `Song` + `StageSpec` -> course + world + rules | Plug-in. Lane Drive, Circus, Tank. Owns camera, world building and how a note becomes a challenge. |
| 5 | **Physics** | contacts -> body motion + events | Shared body with per-mode tuning (vehicle, balancer, turret). |
| 6 | **Skin** | `StageSpec` -> look | Characters, palettes, props, looks (post effects), weather, particle effects. All plug-ins. |
| 7 | **Shell** | - | Menus, pause, HUD, audio, haptics, saving. Shared by every mode. |

### Contracts (draft)

    Song      { id, title, composer, license, meter, bpm, key, events[], sections[] }
    event     { t, pitch, dur, strength, bar, beat, bass[] }          // t in seconds
    Analysis  { key, mode, tempoCurve, densityCurve, energyCurve, range, sections[], tags[] }
    StageSpec { theme, palette, terrain{roughness}, hazards{densityCurve, hardShare},
                weather[], looks[], character, landmarks[], overrides{} }
    Mode      { id, label, lanes, compile(song, stageSpec) -> Course,
                createWorld(canvas, stageSpec) -> World, rules }
    Plugin    { id, label, create(ctx) -> { update(dt), accent?() } }   // weather, looks, effects

### Proposed folder layout

    src/engine/    song/ analysis/ director/ physics/ registry.js
    src/modes/     lane/ circus/ tank/          (each: compile, world, rules)
    src/skins/     characters/ looks/ weather/ fx/
    src/shell/     menu, pause, hud, audio, storage
    songs/         scores + metadata
    tools/         importers, test runners, contact-sheet renderer
    docs/

## 4. Phases

Each phase ends with something runnable, automated checks, and a push. Size: S = hours, M = a day or two, L = several days. Sizes are rough.

### Phase 0: safety net (S)
- Golden snapshot: for every level, hash the generated course (rows) and the chart; store the hashes.
- One command (`node tools/test-all.mjs`) runs rules, physics, golden hashes and a headless load of every level (no errors, expected row count).
- **Done when:** the command passes on current main and fails if any level's course changes.

### Phase 1: song model and events (M)
- Define `Song` and `event`; write adapters from today's `chart.js` and from ABC/LilyPond/chord lists.
- Keep `bass[]` (auto notes) and `bar` so nothing is lost.
- **Done when:** all 32 levels load through the new model and the golden hashes still match.

### Phase 2: game-mode interface and shell split (M)
- Move Lane Drive behind the `Mode` interface (`src/modes/lane`).
- Move menus, pause, HUD, audio, haptics into `src/shell`.
- Registry so a mode is selected by id; the level file names its mode (default: lane).
- **Done when:** behaviour is identical (golden tests plus screenshot comparison of a set of levels).

### Phase 3: skin and look plug-ins (S to M)
- Characters, looks (film, dream), weather and particle effects all use the same plug-in shape and registry.
- Looks become stackable in the URL and the pause menu, like weather.
- **Done when:** adding a look or character needs one file and one registry line, shown by adding one new example (for instance sepia).

### Phase 4: analyser (M)
- Pure functions, unit-tested on small hand-made songs, then run on all 32 songs.
- A debug page lists each song's analysis (key, mood tags, curves) so it can be inspected.
- **Done when:** results for known songs match what a musician would say (for example, Fur Elise reads as minor and quiet; the Mountain King as minor and rising energy).

### Phase 5: stage director v1 (L)
- Rules table from analysis to `StageSpec`; level files can override any field.
- Contact sheet: a script renders one screenshot per song so all 32 stages can be reviewed side by side.
- Tuning rounds with Ravi; the rules change, the code does not.
- **Done when:** a new song with no hand-set look produces a stage that a reviewer accepts without edits for most songs, and hand overrides still work.

### Phase 6: second game mode, Circus (L)
- New mode plug-in: tent stage, voxel clown, falling objects as challenges, hands/position mapped to keys.
- Physics body tuned for balance (high wobble); hits knock the clown off the ball.
- Reuses song, analysis, director, effects, weather, menus.
- **Done when:** the same song plays in both Lane Drive and Circus from the pause menu, with no changes to song or director code. If one is needed, the interface is wrong and gets fixed first.

### Phase 7: hardening (M)
- Frame-rate and draw-call budget checked on a real phone; light-effects switch.
- Best-score saving, settings saving.
- Capacitor packaging test (audio latency, haptics, safe areas).
- Better instrument sounds; per-song sound choice.

### Phase 8: Tank mode (future)
Entry condition: Phase 6 finished without interface changes. Notes become incoming missiles; pitch sets the angle, the beat sets the timing; the turret uses the physics body; explosions use the existing effects.

## 5. Decisions needed from Ravi

Listed without a preferred answer. Each changes scope. Items 1 and 2 are now decided; 3 to 6 are open.

1. ~~Circus mount~~ **Decided (Ravi, 2026-12-06): unicycle.**
2. ~~Circus timing~~ **Decided (Ravi, 2026-12-06): objects fall from above on the beat, but each key press still moves the world one step** (same rule as Lane Drive). Continuous no-press falling is out of scope.
   Also confirmed from the concept art: same behind-the-player camera and road as Lane Drive; the clown rides the road on a unicycle, turned to face the player; one bright catch ball per row, soft hazards (pies, rubber ducks) and hard hazards (bowling pins, anvils) in the other lanes. Concept frames were approved as-is.
3. **Director rules source:** hand-written rules only, or hand-written rules plus an optional offline helper that suggests rule tweaks which you approve. (Your stated preference elsewhere is deterministic, low-drift designs; either option keeps the runtime deterministic.)
4. **Score sources:** keep using the community ABC collection (licence not stated), or move to scores with clear licences (for example, Mutopia) as they are found. Affects trust in note accuracy and licensing.
5. **Performance target:** which phone is the minimum, and what frame rate counts as acceptable.
6. **Order after Phase 2:** analyser and director first, or Circus first. Both depend only on Phases 0 to 3.

## 6. Risks and checks

| Risk | Effect | Check |
|---|---|---|
| Refactor changes existing levels | Regressions go unnoticed | Phase 0 golden tests run on every step |
| Stage quality is subjective | Director output disappoints | Contact sheets and tuning rounds with Ravi; hand overrides always allowed |
| Circus needs a different camera and world, not a road | The mode interface proves too narrow | Build Circus against the interface; fix the interface, not the song/director code |
| Phone performance | Weather, looks and particles together slow older phones | Budget and light-effects switch in Phase 7; measure early on a real device |
| Note errors in community scores | Wrong tunes | Spot-check against printed scores; list known-unchecked songs |
| Copyright of arrangements | Legal exposure | Record licence and source per song in the song file; prefer clearly licensed sources |
| Audio latency on iPhone | Notes feel late | Test early in Capacitor |

## 7. Order of work and dependencies

    0 safety net -> 1 song model -> 2 mode + shell split -> 3 skin plug-ins
                                                     |-> 4 analyser -> 5 director
                                                     |-> 6 circus mode
    7 hardening runs alongside from Phase 3 on; 8 tank follows 6.

## 8. First two steps if approved

1. Phase 0: golden snapshot and `test-all` command, pushed on its own.
2. Phase 1: `Song` format and adapters, pushed with all 32 levels passing.

## Decisions update
- Director: seeded randomiser now; constraints later.
- Scores: song list ordered by fame plus a reject list (in the game now).
- Performance: optimal first; features that hurt frame rate are toggled off (see docs/BACKLOG.md E7).
- Build order: pick from docs/BACKLOG.md, mixing quick features and engine steps.
- Clown mode is now a roadless white-background stage with a bigger clown. Ballet and Santa/reindeer are stage modes too.

## Session 2 result (mode interface)
- `src/engine/registry.js`: `registerMode`, `getMode`; mode contract documented at the top of the file.
- `src/modes/lane/index.js`: Lane Drive as a mode. `src/modes/blank/`: tiny second mode proving the interface (`?game=blank`).
- `src/shell/main.js`: menus, pause, reject list, effects, weather, FPS. It never touches rows, lanes or the world.
- Checked: golden snapshot (61 songs), scripted play-through state on 8 songs in portrait and landscape, screenshot diffs of start, play-strip and pause screens.
- One intended difference: weather now shows on the start screen (before, it was only sized after the first tap).
- Still to move: lane files remain under `src/lane/` (engine, world, ui, fx) and are imported by the mode; they move when a second mode needs to share them.

## Session 3 result (stage mode and skins)
- `src/modes/rows.js`: shared mode for any world that draws the course rows; `lane` and `stage` are two worlds on it.
- `src/modes/stage/world.js` and `src/skins/space.js`; registry in `src/engine/skins.js`.
- Clown (Session 4) will be a second skin with its own world behaviour: the unicycle rolls to the lane, balls juggle in a cascade, no hazards. It needs a world that treats rows as ball throws, so expect to extend the world contract then.
- Weather: stage skins set their own default weather (space: none).
