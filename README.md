# FRACTURE: Between Two Worlds

A cinematic 3D browser Metroidvania. Shift between Verdant and Hollow in the same place to reveal paths, change how machinery works, and cross gaps that neither world can solve alone.

[Play on GitHub Pages](https://essjaykay755.github.io/fracture-between-two-worlds/)

This is the playtested browser edition, not the proposed Unreal Engine build. It uses native WebGL 2 with a compatibility renderer, procedural audio, and local saves. A keyboard is recommended; the game also includes controller and touch input.

Run `python3 build.py` to rebuild the self-contained `index.html` from `src/`. The HTML can be played offline by opening it directly.

## Motion and rendering update

The Drifter now uses a grounded stride, a clearer weight shift when changing direction, and distinct takeoff and landing poses. Platform caps and layered scenery have been separated to prevent overlapping faces from flickering. Jump and dash tuning, the room layouts, and the save format are unchanged.

For the patch regression tests, run `node qa/depth-geometry.cjs`, `node qa/motion-fixtures.cjs`, and `node qa/character-fixtures.cjs`. The optional `qa/depth-regression.mjs` checks actual WebGL output with Playwright and Chromium.
