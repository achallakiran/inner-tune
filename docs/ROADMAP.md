# Inner Tune: roadmap (everything not built yet)

Written 2026-12-06. This puts every open item in one place. The engine work is detailed in [ENGINE-PLAN.md](ENGINE-PLAN.md); this file adds the rest and the order.

Sizes: S = hours, M = a day or two, L = several days (rough).

## Goal (unchanged)

Any song becomes a playable stage (song -> chords -> stage -> physics -> skin). Different games and looks plug into that pipeline. Lane Drive is the first game; the clown mode is the second; tank is later.

## Where we are

Lane Drive is live with 32 songs, 2 modes (Points, Best Time), 6 palettes, 9 weather kinds, 2 looks (film, dream), car and bike characters, physics, effects, comic-style menus and a pause menu. The clown character model exists (`?char=clown`); the clown game does not.

## Workstreams

### A. Engine (from ENGINE-PLAN.md)
| Step | What | Size | Depends on |
|---|---|---|---|
| A0 | Safety-net tests: golden snapshot of every level, one `test-all` command | S | - |
| A1 | Shared `Song` format and adapters (all 32 levels pass) | M | A0 |
| A2 | Game-mode interface; Lane Drive moved behind it; menus/HUD/audio split into a shell | M | A1 |
| A3 | Looks, characters, weather and effects share one plug-in shape | S-M | A2 |
| A4 | Song analyser (key, major/minor, tempo, density, energy) with a debug page | M | A1 |
| A5 | Stage director v1 (analysis -> palette, weather, look, hazard curve) with a contact sheet of all songs | L | A3, A4 |

### B. Clown mode (second game mode)
| Step | What | Size | Depends on |
|---|---|---|---|
| B1 | Clown stage: circus tent scenery, bunting, spotlights on the same road | M | A2 |
| B2 | Falling objects: catch ball, pies, ducks, pins, anvils; they fall on the beat, one key press = one step | M | A2 |
| B3 | Clown physics tuning: unicycle wobble, hand reach to the pressed lane, knock-off on hard hits | M | B2 |
| B4 | Clown effects: confetti, splats, spotlight; sounds for catches and hits | S-M | B2 |
| B5 | Mode switcher in the menus: same song, either game | S | B2 |

Fixed by Ravi: unicycle; same road and camera as Lane Drive; clown faces the player; objects fall on the beat but each key press still moves the world one step.

### C. Game feel and content
| Step | What | Size |
|---|---|---|
| C1 | Save best score and best time per song and mode; show on the song list | S-M |
| C2 | Better sound: piano that sounds like a piano, plus a few instruments chosen per song; correct note timing | M-L |
| C3 | Scenery sets that fit the place: English lane (hedgerows, stone walls, oaks, village), Paris night, Wild West, etc. | M per set |
| C4 | More hazard realism pass: check every hazard sits plausibly on a road (fallen log done) | S |
| C5 | More looks: sepia, sunset, pixel/CRT | S each |
| C6 | Check every chart against a printed score; mark each song verified or unverified; fix wrong notes | M, ongoing |
| C7 | More songs in batches; Indian and folk tunes if wanted | S each |
| C8 | Title screen and song list that show the cover look of each stage | M |

### D. Platform
| Step | What | Size | Notes |
|---|---|---|---|
| D1 | Measure frame rate and draw calls on a real phone; add a "light effects" switch | M | Needs a real device |
| D2 | Package with Capacitor; test audio delay, haptics, safe areas on iPhone | M | Needs a Mac and a device |
| D3 | Offline play and loading speed | S-M | |

### E. Quality (runs through everything)
- Run `test-all` before every push (after A0).
- Every new plug-in has a smoke test; every song has a recorded source and licence.
- Screenshots of a fixed set of levels before and after any visual change.

## Suggested order (by dependency only)

1. A0, then A1, then A2. Nothing visible changes; the rest depends on them.
2. After A2 the work can split: A3 -> A4 -> A5 (engine) and B1 -> B5 (clown), plus C and D items at any time.
3. C1 (saved scores), C4, C5 and D1 do not depend on the engine steps and can be done at any point.

## Open decisions (listed without a preferred answer)

1. Director rules: written by hand only, or by hand plus an optional offline helper that suggests tweaks (you approve; runtime stays deterministic).
2. Score sources: keep the community ABC collection (no stated licence) or move to clearly licensed scores as found.
3. Minimum phone and acceptable frame rate.
4. Order after A2: engine track first, clown track first, or alternate.
5. Scenery priorities (C3): which places first.
6. Sound (C2): synthesised instruments only, or recorded samples (larger download, better sound).

## Done-when for the whole roadmap

A new song is added with a score file and a few metadata lines and plays well in both games with a generated stage; a look or weather is one file; tests catch any change to existing levels; the game runs smoothly on the target phone.

## Decisions answered
Director rules = seeded randomiser; scores = song list + reject list; performance = optimal, drop what hurts; build order = backlog metrics (docs/BACKLOG.md). New stages: roadless clown, ballet theatre, Santa and reindeer in the sky.
