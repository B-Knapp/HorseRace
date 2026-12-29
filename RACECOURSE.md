# Bellweather Park · 0.58

The main venue surrounds the two-lap 1500 m course. The visual changes leave the simulation, camera director, roster, odds and scored Elastic reach alone. All additions use the local scans, existing spectator pack and generated geometry or textures.

## Inspecting the course

- [Main game](https://b-knapp.github.io/HorseRace/) uses the existing saved hot-seat game.
- [Park preview](https://b-knapp.github.io/HorseRace/?venue=preview) uses a disposable session. Choose Pass to watch a race without staking credits or writing to the saved game. Reload to discard the preview.
- [Classic venue](https://b-knapp.github.io/HorseRace/?venue=classic) provides a comparison with the legacy procedural course.
- Append `&shadows=off` to the preview URL to disable the moving shadow pass. Ground contact shadows remain.
- Use `?crowd=classic` for the lightweight crowd. Missing spectator meshes or turf scans also fall back automatically.

## Implementation

| Version | Main changes |
| --- | --- |
| 0.53 | Mown turf with track-space wear, divots, rail joints, rough verges, drainage, haze and focused sun shadows |
| 0.54 | Layered countryside, paddock shade trees, distant copses and hedgerows |
| 0.55 | Hospitality windows, dining terraces, animated flags and clocks, finish post and two-sided infield results board |
| 0.56 | Arched brick stables, brass weathervane, flower borders, parade walk and enclosure |
| 0.57 | Observation huts, binocular officials, course trucks, tractors, vans, marker poles and pull-offs |
| 0.58 | Instanced crowd clothing, folded racecards, reading gestures, staggered cheers and section reactions |

The infield board updates after settlement, never when the simulation first computes the finishing order. It displays the most recent three podium entries, gates and times at hundredth-second precision. The optional parkResult on a session is independent of player credits. Older saves display the venue emblem until a race finishes in the new build.

The normal broadcast uses a local 2048-square shadow map (1024 for coarse pointers or small GPU limits) for animated skinned bodies. Static rail shadows, root contact shadows and foliage shading avoid redrawing the whole venue. The slit-scan camera uses a separate scene. The paddock trees are enabled for parade and winner shots, and the clock tower clears the infield shot.

## Regression checks

Run `node test-park.cjs`, `node test-racecourse.cjs`, `node test-visuals.cjs`, `node test-spectators.cjs`, `node test-broadcast.cjs`, `node test-course-views.cjs` and `node test-betting.cjs`. Inspect the live parade, gate, both turns, infield camera, winning post, photo and next parade in a WebGL browser. Texture and model credits are linked from the game footer.
