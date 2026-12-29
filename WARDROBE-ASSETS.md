# Fitting a jockey garment

Only the asset author needs Python 3 and Blender on PATH (tested with Blender 4.3.2). The Costume Lab runs in the browser. Work in a fresh folder outside the repository. These commands create two editable masters and export their example two-colour shirts.

```sh
python3 tools/wardrobe.py templates ../wardrobe-work
python3 tools/wardrobe.py export ../wardrobe-work/male.blend ../wardrobe-work/male.glb
python3 tools/wardrobe.py export ../wardrobe-work/female.blend ../wardrobe-work/female.glb
```

## Fit an item

1. Open the corresponding master in Blender. It uses the equipped jockey's exact 53-joint rest rig in metres. The neutral jersey, breeches, gloves and boots are separate poseable surfaces. The original race model omits the body underneath these clothes. A replacement must cover the whole region, including the joins at the neck, waist, wrists and boots.
2. Reveal the hidden **SampleTop** in the Outliner to edit a copy of the jersey. Hide **JockeyTunic** while editing to avoid overlap. Alternatively fit a new mesh in the rest pose. Leave the original rig and donor surfaces untouched. Repeat the fit for the second body.
3. Use one mesh per item. Join its parts, apply mesh modifiers except the armature, and bake shape keys. Use **WardrobePrimary** and **WardrobeAccent** for dyeable panels. Use other names for fixed materials. Keep textures small and embedded, and check the source license before shipping. The [equipped asset credits](assets/equipped-jockeys/CREDITS.md) cover the reference meshes.
4. Save the master under a new name. Export by object name and slot. The command reads the saved file, leaving it unchanged.

```sh
python3 tools/wardrobe.py export ../wardrobe-work/fit.blend ../wardrobe-work/jacket.glb --object Jacket --slot torso
```

| Slot | Default binding |
| --- | --- |
| torso, legs, hands, feet | Skin weights interpolated from the closest triangle on the matching tunic, breeches, gloves or boots |
| headwear, face | Head |
| neck, back | Neck |
| waist | Lower spine |
| accessory | Upper spine |

Use `--bone hand_r` to pin an item to a specific joint or `--keep-weights` for a hand-painted mesh. Nearest-surface transfer is a starting point for fitted clothing. Paint weights for loose fabric, especially around armpits and knees. The exporter validates joint order and rest matrices against the matching equipped asset and writes one skinned GLB. It does not export animation clips.

## Check in Costume Lab

Preview the GLB on the matching body. Change both colours, orbit the camera, then pause on a deep crouch and a dismounted pose. Check the silhouette, collar, cuffs and waistband. Test each body independently. A lab preview does not register an asset in the live race.

The browser integration uses `GLTFLoader` and a rider wardrobe created for that body. Metadata is present on both the file and the garment node. Rebind the garment through the wardrobe, leaving its imported skeleton out of the scene.

```js
const gltf = await loader.loadAsync(url)
const { wardrobeSlot, wardrobeShape } = gltf.userData
if (wardrobeShape !== activeShape) throw new Error('Choose the matching rider')
wardrobe.wear(wardrobeSlot, gltf.scene)
// To restore the built-in garment
wardrobe.remove(wardrobeSlot)
```

## Regression checks

Run `node test-costume-lab.cjs` to check slots, presets and shared links. For offline pose checks, install Three.js 0.160.0 in a development checkout and run `node tools/check-wardrobe.mjs` from the repository root. It uses the actual fitted models, checks transforms during repeated seeks and skips WebGL. Inspect seams in the browser before adding any garment to a race.
