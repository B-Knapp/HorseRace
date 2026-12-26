# Human Lab 0.13.0
Open [Human Lab](https://b-knapp.github.io/HorseRace/human-lab.html?v=0.13.0). This is a separate development preview; the racing build, roster, bets and race animations are unchanged.

- Male and female adult presets of the same rig, plus height, weight and muscle morphs. Body and clothing use the same eight selected morphs and a single 53-joint skeleton; original morph-dependent world-space bone offsets are applied before rebinding. 
- Casual garments from the evaluation archive, color controls and a recolored silks placeholder (not tailored racing clothes). The procedural top hat follows the head.
- Standing, walking, running, riding, fall, recovery and mounting previews with an orbit camera, slow motion, frame stepping, skeleton and wireframe views. The fall/recovery/remount sequence is a first procedural animation pass, not production race integration.
- The existing CC0 Quaternius horse is used as a reference only. The laboratory poses and saddle fit do not yet use live race runner state.
- 25,981 triangles after omitting teeth/tongue and covered body triangles; all eight adult morphs retained on the remaining meshes. Static gzip parts form a ~2 MB download. No need to load this model in the main game.
- Source: Frog Guy's Human-Wardrobe-Evaluation archive, derived from [CharacterCreator at e41b9b4](https://github.com/kblood/CharacterCreator/tree/e41b9b4368fe923ea2d83e4e635b898ce233d815). The supplied CC0 license, manifest and upstream license notes are preserved in `assets/human-lab`. No upstream GPL program code is included. 
- Rebuild: `python build_human_lab.py path/to/Human-Wardrobe-Evaluation.zip` (numpy and Pillow). Validate: `node test-human-lab.cjs`.
- Next: evaluate clothing deformation and saddle fit, create helmet/goggles and purpose-built racing silks, then retarget and test the existing game jockey animation system before replacing it.

## 0.13.1 — Jockey appearance
- Default wardrobe is the fitted racing kit. Casual remains selectable for comparison.
- The new body-derived tunic, breeches, tall boot shafts and gloves are separate skinned meshes with the same 53-joint order and eight adult morphs as the existing characters. The supplied short boots provide the leather foot portion. The covered skin is culled for the jockey wardrobe.
- Select primary and accent colors; six original silk patterns include a sash, hoops, diamonds, quarters, star and contrast sleeves. Helmet and goggles have independent toggles; the costume top hat replaces the helmet and follows the head.
- The lab horse has an animated saddle reference, leather reins, straps, stirrups and bit. Reins and stirrups follow the rider's hands and feet while mounted and release for the fall. Finger curl uses the palm-relative axes.
- These are procedural lab assets, not final production models. Check clothing distortion across the extreme body shapes and incident poses before integration. No game simulation, roster or betting changes.
- Build the kit with `python build_jockey_kit.py path/to/Human-Wardrobe-Evaluation.zip`; verify with `node test-jockey-kit.cjs`. Source body and garments retain the supplied CC0 provenance. The new garment geometry, accessories and silk designs were generated for HorseRace.
