# Inner Tune backlog: complexity and cost

Pick quick wins and engine work in parallel. Effort: **S** under half a day, **M** 1 to 2 days, **L** 3 to 5 days, **XL** a week or more.
Perf cost is the runtime hit on a phone: **0** none, **low** under 1 ms/frame, **med** 1 to 3 ms, **high** over 3 ms (must be toggleable).
Value: how much it changes what you see or feel when you play.

## Decisions (Ravi, latest)
- Director rules: a seeded randomiser first; constraints are added later.
- Songs: a list ordered by fame plus a reject list. Rejecting happens while playing. Famous public-domain music that fits the vibe is welcome.
- Performance: stay at the most optimal level. Any visual feature that hurts frame rate gets switched off.
- Stages: clown has no road, white background, bigger clown. Ballet is on a theatre stage, not a road. Jingle Bells has Santa and reindeer running over clouds and sky.

## Quick features (do alongside engine work)
| # | Item | Effort | Perf cost | Risk | Value | Needs |
|---|------|--------|-----------|------|-------|-------|
| Q1 | Reject list and fame order (done) | S | 0 | low | high | none |
| Q2 (done) | FPS meter plus per-effect toggles in pause menu | S | 0 | low | high | none |
| Q3 (done) | Auto-quality: drop weather and film when FPS under 40 | S | 0 (saves) | low | high | Q2 |
| Q4 | Saved best score per song | S | 0 | low | med | none |
| Q5 (batches 1 and 2 done, 61 songs; Raindrop Prelude still needs a score) | 10 more famous public-domain songs | S each | 0 | low | high | abc2chart |
| Q6 | Santa and reindeer on the road for Jingle Bells (road first, sky later) | M | low | low | med | character interface |
| Q7 | Colour and sound polish: hit sparkle, better piano sample | M | low | low | med | none |
| Q8 | Song picker search and favourite star | S | 0 | low | med | none |

## Engine work (build in this order)
| # | Item | Effort | Perf cost | Risk | Value | Needs |
|---|------|--------|-----------|------|-------|-------|
| E0 (done) | Safety net: `tools/test-all.mjs`, golden snapshot of every chart | M | 0 | low | high | none |
| E1 (done) | Song format v1 (notes, chords, bars, tempo, credit) and loader | M | 0 | low | high | E0 |
| E2 (done) | Mode interface (`init/step/render/dispose`); Lane Drive becomes one mode | L | 0 | med | very high | E1 |
| E3 | Analyser: notes to chords, sections, energy, hand split | L | 0 | med | high | E1 |
| E4 | Stage director: seeded randomiser picks rules per section; constraints later | M | 0 | low | high | E3 |
| E5 (started: skin registry + space skin) | Skin layer: palette, props, character, weather as one StageSpec | M | 0 | med | high | E2 |
| E6 (done, space skin) | Stage mode: no road, free background, one character, props on the beat | L | med | med | very high | E2, E5 |
| E7 | Perf budget service: per-frame timing, feature tiers, auto-disable | M | 0 (saves) | low | very high | Q2 |

## Stage modes (each is a skin on E6, so cheap once E6 exists)
| # | Stage | Effort | Perf cost | Notes |
|---|-------|--------|-----------|-------|
| S1 | Clown on a unicycle, white background, bigger model | M | low | no road; props fall on the beat; press still moves one step |
| S2 | Voxel ballerina on a theatre stage (spotlights, chandeliers, curtains) | L | med | refs: pixel ballerina, chandelier theatre, shattered voxels, pink anime; shatter is an instanced particle burst |
| S3 | Jingle Bells: Santa sleigh and reindeer over clouds and sky | L | med | clouds are merged low-poly; reindeer hop on the beat |
| S4 | Tank shooter (head turns in 3D, missiles on the beat) | XL | high | future; needs E6 plus aiming |

## Performance budget (rules)
- Target 60 fps on a mid phone; floor 40.
- Draw calls under 150, triangles under 80k, particles under 600 instanced.
- Every heavy effect (film grain, dream glow, weather, shatter) registers a cost and a toggle; E7 turns them off in order of cost when FPS drops.
- Check on a real phone before each release (still open).

## Suggested next picks
Quick: Q2, Q3, Q4, then Q5. Engine: E0, E1, E2. Do one of each per session.

## Session 3 result
- Stage mode (`?game=stage&skin=space`): the same course rows drawn without a road; hazards are instanced (23 draw calls, ~6k triangles in landscape).
- Space skin: starfield, nebulae, ringed planet, lane strips, dust, ship, asteroids (hard) and ice or debris (soft), hit sparks.
- Skin registry (`src/engine/skins.js`) and shared rows mode (`src/modes/rows.js`): Lane Drive and stage use one implementation.
- Space echo: Sound row in the pause menu (feedback delay plus long reverb), saved on the device.
- Pause menu has a Stage row (Road or Space) and scrolls on short screens.
- Playing every row gives the same score in stage and lane mode (checked by `tools/browser/playthrough.py`).

## Session 4 result: clown stage (rebuilt as S4b)
- `?game=stage&skin=clown` (or the Clown chip in the Stage row): white stage, big clown on a unicycle (`src/modes/clown/`).
- A ball falls from the sky for every note, with its lane and arrival time fixed by the chart. The right key rolls him under it; he catches it into a juggling loop (figure of eight between the hands).
- The loop holds 2 balls at the start and grows with how busy each bar is, up to 6 (`rampCaps`, deterministic). A full loop releases the oldest ball backwards; that is not a miss. A miss is only a wrong key: the ball hits the floor and every ball in his hands drops and bounces away.
- Max balls chip (2/4/6, default 6) caps the ramp; coloured landing rings on the floor show where the next two balls land (no number badges on the keys).
- Draw calls about 30. Tests: juggle (29 of 61 songs reach 6 balls), lane, physics, golden, all-levels pass. Real-phone FPS still unmeasured.

## Row spacing (road and space)
- Row length 7/5 -> 12/10 (portrait/landscape): about two car lengths of clear road between hazard rows, so the car changes lane in open space instead of through hazards.

## Ballet preview (before Session 6)
- (removed page `ballet.html`, the code lives on in src): standalone preview of the voxel ballerina (`src/modes/ballet/dancer.js`): articulated voxel rig, 8 moves (Port de bras, Arabesque, Pirouette, Plie and releve, Grand jete, Attitude, Developpe, Reverence), a stumbled version of each for wrong keys with an angry face, NPC dancers, theatre stage. Not wired into the game yet.

## Session 6 result: ballet stage (first playable)
- `?game=stage&skin=ballet` (or the Ballet chip in the Stage row): she faces the player on a theatre stage; the stage scrolls toward her one row per key press.
- Keys are floor positions. Right key: one of 8 moves (seeded per step), played over about 0.45-1.25 s following your press tempo and blended from her current pose. Wrong key: the 0.9 s stumble with the angry face; a hard set piece also throws her back to the clear lane.
- Fixed stage (formations since Session 6c, see below).
- Other lanes hold circling NPC dancers (soft) and pedestals or pillars (hard), each baked to one mesh; hit ones are kicked aside.
- Draw calls about 37-44, triangles 50-80k (NPC dancers are the cost). Real-phone FPS unmeasured; if it is slow, the next step is a lower-detail NPC.

## Session 6c result: ballet formations (S6 redesign)
- The stage is fixed. Each bar is danced in a formation chosen by `src/modes/ballet/formations.js` (seeded, so a song always gets the same dance): circle for slow bars, line for busy bars, cross-through at phrase ends. First and last bar are the circle; never three of one shape in a row (`node tools/test-formations.mjs`).
- Circle: lane slots sit on the front arc of a ring marked on the floor. Line: slots on a straight line. Cross: marked with a cross.
- Only two NPC dancers, moving in 3D alongside her: circle = they orbit her, line = they sway in a straight line either side, cross = they pass through her line, one in front and one behind. They always dance the step she should be dancing, also while she stumbles it. Obstacles are set pieces only (pillars, pedestals; soft ones are small plant pedestals). On a soft miss the nearest NPC steps in and bumps her, then is knocked aside.
- An NPC passing in front of her turns translucent. Dance speed follows your press tempo.
- Camera: front, tilted high so the row ahead reads above the row she is on. A white ring marks the clear slot of the row ahead. On phones dancers are scaled to 0.8.
- Draw calls about 70-76, triangles 25-34k. Real-phone FPS unmeasured; next step is a lower-detail NPC if it is slow.

## Tank stage preview (Session 8, before the game mode)
- (removed page `tank.html`, the code lives on in src): real 3D preview, not in the game yet. Ruined voxel city (one merged mesh), searchlights, red-orange sky, voxel tank with a turret that swings to 5 lanes and a barrel raised 45 degrees, 3 white keys in front and 2 black keys behind (keys 1-5 on a keyboard).
- Step-based like the rest of the game: no timed stream. The next 3 (or 5) missiles wait in rank in the sky with cyan lock-on brackets; each key press is one step: it lobs a shell at the front missile and the others move up one rank. A new one flies in at the back.
- Original (kept for the rule):  the right lane destroys it, a wrong lane is a miss and that missile rushes down onto the base.
- Effects: voxel fireball, ground shock ring or air shock bubble, debris with bounce, smoke, muzzle flash, point-light flash, camera shake. All particles are one instanced mesh.
- Chips: Auto play, Look-ahead 3/5, Wrong keys (auto player sometimes presses the wrong lane). 40 draw calls, about 96k triangles.
- Next: tank skin and world for the stage mode (rows: correct lane = next missile), hide the Ballet chip.

## War track preview (Session 8b): the tank as a vehicle
- (removed page `war.html`, the code lives on in src): tank as one of the vehicles on a war track, same one-key-one-step rule. Two kinds of step from the song: a move step (white keys = 3 lanes, one clear lane, barriers, wrecks and mines in the others) and a fire step (black keys = chords; left or right key swings the one turret to that flank and fires at the enemy tank or helicopter waiting there).
- Right black key on a fire step destroys the enemy; a wrong key (or driving past) lets the enemy fire a missile at the tank. Wrong lane on a move step crashes into the obstacle (kicked away, smoke).
- One step per press: the world and the track texture ease forward one row; nothing scrolls on its own. Next 3 (or 5) steps carry cyan brackets (enemy on a flank, or the clear lane).
- Open for the game mode: chord steps always their own steps (never a lane move and a shot on the same step); real chord events from `song.events[].bass` decide the fire steps instead of the seeded 32 percent.
- 33-35 draw calls, about 110k triangles. Real-phone FPS unmeasured.

## Session 8c result: Tank skin in the game
- `?game=stage&skin=war` (Tank chip in the Stage row; the Ballet chip is hidden, `skin=ballet` still works by URL). `src/modes/war/world.js`.
- The rows engine is read with FIVE lanes for this skin (rows.js forces 5): lanes 0, 2, 4 = white keys = drive to the left, centre or right track lane (obstacles in the others); lanes 1, 3 = black keys = fire the left or right cannon at the enemy on that flank. The song's pitch band decides which step it is, so no engine change: scoring, hazards, hard and soft all as before.
- Wrong key: on a drive step you crash into the obstacle in that lane; on a fire step the enemy launches a missile at the tank. Hard hits get a bigger blast.
- Piano: 3 white keys plus 2 playable black keys (`createPiano.layout(..., war)`); other skins and Road unchanged (checked: 3 white and 2 decorative black keys).
- 36 draw calls, about 141k triangles in game (more rows loaded than in the preview). Real-phone FPS unmeasured; if slow, the first thing to trim is the city tiles.

## Tank skin restyle (desert)
- Bright Iranian-desert palette (hazy dusk sky, sun, far mountains, sand ground, light asphalt with yellow/white markings).
- Deserted mud-brick town: shelled houses, turquoise domes, minarets, wind towers, courtyard walls, dunes; fires and smoke columns.
- Helicopters bigger and more common (60% of enemies); stronger blasts (fireball ramp, smoke column, sand dust ring, sparks, debris, flash, scorch decals).
- TODO: check real-phone FPS (~162k tris, 46-51 calls headless); trim city tiles if slow.

## Backup (_backup/)
Ballet and Clown stages (code and their tests) moved to `_backup/modes` and `_backup/tools`. They are not wired into the game; the Stage chips are Road, Space, Tank. To bring one back, move it into `src/modes`, import it in `src/modes/stage/index.js` and add its chip in `src/shell/main.js`. The shared voxel builder now lives in `src/lib/vox.js`.

## Santa skin
- `lane.html?game=stage&skin=santa&level=jinglebells&go=1` (chip "Santa" under Stage). Same five-lane read as Tank: 3 white keys fly the sleigh across three lanes (clouds, storms, balloons in the others), 2 black keys drop a gift into the chimney of the house on that flank. A miss: fly into the obstacle, or the house throws a lump of coal at the sleigh.
- Sleigh flies high over the village among voxel clouds, with a big moon on the horizon ahead, stars and snowflakes. Night village, Santa and four reindeer (Rudolph leads), confetti and gold ring when a gift lands, the house lights up when delivered.
- TODO: real-phone FPS (about 179k triangles headless); Santa waving; Christmas songs tuned so black-key (gift) steps are not too frequent.

## Bangalore skin
- `lane.html?game=stage&skin=bangalore&level=moonlight&go=1` (chip "Bangalore" under Stage). Three lanes, white keys only. Traffic (autos, cars, bikes with delivery bags, water tankers, many colours) fills the other lanes; fewer potholes and muddy puddles (hard share forced to 72-85%). Wrong lane: bump into a vehicle (thrown back to the clear lane) or splash through a puddle (small penalty).
- Brighter overcast daylight; the underpass was removed. Rain streaks, wet road sheen, towers, shopfronts, trees, umbrellas, hoardings, elevated metro with a train,.
- Next: Italy rain-walk silhouette scene in a Japanese ink-wash look (umbrella man, puddles). TODO: real-phone FPS (about 199k triangles, 87 draw calls headless; trim towers if slow).

- Santa/Bangalore feedback pass: wider cloud rows (ROW 22), clearer clouds, houses no longer throw coal, [] only on chimneys, sleigh spins and clouds dissipate on hit; Bangalore bike barrel-rolls, vehicles stay put.

## Genres, stage mapping and song policy (planned)
- Audience: ages 9-25 core, family play; rate 9+; no child-directed ads.
- Launch with 24-30 polished songs (not all 61), about 5-6 per genre, first 10-12 free; add 2-4 a month. Easy/Hard = 3 or 5 lanes on the same chart.
- Genres: Classical, Ragtime/Jazz, Christmas, Indian, Rock-style originals (original songs written in rock/blues style; no licensed pop).
- Default stage per song: Santa = Christmas; Space = Clair de Lune, Gymnopedie, Nocturne, Ave Maria, lullabies; Tank = Turkish March, 1812, Valkyries, Radetzky, William Tell; Bangalore = Night Drive + Indian set; Road forest = the bright classics.
- Black-and-white stages (one shared monochrome grade plus a single accent colour): rain noir, ink-wash (also the Italy rain-walk), silent film (ragtime), giant keyboard.
- Public-domain rule: composers who died before about 1955; US works published up to 1930; do not copy modern arrangements or recordings.
- Indian set (safe, public domain): Saare Jahan Se Achha, Vaishnava Jana To, Raghupati Raghav, Tyagaraja and Purandara Dasa kritis, Tagore songs other than the anthem.
- DO NOT use Jana Gana Mana or Vande Mataram in scored gameplay (national-honour laws, Vande Mataram added to the 1971 Act in 2026). Newsreel stage gets a non-anthem song. Get legal review before any use.

## Player flow (title screen, config-driven songs, hearts, ads, tutorial)
- `index.html` is the player entry: ADA Studios intro (once per app launch, `?nointro` skips) -> title screen with the shared piano, falling-note attract mode and New Game / Tutorial / My Tunes. The old play-test page is in `_backup/pages/`.
- `src/config/campaign.js` is the one place that fixes songs and stages (30 songs: genre + stage each). Also holds `HEARTS` (3 hearts; `lossOn: 'hard'` = collisions cost a heart, `'any'` = every wrong key), `ADS.everyPlays` (2) and `ADMIN_ENABLED` (set false to disable the admin URL before release). New Game picks a random song, preferring ones not yet unlocked.
- Players arrive at `lane.html?s=<song id>`: no pause menu, no song/stage choice, a veil fades from the title look into the stage. Win unlocks the song card (My Tunes, grouped by genre, tap to replay); loss does not.
- Admin: `lane.html?admin=1` keeps the full test shell (pause menu, song picker, every stage/char/weather). Hearts are off there unless `&hearts=1`; `&testad=1` previews the ad; `?admin=1&tutorial=1` is not needed, use `lane.html?tutorial=1`.
- Hearts: a hit loses one, the vehicle smokes more each time (`src/lib/damagefx.js`, shared by all stages via `world.damageAnchor()`), after 3 it stops and the end card shows. Tutorial refills hearts after every hit.
- Ads: `src/lib/native.js` (AdMob via Capacitor, copied from Mystic Cubes; no-op on the web). A full-screen ad shows before the end card after every 2nd play (win or loss). Keep `USE_TEST_ADS` true until release and fill the real ad unit IDs.
- Tutorial script: `src/config/tutorial.js` (finger on the green key, red crosses on the others, hearts spotlight). First New Game runs it automatically.
- TODO: a way to leave a game mid-song (no pause menu means no exit); Capacitor wrapper for the real ads; real-phone FPS.

- Key menus (`src/lib/keymenu.js`): every menu option sits above its piano key in the key's colour and the key glows the same colour; pressing the key or tapping the label picks it. Title: Tutorial (blue, left), New Game (green, middle), My Tunes (gold, right). My Tunes is a card carousel: Prev (blue) / Play (green) / Next (violet) on the white keys, Genre prev/next (orange) on the two black keys; a locked card shakes instead of playing. End card: Replay (blue) / Next song (green) / Menu (gold). A small X returns from My Tunes.

## Car-driven title and My Tunes (done)
- ADA Studios intro now runs first; the title and all sound only start after it completes (`html.introing` hides everything else).
- Title is a night-road car scene: green key drives the car to three gates (Start green / Tutorial blue / My Tunes gold), keys match gate colours.
- My Tunes: cards are banners across the road. Category on left white + left black key; middle = car left, right = car right, right black = Go; edge lane scrolls the card window.
- Open: landscape check, exit button mid-song, real-phone FPS.
