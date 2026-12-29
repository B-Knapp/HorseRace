# HorseRace · ITRF v0.34.0-dev

Open **index.html** in a browser after cloning this repository. No build or server is required. Three.js loads from jsDelivr. An offline map runs automatically when WebGL or the CDN is unavailable.

### Bellweather Park · 1,500 m

Two 750 m laps at real-time playback give a typical race of about 90 seconds. Each straight is 225 m long and each semicircle is 150 m. The start and photo slit remain at the same point. The first special gait becomes eligible at 500 m. Energy drain and tactical phases scale with race distance.

In 2,048 seeded races the median winning time was 89.43 s and the median last finish was 91.35 s. Median field spreads at 750 m, 1,125 m and 1,437.45 m were 21.7 m, 21.4 m and 30.4 m. For the current course, run `node tools/check-odds.cjs 512 validation`. Average returns per 100 credits were 85.17 Win, 103.40 Place and 100.26 Show. Favourites won 24.48% of their starts and outsiders won 5.60%.

### Betting

Choose one runner and a stake in fictional credits, or pass. Players take turns on the same device. The race starts after the last player confirms or passes. The game saves names, credits, profiles, the completed race count and the latest 20 results in browser storage. Existing saves start collecting detailed results with their next race.

The card and parade show one fixed win quote per runner. The quote stays the same when you change bet type. The ticket shows the total return including the stake, rounded once to a whole credit. Losing tickets forfeit the stake. Runners who retire cannot place. Runners with identical official times share their position and each receives the full qualifying payout.

| Bet | Qualifies | Profit | Total for 100 credits at 8/1 |
| --- | --- | --- | --- |
| Win | First | Full odds | 900 |
| Place | First or second | Half odds | 500 |
| Show | Top three | Quarter odds | 300 |

### Offline calibration

The game computes each runner’s strength from speed, cornering, stamina and acceleration. It divides the runner’s strength by the field total to estimate win probability, applies a 0.94 payout factor, then rounds the profit odds to the nearest listed fraction from 1/2 through 12/1. The prices use no random draws. Gate and style are left for players to weigh. G1 is the inside gate. The optional stats panel includes style.

On the original 1,200 m course we fitted the relative weights using 6,400 seeded races and checked another 6,400 with separate seeds. The full simulation ran offline, including the active unusual animals, incidents and Elastic Horse. For 100 credits on every runner, the validation averages were 81.78 returned for Win, 101.24 for Place and 99.00 for Show. These are sample averages. The 12/1 ceiling limits big payouts on outsiders and makes Win the toughest bet. Favourites won 27.70% of their starts and longest shots won 4.68%, counting tied quotes individually. Active species won between 10.59% and 12.81% of starts.

Run `node test-betting.cjs` for settlement and `node test.cjs` for the game flow. Run `node tools/check-odds.cjs 1600 fit` and `node tools/check-odds.cjs 1600 validation` for the seed blocks. Each report groups finish frequencies and average returns by quoted fraction and species.

### Venue visuals

Bellweather Park uses seamless seeded grass and worn-turf textures, painted finish marks, tiered stands, trees, signs and soft contact shadows. Dust and turf flecks are sampled from the recorded gallop phases and fall impacts; one bounded point buffer is reconstructed for live racing and replay. This visual layer does not change race results or betting odds.

### Start and gate

The eight stalls match the gate draw, with opening front doors, an inside rail service gap and a towable frame that withdraws to the infield before the second lap. Racers have short launch reaction variation and a brisk initial acceleration profile. The launch is included in both the betting simulations and recorded races.

### Animation lab

Open [Horse Lab](https://b-knapp.github.io/HorseRace/lab.html) with internet access and WebGL. The classic Quaternius horse, Jurczyk / Santesteban model, and optimized Akhal-Teke are available, with classic and new gallops compared by default, normalized display height, optional synchronized stride phase, selectable animations, slow motion, stepping, skeleton and wireframe views, and single / eight-runner modes. The game jockey can be previewed against adjustable provisional saddle positions. Import self-contained GLBs (up to 150 MB) or ZIPs containing GLBs for local comparison; imported assets are not uploaded. The Santesteban evaluation model is licensed CC BY 4.0; see [asset credits](assets/horse-lab/CREDITS.md). It has no gallop clip yet. Horse Lab is a visual evaluation tool; it does not change the actual race roster or simulation.

## Horse models and motion

**0.15.0 experimental default:** Animal Animator's [Akhal-Teke Stallion](https://sketchfab.com/3d-models/akhal-teke-stallion-rigged-animated-3d-model-3d6e93ffd4154c308ee2e35cfde3bc42), CC BY 4.0. [Credit and modifications](assets/akhal/CREDITS.md). The model is reduced from 162,188 to 41,424 triangles; it has a detailed 87-joint rig, facial morphs, source chewing, trot and gallop animations, and 2K body maps. The original 4-stride locomotion clips are sampled one stride per race cycle. Trot stands in for the missing walk and procedural poses stand in for native stumble/fall animations. The original racing system and exotic roster are unchanged. Color variation and rider/tack positioning are visual only. Use `?horse=classic` to return to Quaternius (also used if the new asset fails to load).

Rebuild the optimized asset with Node 24, `@gltf-transform/{core,extensions,functions}@4.5.1`, `meshoptimizer@1.3.0`, and `sharp@0.35.6`: `node tools/optimize-akhal.mjs ORIGINAL.glb assets/akhal/akhal-race.glb`. The official original source is in the supplied download, not duplicated here.

Quaternius [Ultimate Animated Animal Pack](https://quaternius.com/packs/ultimateanimatedanimals.html), CC0. The five retained clips are idle, walk, gallop, a left hit reaction for a stumble overlay, and the original collapse clip for falls. No Blender install or asset download is needed to play. The compressed GLB ships in src/runner-data.js. To rebuild it from the original evaluation pack, run `node pack-runner.cjs path/to/Quaternius-Horse.glb` at the root.

src/runner.js creates independent skeletons and jockeys. The saddle follows Torso2 and the reins follow the Head bone. The Animation lab button previews the selected horse, with a dropdown for standing, walking, galloping, sprinting, tiredness, blocked racing, moving out, stumbling, tantrums, panic sprints, second wind, after-finish poses, plus animated rear-and-settle and fall-and-recover sequences and a retired pose.

The visual-only runner-motion layer derives horse gait, body accents, and independently timed jockey position, grip, head movement and posture from each recorded race frame. Short trailing blends ease changes between states. The same simulation time produces the same animation in replay. In v0.7.1, rear incidents brake a horse nearly to a stop; falls transition through collapse, a variable time down and recovery, with a chance of retirement. Retired downed horses remain visible as stationary obstacles, including on the next lap. A runner boxed in behind multiple stopped horses may take a short backward step to clear space and change lanes. Horses look ahead for slow or fallen racers, select a clear passing lane, steer visibly into the lane and brake when no safe lane is available. A fallen horse requires wider clearance. The odds sampler uses the same incident physics as live races. Major incident shots can interrupt lower-priority incidents, and finish coverage still takes precedence. Jockeys can now detach, chase and remount (see 0.7.4 below). The original v0.4 assets are retained for reference.

## Development

The classic scripts in src run in the order listed in index.html so local file URLs work. Field assigns gates and traits, race runs a 15 Hz simulation, market calculates odds and payouts, camera chooses shots, render draws the scene, and game controls playback and betting.

Run `node test.cjs` from the repository root for 300 seeded races, headless versus recorded result comparisons, separation checks, and a simulated bet and replay. This does not test WebGL.

Outside paths cover more ground. An arcade speed adjustment offsets 78% of the bend radius difference. Inside gates retain an edge. Contact and stumbling are approximations. The finish is timed by interpolating the nose position between simulation steps.

## Switching machines

Clone https://github.com/B-Knapp/HorseRace.git or run `git pull --ff-only` in a clean existing checkout. Commit and push edits before switching machines.

The outputs and work directories preserve the v0.1 and v0.2 prototypes. Their scripts are unnecessary for v0.3.

Run `node test-runner.cjs` to check the GLB and animation pose weights, transitions, previews and deterministic replay. The stride tests in test.cjs cover the earlier procedural horse.

## 0.7.4 — Hot-seat and independent jockeys

- New Game: enter 1–8 distinct player names. Everyone receives 10,000 fictional credits, makes one Win/Place/Show bet or passes in turn, and shares a single race. Names, completed-race count and balances are stored in the current browser until New Game. Reloading an unfinished race discards the unsettled tickets.
- Independent jockeys may cling on, fall, get back up, chase their horse, remount or be left behind. Horses can wait or continue riderless; other racers attempt to avoid people on the track. Live standings show jockey states; the broadcast anticipates falls. Riderless horses can still finish and count for bets.
- Finish replay is presentation only; settlement occurs once for each completed race.

## 0.7.5 — Cleaner racing lines

- Normal runners predict slower traffic and competing lane changes, choose open passing corridors early, and keep more of their initial running line instead of converging at the rail. Hazard swerves still take priority.
- Incidental minor stumbles are less frequent, shorter, and less severe, with a cooldown to prevent repeated stumbles. Major falls, rearing, and rider incidents retain their previous probabilities.
- Regression sample (60 seeded races): 5.83 → 1.52 visible stumble transitions per race; 3.38% → 0.03% boxed-in running frames; all eight racers won at least once; no emergency timeouts. The 300-race test now includes passing and traffic-rate regressions.

## 0.8.0 — Skeletal jockeys

- Original low-poly jockey model created with Blender 5.3, with 16 bones and weighted mesh, recolorable racing silks and helmet, fitted goggles and boots. No account-gated animation or external jockey asset. The compressed GLB is embedded in src/jockey-data.js.
- Run Blender in background with `blender -b -P build_jockey.py`, then `node pack-jockey.cjs` to rebuild the asset. The generator also saves work/jockey-rig.blend for editing.
- Runtime analytic two-link inverse kinematics preserves limb lengths and reaches for the stirrups and reins; neck, spine and head react to pace, steering and incidents. Losing balance can release a rein and stirrup. Detached jockeys use a separate grounded running cycle and recover/remount blends, with individual shadows. All visual motion uses recorded race state; the race physics and odds are unchanged.
- The Animation lab previews 19 poses/state sequences, including a jockey clinging on, fall/get-up, chasing and remount. These first-version motions are hand-authored/procedural skeletal poses, not captured real-world animations.
- Run `node test-jockey.cjs` for GLB skinning, bone references, IK limb-length and deterministic pose-target tests.

## 0.8.1 - Jockey incident choreography

- Authored skeletal poses for loss of balance, saddle release, ground impact, settling, rolling onto hands and knees, planting a foot and pushing upright. Mesh-aware ground contact keeps the detached rider above the track.
- Remounting has saddle-relative hand grips and a stirrup anchor: the jockey approaches the saddle, raises a foot, pushes up, swings the other leg across and settles back into the normal mounted pose. The horse waits for the climb to complete.
- Normal riding and grounded running cycles retain the 0.8.0 motion. Incident timing now allows 1.02 seconds to fall, 1.55 seconds to rise and 2.60 seconds to remount; this also affects the simulation and therefore odds.
- The in-game Animation lab has 1x, 0.5x and 0.25x preview speeds. Incident animation timing is shared with recorded races and replay.

## 0.8.2 - Natural racecourse scenery

- Replaced polygon tree crowns with seeded branching trees and alpha-tested individual-leaf textures, batched into instanced foliage, trunks and soft ground shadows. Added layered woodland, hazy rolling hills and a procedural cloud/sky panorama.
- Higher-resolution turf textures, subtle mowing on the actual track and infield, natural wear, revised lighting and fog, sturdier white rails, a gravel maintenance path, infield board and planting beds, and more detailed grandstand facades. The optional oval overview includes more of the venue.
- All scenery is generated locally; no new network assets, full-scene shadow maps, or changes to horses, jockeys, simulation, odds or broadcast shot selection.

## 0.8.3 - Smooth opening camera

- The start shot eases its framing from the gate to the leading group over 16-40 m, instead of snapping from center track to an individual leader and instantly widening at 24 m. The fixed tripod, later broadcast cuts and incident priorities are unchanged.

## Private 0.9.0 cow test

Open cow-test.html from the hosted game. Select your existing private ITRF-0.9.0-Cow-Test.html or the compatible self-contained converted cow.glb. The test extracts the GLB locally without executing the selected HTML, creates a temporary object URL and uses a separate hot-seat save. The public repository contains integration code only, not the third-party model or its textures. The regular game still uses eight horses. Model: RetroStyle Games, Low Poly Cow 3D Model – Holstein Dairy Rigged Animated (Fab).

## 0.9.0 - Mixed field browser build

- The main hosted game automatically loads the converted runtime cow GLB as the eighth runner, using the same race simulation and current hot-seat save as previous releases.
- Cow: Low Poly Cow 3D Model – Holstein Dairy Rigged Animated, by RetroStyle Games, acquired from Fab by the project owner: https://www.fab.com/listings/01a64d14-45b2-461c-ad7e-f35f8199406c . The GLB is integrated for use by the game; the original FBX package and source textures are not included. The cow does not fall under the Quaternius CC0 notice, and no separate asset redistribution or reuse license is asserted. The listing's exact license designation was not visible when checked.
- The optional private test page retains local file selection and its own separate saved session.

## 0.9.1 - Randomized exotic roster and camel

- Eight runners per race, with six guaranteed horses and two rotating slots. Each lineup has one or two unusual animals, chosen before odds are calculated; the assigned names, gates, colors and species remain fixed throughout the race and replay. Both unusual animals can occupy either rotating slot. No species speed bonus or penalty, race physics change or change to existing hot-seat saves.
- User-supplied dromedary-camel-rigged.glb was simplified in Blender from 300,000 to 18,000 triangles, retaining 66 joints, skin weights, PBR textures and Idle, Walk and Gallop clips. The runtime GLB has a model-specific saddle, animated skin-surface attachment, jaw reins, procedural fall/rear and ground correction. Original high-poly model is not included; source and license were not supplied for the camel.
- Intake check: reindeer, polar bear, buffalo, red deer stag, grizzly bear and donkey are static meshes of roughly 800,000 triangles each with no skin or animation. They are not yet in the game.
- Run node test-roster.cjs to check the camel runtime rig and 80 varied fields. All three animal categories won races in the seeded sample.

## 0.9.2 - Donkey

- Added Sir Brayington, a donkey selected in either rotating exotic slot. Append `?animal=donkey` to a game URL (or `&animal=donkey` if it already has a query) to guarantee a donkey in each field for testing. Ratings, odds, and other race rules are unchanged.
- The user-supplied static donkey mesh was reduced from approximately 800,000 triangles to 26,400, with 1K PBR textures, a fitted equine skeleton, and retargeted Idle, Walk and Gallop clips from the Quaternius CC0 horse. This is an initial rig and not motion capture. The saddle and reins use the animated back and mouth bones. Source and license for the original donkey model were not supplied; only the converted integrated runtime asset is present.
- Run `node test-roster.cjs` for model and roster checks and 120 seeded mixed-field simulations.

## 0.9.3 - Reindeer

- Added Dasher? (Reindeer) to the rotating exotic slots. Use `?animal=reindeer` for guaranteed reindeer appearances. Unchanged race rules and hot-seat session.
- User-supplied static reindeer mesh reduced to 26,400 triangles and 1K PBR textures. Custom fitted skeleton, mapped Quaternius CC0 horse base Idle/Walk/Gallop gait clips, rigid head-attached antlers, separate hoof, ear, neck and tail weights. Seat position fitted slightly farther back so the jockey avoids the antlers; rider reins and fall/remount use existing runner system. This is a first-pass retargeted rig rather than species-specific motion capture. The original asset source/license was not supplied; only converted in-game runtime GLB included.
- Run `node test-roster.cjs` for model checks and 160 mixed-field simulations.

## 0.9.4 - Red deer stag

- Added Antler Management (Stag) to the rotating exotic roster slots. Use `?animal=stag` to guarantee a stag appears, with unchanged races, odds and hot-seat sessions.
- The user-supplied static red-deer-stag mesh is reduced to 26,400 triangles and 1K PBR textures with a fitted equine-style 32-bone skeleton. Idle, Walk and Gallop clips adapted from Quaternius CC0 horse; rigid head-attached antlers and separate limb/tail deformation, ground correction, mouth attachment and antler-aware rearward saddle and upright jockey pose. Initial rig uses retargeted gaits rather than captured stag motion. The original asset source/license was not supplied; only the converted game asset is included.
- Run `node test-roster.cjs` for mesh and 200 mixed-field simulation checks.

## 0.9.5 - Rhino

- Point of Order (Rhino) joins the rotating exotics; `?animal=rhino` guarantees inclusion. Race ratings, odds, and hot-seat behavior unchanged.
- The user-supplied static rhino had 689,376 triangles, reduced in Blender to 27,574 with 1K PBR textures. Custom 32-joint skeleton, head/mouth attachment, independently skinned legs and retargeted Quaternius CC0 Idle, Walk and Gallop with reduced bounce and flex to suit a heavier build. Wider saddle, badge, rider leg stance and remount clearance adjusted to the rhino; visual-only fit, not a new collision model. Source/license for the original mesh was not supplied; only the converted runtime asset is included.
- Run `node test-roster.cjs` for validation and 240 mixed-field simulations.

## 0.9.6 - Buffalo

- The Bureaucrat (Buffalo) joins the rotating exotic slots; `?animal=buffalo` guarantees a buffalo for testing. Race ratings, odds, and hot-seat behavior remain unchanged, so the buffalo has the same genuine chance to win as every other runner.
- The user-supplied static buffalo mesh was reduced from roughly 800,000 triangles to about 5,400 with embedded 64px PBR textures to keep the browser download light. It now has a fitted 39-joint horse-compatible skeleton, wide-body saddle and rider stance, head/mouth attachment, independently skinned limbs, and heavy-body Idle, Walk and Gallop clips adapted from the Quaternius CC0 horse. This is a first-pass retargeted rig rather than buffalo motion capture; source/license for the original mesh was not supplied, so only the converted runtime GLB is included.
- Run `node test-roster.cjs` for model and 280 seeded mixed-field simulations.

## 0.9.7 - Buffalo gait correction

- Rebuilt the buffalo with measured anatomical joint positions and a 32-joint skin. The previous export contained static gait channels and incorrectly scaled bone positions; the replacement samples the working rhino clips and transforms their rotations into the buffalo's rest-space bone axes. Retains the wider rider fit and runtime ground correction.
- Restored the approximately 28,000-triangle model and 1K textures. The regression test now checks actual quaternion changes in all four lower legs during both walk and gallop, as well as non-tiny joint translations. Race rules and odds are unchanged.

## 0.9.8 - Buffalo temporarily benched

- The buffalo is disabled in the active roster by setting `buffaloEnabled=false` in `index.html`. It is not loaded or selected, even via the old `?animal=buffalo` preview URL. Its GLB, animation and rider integration remain intact; set the flag to `true` to bring it back. All six other exotics continue to rotate as before.

## 0.10.0 - Television broadcast pass

- Restyled the race viewport as a fictional period TV broadcast with a compact network/race identifier, race clock, live distance/lap information, four-runner running order, incident captions and official podium with recorded time margins. The race clock is simulation time, not accelerated wall-clock playback.
- A six-second stationary starting-gate presentation introduces all eight runners in gate order; the clock and gate stay stopped until the actual launch. Existing minimum editorial shot length and predictive incident cuts are unchanged.
- Finish-line replay now runs before and through the finish at quarter speed, with timing disclosed only as each runner crosses. Margins of 0.25 seconds or less trigger an automatic replay; it can be skipped. Manual finish replay and, when applicable, a major-incident replay are available after the race. Payouts are settled exactly once, only after the entire field finishes or retires. The official result cuts to a trackside winner shot.
- No race simulation, odds, roster, assets, or hot-seat save format changes. The buffalo remains disabled. Oval overview and animation lab remain available outside the broadcast overlay. A true slit-scan photo finish and physical parade/winner's enclosure are future additions.
- Run `node test-broadcast.cjs` for the gate intro, split timing, event/replay disclosure and close-finish checks. `node test.cjs` covers race simulation and hot-seat state transitions; `node test-visuals.cjs` checks scenery and deterministic dust rendering.

## 0.10.1 - Race-day broadcast expansion

- A 20-second infield parade follows the eight gate-ordered entrants at walking speed with a single stationary camera smoothly panning from runner to runner. Skip Parade jumps to the existing six-second starting-gate presentation. Neither staging sequence alters the recorded starting positions, clock, race physics, odds or roster.
- After the official result (and any automatic close-finish replay), the camera cuts to a dedicated winner's enclosure with a trophy, flowers, a mounted one-arm celebration and moving spectators. A riderless winner is shown without a fictional remounted jockey. The presentation does not change the result.
- Photo Finish develops a genuine virtual slit-camera strip by rendering the finish plane at fixed recorded times into a narrow WebGL render target and assembling its vertical exposures. Close contenders within 1.25 seconds are included; otherwise the window is around the winner. Colored timing markers come from official simulation crossing times, which can differ slightly from the detailed animated model's nose. Development is incremental after the race, with no effect on live playback. 3D is required for the image.
- Full-screen broadcast shows the stage and broadcast-only controls without the betting panel; Escape/Exit Full Screen returns to the game. Manual and automatic replays still settle payouts only once. A CSS theater fallback works where native fullscreen is unavailable.
- Original generated trackside crowd ambience (edited to a seamless 13.2-second MP3 loop) mixes dynamically with synthesized, spatialized hoof impacts derived from actual recorded hoof-strike events, walking sounds, starting-gate mechanism and bell, and crowd-volume reactions. Sound starts only after a user gesture. On/off and volume are remembered locally. No music or real-money betting. The buffalo remains temporarily disabled.
- Run `node test-broadcast.cjs` to validate parade order, the continuous camera pan, photo time windows/exposure orientation, winner celebration/riderless handling and earlier broadcast tests. `node test.cjs` validates race and hot-seat transitions; other existing model/visual tests remain available.

## 0.10.2 - Faster photo development

- Renders the recorded slit exposures into scissored columns of a single GPU atlas in an isolated finish-camera scene and reads the image back only once, at the end; the button reports development progress.

## 0.10.3 - Parade during betting

- The paddock parade begins when odds are ready, runs continuously in gate order while any player has a ticket to place or pass, and does not restart between hot-seat players. There is no betting time limit. The oval overview and animation lab remain available during betting.
- Locking the final ticket (or passing) cuts immediately to the existing six-second gate introduction, followed by the race at the same clock and pace as before. No post-betting parade delay, simulation changes, or roster changes.

## 0.11.0 — The ridiculous incidents update

- src/chaos.js is the independent incident catalog and deterministic simulator. Global hazards are encountered by the entire field; Singular incidents affect one randomly selected eligible runner; Cosmetic events do not use the racing RNG or change the physics. Normal races still occur. The initial tier mix is 20% ordinary, 40% odd (one or two), 25% wild (two or three), 12% major global disruption, 3% absurd (both globals and three singular/cosmetic events).
- **Marbles:** a shared spill, variable loss of traction, sideways slipping and wobbling. **Painted tunnel:** a huge original brick wall with a painted shortcut, variable resistance, temporary bouncing/braking and impossible passage. **Rockets:** full thrust, sputter, or erratic thrust. **Giant boot:** several strengths of acceleration and airborne arc. **Falling piano:** bonk, glancing blow, or narrow escape. **Top hat:** oversized headwear attached to the jockey, no competitive effect.
- Original Three.js props and procedural sound effects are driven by recorded simulation times, including incident replays. Global hazards use fixed trackside cameras; other incidents focus on their target. New incident priority can interrupt routine coverage but not the finish. The outcome is not displayed until impact. The same trial simulation prices bets and runs the actual race.
- For testing, append ?incident=marbles, ?incident=wall, ?incident=rockets, ?incident=boot, ?incident=piano or ?incident=hat to the normal Pages URL. Preview mode guarantees the selected new gag early in the race and labels the race as an incident preview; the outcome and target are still randomized. Remove the parameter for normal randomized races.
- Run node test-chaos.cjs for all six event types, recorded/fast equivalence, cosmetic isolation, camera anticipation, replay, and randomized outcomes. node test.cjs exercises racing and hot-seat integration; existing roster stays unchanged; buffalo remains benched. Additional brainstormed gags are future catalog entries, not implemented in this build.

## 0.12.0 — The absurd obstacle course

- Seven new original incidents: UFO abduction with variable return, cow-only milking interruption, crossing sheep flock, jockey's carrot lure, chasing hounds, shared sinkhole, and a vertical loop-the-loop lane. The existing six remain. The original five race-variety tiers and overall event frequency are unchanged.
- The UFO and loop move the mounted racer off the ground; the loop holds race progress until the vertical traversal completes. The milk attendant stops only an actual cow. The sheep and sinkhole affect the whole field, with per-runner reactions; global hazards never permanently block the track. All effects are deterministic and included in pricing, recorded frames and replays. The sinkhole uses a 3D rim and dark excavation decal rather than subtracting geometry from the venue terrain.
- Original procedural articulated actors, UFO, tractor beam, carrot, milk pail, obstacle and loop props, plus timed Foley. Fixed-mount broadcast shots stay on longer gags, and extended incident replays include their setup and outcome.
- Preview each new event with `?incident=ufo`, `?incident=milk`, `?incident=sheep`, `?incident=carrot`, `?incident=hounds`, `?incident=sinkhole`, or `?incident=loop`. The milk preview automatically selects a cow; no change to the regular rotating roster or buffalo's disabled flag.
- `node test-chaos.cjs` exercises all thirteen incident previews, outcome variation, deterministic fast/recorded agreement, cow targeting, UFO altitude, loop motion, cosmetic isolation, global reach, broadcast and replay.

## 0.12.1 — Proper kick and sinkhole retirements

- The giant boot now drops into a cocked backswing, pivots from its upper shaft, contacts the selected racer's rump with its toe at the recorded impact, follows through and retracts. The existing randomized kick outcomes and synchronized impulse remain.
- Sinkhole contacts now resolve independently according to lane position and seeded reactions. A victim plunges nose-first below the surface, is officially retired (DNF · Sinkhole), and is removed from subsequent traffic. Other runners can escape via the edge; at least three racers remain eligible to finish to keep Win/Place/Show settlement valid. Fast odds simulation and recorded playback use the same retirement logic. The stylized hole still uses a dark excavation surface and fractured rim rather than physically cutting the terrain mesh.
- The sinkhole incident replay shows the first actual fall when one occurs, and visible debris and audio are keyed to the recorded descent. Tests cover both exits and DNFs, disappearance, settlement eligibility, and the boot's contact geometry.

## 0.12.2 — Definitely A Horse
- Added an original procedural pantomime horse: two sets of human trousers and trainers, separate bipedal step cycles, a rippling fabric shell with stitched middle seam, oversized plush mask and swinging tail. No third-party costume asset or additional download.
- The regular numbered saddle, jockey/reins, race incidents, parade, replay, photo finish and winner's enclosure work through the existing runner interface. The costume rotates among the normal exotic slots with the same ratings and odds calculation; buffalo remains disabled.
- Use `?animal=costume` to guarantee a costume entrant. The two performers stay inside their costume for ordinary falls and recoveries; separation and costume-specific incidents are future possibilities.
- `node test-costume.cjs` verifies deterministic step phases and human knee geometry; `node test-roster.cjs` also checks costume rotation and wins in mixed fields.

## 0.12.3 — Costumes before the race
- Added the fourth category, **Costumes**, alongside Global, Singular and Cosmetic. Enormous top hat is now a wardrobe item, never a timed event, mid-race camera cue or sound effect.
- Wardrobe is assigned once before pricing and parade (20% of regular fields receive one randomly selected costumed jockey). It does not consume the field/physics random stream or change ratings, odds, race results, incident eligibility or camera decisions. The selected costume is also stored in the race recording and remains attached to the actual rider, including falls, remounts, finish replay, slit-scan photo and the mounted winner's enclosure.
- Use `?costume=hat` for a guaranteed top hat, `?costume=none` to disable random wardrobe, or the old `?incident=hat` link (now a wardrobe preview). `?animal=costume` still selects the two-person pantomime horse. Costume previews can be combined with incident or animal previews.
- `node test-wardrobe.cjs` checks the fourth category, assignment without RNG draws, persistent recorded selections, physical isolation, head attachment and the photo layer. The twelve timed incidents retain their existing outcomes.

## 0.15.1 – Individual paddock coverage

- Each of the eight runners receives a nine-second introduction in gate order (72 seconds per full loop). A stationary, ground-level camera tracks one runner from a forward three-quarter angle towards a side view, then cuts to the next; the lens adapts to larger species and costumes. The presentation uses separate walking strides, wider spacing and a longer infield paddock lane.
- Compact runner-number, name, style, gate and Win/Place/Show prices remain synchronized with the camera. The first 3D parade begins at runner one even if models finish loading after odds. The parade loops during betting (including hot-seat handoff); the final bet or pass still cuts straight to the gate. No race physics, odds calculation or race camera protocol changes.
- Akhal-Teke has no source walking clip, so its existing slowed trot is still the parade gait. Run `node test-broadcast.cjs`, `node test-wardrobe.cjs`, and `node test.cjs` for regression coverage.

## 0.15.2 – Akhal-Teke racing saddle fit

- Moved the mounted saddle, cloth, girth and jockey about 0.50 m forward to the anterior spine joint, immediately behind the shoulder. The saddle follows the measured slope of the back; the jockey retains the existing riding posture. Existing IK, rein/stirrup contacts and remount targets follow the updated mount, with no change to other species or race mechanics.

## 0.15.3 – Akhal-Teke saddlecloth fit

- Refit the numbered cloth to the animated horse using a measured radial body envelope across 60 mounted poses, with a small clearance margin. The numbered overlay follows the fitted geometry and retains its original UVs. The saddle, rider and other species remain unchanged.

## 0.15.4 – Parade-first broadcast

- Show the parade from the first pre-race frame, including player setup, odds calculation and hot-seat betting. Pricing no longer restarts the parade, and switching to the oval overview does not relocate the field to the gate. The gate is revealed only after the final bet or pass, followed by the existing race start sequence.

## 0.16.0 – Zorro & Zorro / Mounted Police

- Two original pre-race costume sets: black Spanish-style hats, open eye masks, dark rider clothing and red-edged capes for horse and jockey; or navy police uniform, peaked cap, badge and saddle-mounted red/blue lightbar. Lights alternate gently using recorded presentation time, with no screen-wide flashing.
- Both paired costumes select ordinary horses only, preserving the existing 20% chance of one wardrobe entrant and leaving the top hat available to every racer. No impact on race simulation, prices, settlement or incident selection. Preview links put the outfit on the earliest eligible horse in gate order. Force the matching outfit with `?costume=zorro` or `?costume=police` (use `?costume=none` to opt out). Accessories persist during parade, gate, races, falls, replays, photo finish and winner enclosure.

## 0.17.0 – Persistent randomized racer profiles

- Generate a new session's eight horse and rotating animal profiles once: racing style, speed, acceleration, stamina, cornering, composure, agility, aggression, consistency and stride. All species use identical attribute ranges; identities retain their profiles when they return in another slot. Named horses draw from a shuffled deck of eight styles; exotic racers have their own randomized deck.
- Racing tactics now use the style rather than a runner number. All eight attributes feed the existing simulation through bounded speed, launch, energy, cornering, incident risk, lateral agility, overtaking preference and race-day variation modifiers. Gate draws, form, incidents, wardrobe and odds remain race-specific. The fast pricing path and recorded playback use the same profile-driven simulation.
- The currently selected runner's attributes are visible in betting. Existing local player saves automatically receive a set of profiles without losing player names, credits or race numbers; starting a new game rerolls them.
- Run `node test-profiles.cjs` for persistence, migration, identity/slot invariance and pricing/playback parity checks.

## 0.17.1 – Collapsible racer attributes

- The betting attributes panel starts collapsed. Show/hide it with one button; selecting another entrant keeps the current visibility state. It resets closed for each new race and never replaces live race standings.

### Broadcast camera evaluation (0.18.0-dev)
Use the camera selector below the broadcast during a race: **Stationary tracking** keeps the tripod/pan-and-zoom style, **Moving tracking** (default) puts the main camera on a low travelling rail rig, and **Moving + overview** adds a field strip covering the upper 20% of the screen. Fixed gate, incident, infield, rail, grandstand and finish cameras are shared across modes. After the result, **Compare camera replay** plays the same recorded race at live speed without settling tickets again. Switch modes mid-replay or restart the replay to compare the same section. The existing slow-motion incident and finish replays are unaffected.

The camera car is 14.5 m outside the nominal racing line and 2.7 m high. Its trajectory is generated from recorded runner progress with speed/acceleration limiting and a cubic spline across the oval joins; the field overview also has a smoothed centre. The 20% strip uses a scissored second pass of the already-posed scene and omits dust; only the main camera drives audio. Ordinary editorial holds are at least nine seconds at real-time playback, subject to incident/finish interruptions.

**0.18.1-dev:** Temper tantrums and stumbles no longer trigger dedicated camera cuts. Their animations, effects on the race and normal broadcast coverage remain unchanged.

## 0.19.0-dev — British race commentary

Frog Guy's 60 numbered calls, four parade introductions and carrot incident call (two takes each, 130 supplied recordings) are level-matched and packed into seven indexed mono MP3 banks by `tools/build-commentary.py`. Original recordings remain unchanged. `src/commentary-assets.js` is the generated timing index.

The commentary director consumes observed race progress and incident timestamps independently of the camera and simulation PRNG. Calls expire when stale; only one can speak at a time; each line is used at most once per race; ordinary calls leave room for course milestones, lead changes and major incidents. The carrot call is specific to the carrot event. Voice playback runs at normal speech speed; sound effects and crowd audio duck gently while it speaks. The existing Sound button and Volume slider control both voice and effects.

An introduction is selected during betting, following the browser's first audio-unlocking gesture. The current starting gate is already loaded: phrases 1–3 are catalogued but not called until the visual presentation supports them. Manual replays and camera comparisons do not reannounce old live events. Close automatic finish replays may retain finish commentary.

Run `node test-commentary.cjs` (requires ffprobe) to check every audio segment, event timing, speech exclusivity and replay handling.

**0.19.1-dev:** Removed the original carrot-specific voice takes from the published audio bank pending replacement. The carrot event temporarily uses the generic unusual-incident calls.

### 0.19.2-dev — Outcome-aware incident dialogue

All 48 user-supplied unusual-event phrases (96 recordings, two takes per line) are included in six additional level-matched banks. The original temporary carrot call remains absent; the four replacement carrot phrases are now conditional on the observed setup, acceleration, distraction or acquisition. In total the commentary has 112 phrases and 224 recordings. Event-specific cues supersede generic surprise lines and use the same observed simulation clock, expiry, priority and no-overlap rules. Brief setups and ongoing action calls expire when their associated action ends. Outcome calls are gated on recorded states, actual environmental contacts and retirements rather than the simulator's preselected outcome alone. The commentary may skip a line if another is already playing; no race is slowed down to finish narration.

Run `node test-event-commentary.cjs` to exercise all twelve forced incident previews and their varied recorded outcomes, and `node test-commentary.cjs` for audio-bank coverage and playback scheduling.


### 0.20.0-dev — Starting stall loading

- After the final bet/pass, a 19-second presentation staggers the eight runners into their assigned stalls with distance-driven walking and independently closing rear doors.
- Four uniformed attendants reuse the existing CC0 Human Lab spectator pack; no external model downloads or new asset dependencies.
- A fixed rear three-quarter shot cuts to the existing front starting camera for the last six seconds. The race clock starts only when the front doors open.
- Skip loading jumps to the final three-second starter pause, retaining the same recorded race, pricing, bets and result.
- Existing commentary lines 1–5 and gate/hoof sound effects are timed to the loading sequence.


### 0.20.1-dev — Faster starts and animated hounds

- Gate loading takes eleven seconds including the starter pause. Eight runners approach in overlapping waves (0.16 seconds between departures), finish in their original stalls, and lock rear doors independently.
- Removed commentary that described single-file loading; retained recorded approach and starter calls.
- Three colour-varied CC0 Quaternius Shiba Inu models gallop along presentation-only, deterministic paths from the infield, leap the inner rail, trail the selected runner, and retreat to the infield. The asset has its original skeletal gallop, and the old procedural dogs remain a fallback. See assets/hounds/CREDITS.md.
- The incident camera/replay retains wider coverage for the exit without sacrificing finish priority. Chase mechanics, odds, simulation outcomes and event duration are unchanged.

## 0.31.0 — Detailed incident props

- All seven timed prop incidents are visually upgraded without altering recorded race outcomes: Victorian piano with sixteen independent breakaway pieces; three sheep breeds, three independently animated individuals of each; dairy farmer and flat-cap shepherd using the existing fitted human rig; open electric dairy cart and hinged milk churns; silver retro saucer, tin toy rocket props, and a crown-pivoted leafy carrot; a scan-textured irregular sinkhole with depth and exposed roots.
- Runtime models are bundled locally with 1K-or-smaller textures, offline-optimized geometry and no new required model decoders. Incident groups and texture/shader warm-up happen before playback; individual failed asset loads retain the old procedural visuals.
- Source and license details: [incident credits](assets/incident/CREDITS.md). The Victorian piano is adLucem's CC BY 4.0 asset; other added source meshes and textures are CC0.
- Use `?incident=piano`, `?incident=sheep`, `?incident=milk`, `?incident=ufo`, `?incident=rockets`, `?incident=carrot` or `?incident=sinkhole` for individual previews. `?gait=none` isolates incident animation.
- Regression tests: `node test-incident-models.mjs /path/to/node_modules/three` (Three.js r160, headless image decode mocked), individual `test-incident-*` scripts, `node test-chaos.cjs`, `node test.cjs`.

## 0.31.1 — Painted shortcut wall

The mysterious painted tunnel now uses a photo-scanned brick-and-mortar finish, an original hand-painted perspective mural, separate front/rear faces, coping and exposed brick thickness. Recorded contacts drive jagged horse-and-rider holes and deterministic flying bricks/dust. A small shared alpha mask updates only when impacts change; geometry and textures are warmed before race playback. No incident schedule, physics, payout or replay data changes. `?incident=wall&gait=none` previews the wall; `node test-incident-wall.cjs /path/to/three/build/three.cjs` tests geometry, masking, seek/reset and prewarming. [Credit](assets/incident/wall/CREDITS.md).
