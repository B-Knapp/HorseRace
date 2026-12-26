# 0.13.3 — Fitted racing equipment

Punkduck's CC BY riding set and goggles are now fitted to the two existing race jockey body shapes. They replace the old breeches, boots and procedural headwear; existing racing tunic and gloves remain. The original MakeHuman clothing OBJ meshes are UV-split in the exporter; the .mhclo position offsets aid nearest-body-surface morph and skin weight transfer from the reference female shape (the CharacterCreator GLB is not indexed like hm08). Upper/lower garment overlaps are tucked and hidden geometry removed; helmet and goggles follow the head rigidly. New texture maps use the source UVs and normal maps, including repainted white breeches and a colorable helmet cover. The rendered riders keep the existing six silk patterns.

Original bodies and 53-joint pose mapping are unchanged. The helmet remains removable for the giant top hat. Each new model is under 17k triangles with no runtime morphs and a compressed budget of 1.1MB. Previous fitted outfits remain accessible with `?jockey=previous`, used automatically if the new equipment cannot load. The classic rider remains accessible with `?jockey=classic`.

Regenerate using:

```sh
python build_race_jockeys.py --equipment path/to/HorseRace-Jockey-Equipment-Assets.zip --body path/to/Human-Wardrobe-Evaluation.zip
node test-equipped-jockeys.cjs
```

Blender, scipy, numpy and Pillow required. No source asset download is required beyond the two supplied archives. See [equipment credits](assets/equipped-jockeys/CREDITS.md) for source and license information. The game footer links a readable credits page.

No changes to race physics, odds, betting, roster or camera. New tack and the separate glove donor are deferred: tack needs species-specific binding; the existing fitted gloves have proven finger weights. The new clothes use transferred weights, not new animation clips; some deep-crouch, fall and remount clipping may still need tuning.
