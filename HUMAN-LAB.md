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
