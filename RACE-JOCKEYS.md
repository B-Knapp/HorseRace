# HorseRace 0.13.2 — Fitted race jockeys

The two Human Lab adult bodies and the 0.13.1 fitted racing wardrobe are now used in the main game. The asset generator bakes a male/female shape (including morph-dependent joint rest offsets), omits covered body geometry, and reduces topology in Blender. Each exported race model has 53 bones, about 12,200 skinned triangles, no runtime morph targets, and a compressed payload of about 670 KB. Accessories use lower-detail versions of the same helmet/goggles; eight templates share geometry and lane-specific materials across animal variants.

- Eight runner-number-specific appearances (four male and four female) are deterministic across the parade, race, replays, photo finish and winner's enclosure. Existing runner colors and numbers are retained, with six racing-silk patterns and skin-tone variation.
- Retargeting maps the 53-bone rig to the legacy pelvis, spine, arm and leg IK targets. Both bodies are scaled to the existing pelvis-to-ankle span; fingers curl toward the grip and spine motion is distributed. All recorded fall, on-ground, get-up, chase, hang, remount and finish celebration motion remains driven by the same race frames and targets.
- Existing saddle, bit, reins and stirrup positioning remains species-aware, including the pantomime horse and wide animals. The large top-hat costume replaces the normal racing helmet and is attached to the actual head bone from the pre-race parade onward.
- No changes to race physics, odds, betting, roster, or incidents. Buffalo remains disabled. Human Lab remains available for wardrobe experiments.
- If the fitted asset cannot load or initialize, retain the classic riders rather than dropping into 2D mode. Force the classic rider rig with `?jockey=classic`. The footer reports the fitted/classic state.
- Build with `python build_race_jockeys.py` (requires Blender, numpy, scipy, Pillow); validate with `node test-race-jockeys.cjs`. Asset provenance is in `assets/human-lab`.
- This version retains the original staged race motion; it is not a fresh motion-capture animation set. Inspect broad mounts, deep crouches, incident contact and rendering performance in actual browser play.
