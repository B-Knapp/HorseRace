# Detailed spectators — 0.14.1

Replaces the old sphere/box crowd with dressed male and female meshes from the
CC0 Human Lab wardrobe. The foreground has detailed faces, clothing, hands,
hair, varied colors, body proportions, and hats. The grandstand uses actual
seated poses, with feet on terrace steps and hips on the seats.

- 78 standing spectators; the 54 more distant rail spectators use the
  reduced model. More than 900 seated spectators use the low-detail model.
- Six shared mesh variants. Base and cheer geometry use identical topology;
  instanced attributes drive individually phased arm movement in the vertex
  shader. Clothing, skin and hair colors vary individually. Batches are split
  into zones to enable view-frustum culling. No live crowd skeletons or
  per-person material draws. No new network dependency.
- `?crowd=classic` restores the previous crowd, also used automatically if the
  compressed pack fails to load. The footer reports which crowd is active.
- Race physics, roster, betting, incident logic and camera selection unchanged.
- The animation is a two-pose vertex interpolation, not a full crowd motion
  capture system. Seated models deliberately trade face/finger detail for
  performance in long shots.
- Rebuild: `python build_spectators.py` (NumPy, SciPy, Pillow, Blender).
- Validate: `node test-spectators.cjs`, `node test-racecourse.cjs`,
  `node test-broadcast.cjs`, `node test-visuals.cjs`.
