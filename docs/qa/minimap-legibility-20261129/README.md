# Minimap legibility — before/after (2026-11-29)

Each pair is the in-match minimap at match opening (hero vision only), read
back from the two stacked canvases (`#minimap-base` + `#minimap-top`) and
composited, then upscaled 4× nearest. "Before" is `main` at #173, served from a
detached worktree; "after" is this branch. Numbers are measured on the
composite the browser drew, in a headless Chromium at 1440×900.

`minimap-before-after.webp` is the contact sheet; the per-map files are the
individual composites.

| Map | Before: mean luma · % darker than 20 | After: mean luma · % darker than 20 |
|---|---|---|
| Level 1 · Greenfall Marches | 29.9 · 0.00% | 70.8 · 0.02% |
| Level 2 · Rotmire | 29.4 · 0.00% | 69.8 · 0.02% |
| Level 3 · Cinder Wastes | 39.2 · 2.10% | 83.8 · 0.03% |
| Level 4 · Barrow Hills | 52.4 · 0.00% | 100.4 · 0.02% |
| Level 5 · The Black Vale | 26.1 · 21.83% | 63.9 · 0.03% |
| Labyrinth · Trial of the Howling Depth | 28.4 · 0.45% | 68.2 · 0.08% |

The bar the test enforces is on the worst case — the base under the full
shroud, nothing explored — which is darker than these opening frames:
`node --test tests/minimap-legibility.test.mjs` prints the per-map numbers.

Markers, left to right in the legend of any "after" frame: gold ring with a
centre = founding site; violet diamond = hive nest; azure circle with a white
core = your hero; white frame over a dark one = the camera.
