# Bellweather Park visual overhaul — 0.14.0

A new original racecourse environment, built around the existing 600 m oval and
1200 m race. The default uses scanned grass color/normal/roughness maps, a
scan-derived path material, a nine-row covered grandstand, hospitality windows,
seating and spectators, club buildings, white tubular rails, distance signage,
and finer-grained procedural foliage. The camera director, recorded physics,
animals, odds, and incidents are unchanged.

- Add `?venue=classic` to switch back to the previous procedural venue for comparison.
- Textures are loaded locally via GitHub Pages, with a graceful procedural grass
  fallback if loading fails; credits in `assets/racecourse/credits.html`.
- All architecture is placed outside the running lanes, grandstand structure
  behind the fixed camera mount at lane +34, rail service gap preserved.
- Static meshes use existing material batches; rails are instanced. No expensive
  global shadow maps or large third-party GLBs. Only four compact texture files.
- Run `node test-racecourse.cjs`, `node test-visuals.cjs`, and
  `node test-broadcast.cjs` for focused regressions.
