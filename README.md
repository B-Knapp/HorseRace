# HorseRace · ITRF v0.4.1

Open **index.html** in a browser after cloning this repository. No build or server is required. Three.js loads from jsDelivr. An offline map runs automatically when WebGL or the CDN is unavailable.

Choose a runner, enter a stake in fictional credits and select **Bet & race**. G1 is closest to the rail. Each market uses 300 fresh simulations with the displayed gate draw. The live race uses a separate random sequence. Finish replay shows the last 1.25 seconds at quarter speed. Balances reset on reload.

### Betting

Choose one runner and one market per race. Win pays first, Place pays first or second, and Show pays any top-three finish. The decimal return includes your stake. Switching markets updates all prices using the same 300 trials. Controls lock at the start.

### Animation lab

Open lab.html with internet access and WebGL, then select the ITRF-001 evaluation ZIP or one or more self-contained GLBs. Assets stay local. Compare mode matches cycle phase across clips. Eight runners measures rendering performance on your machine. The Mint jockey is static and has no riding animation. The separate downloadable lab includes the evaluation archive. The game still uses the v0.4 models.

## Horse models and motion

Before betting, select a runner and click **Stride view** in WebGL mode to inspect its slow gallop. Starting the race restores the race camera. The live race and replay use recorded stride phase.

The exported meshes ship in src/mesh.js. Blender is optional. To regenerate them with Blender 5.3, run `blender --background --factory-startup --python build_horse.py` from the repository root. Edit the cross sections in that script to change proportions. src/horse.js assembles the procedural limbs, silks, rider and tack.

## Development

The classic scripts in src run in the order listed in index.html so local file URLs work. Field assigns gates and traits, race runs a 15 Hz simulation, market calculates odds and payouts, camera chooses shots, render draws the scene, and game controls playback and betting.

Run `node test.cjs` from the repository root for 300 seeded races, headless versus recorded result comparisons, separation checks, and a simulated bet and replay. This does not test WebGL.

Outside paths cover more ground. An arcade speed adjustment offsets 78% of the bend radius difference. Inside gates retain an edge. Contact and stumbling are approximations. The finish is timed by interpolating the nose position between simulation steps.

## Switching machines

Clone https://github.com/B-Knapp/HorseRace.git or run `git pull --ff-only` in a clean existing checkout. Commit and push edits before switching machines.

The outputs and work directories preserve the v0.1 and v0.2 prototypes. Their scripts are unnecessary for v0.3.
