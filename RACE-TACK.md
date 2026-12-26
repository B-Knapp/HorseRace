# ITRF 0.13.4 — Fitted racing tack

The game loads the supplied CC BY tack extract, converted by `build_race_tack.py`.
See [equipment credits](assets/equipped-jockeys/CREDITS.md). The split GLB is
stored as two gzip parts for reliable web delivery. No additional server or
local program is needed. `?tack=classic` opts out of this update.

- The saddle and dyed cloth follow the established saddle attachment.
- The cloth's numbered projection follows the cloth surface on both sides.
- The horse and donkey have fitted bridles; other mounts have their own
  bitless harness profiles. Bridle/head frames follow the animated skull.
- Stirrup irons follow the posed feet and reins follow the posed fists.
  When a hand releases or a rider dismounts, the straps stay on the horse.
- A per-species girth and saddle sizing table is used; fit can be tuned
  independently of the animation or race-physics systems.
- No race, roster, odds or camera rules changed; buffalo still disabled.

The static anatomy fits are approximate, especially on wide and antlered
mounts. Inspect in actual motion before finalizing offsets. Asset download
or setup failure falls back to the original tack.

Tests: `node test-race-tack.cjs`, `node test-equipped-jockeys.cjs`,
`node test-jockey.cjs`, `node test-runner.cjs`.
