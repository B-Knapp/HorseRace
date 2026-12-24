# HorseRace · ITRF

Clone the project on a new machine with `git clone https://github.com/B-Knapp/HorseRace.git`. Open **outputs/ITRF-Oval.html** in a browser to play v0.2. No build is required. Three.js loads from jsDelivr. Offline, the race runs on a 2D map.

Pick one of eight runners, enter a fictional credit stake and select **Bet & race**. Switch between the broadcast and **Oval view** during the 600 m race. Your balance resets on reload.

## Development

- `outputs/ITRF-Oval.html` contains the current playable game.
- `outputs/ITRF.html` preserves the original straight course.
- `work/oval.cjs` generates an intermediate oval version from the original.
- `work/test.cjs` applies the final camera and timing changes and runs 20 simulated races. It does not test WebGL.

To reproduce v0.2 from the repository root with Node.js (tested on 24), run the following in order. **These commands overwrite outputs/ITRF-Oval.html.** Commit any direct edits before rebuilding.

```sh
node work/oval.cjs
node work/test.cjs
```

Before switching machines, commit and push your changes. Run `git pull --ff-only` in an existing checkout before resuming.

## Next steps

Verify camera framing in a WebGL browser. The horses currently keep fixed lanes and share a centreline distance for scoring. The next proposed milestone is pack behaviour, including passing, positioning on bends and stamina.
