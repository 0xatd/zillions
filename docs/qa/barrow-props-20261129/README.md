# Barrow Hills: scattered props no longer cut into the terrain — 2026-11-29

Base: `origin/main` at `466accf` (after #172 and #173). Level 4, Barrow Hills
(`seed 20404`), the first terraced map: cliff-bound crescent sites, a graded
switchback road, chamfered terrace corners.

Not to be confused with #176, which closed a terrain-mesh seam at the foot of
the Barrow Hills cliff (the blue "arrows" on the live site). This change is
about the props scattered over that terrain.

## What was wrong

Every scatter pass drew its positions from the seeded RNG first and looked at
the ground afterwards, so on a terraced map a boulder could land across a
terrace step, a tree on a chamfered corner, scree on the switchback kerb or in
the gate's wall footprint. Boulders and outcrops were also placed at a fixed
offset above the tile centre, so each one sat a different depth into the ground
depending on its size.

## The rules (`src/prop-placement.js`, renderer-free)

Applied after the draws, so no RNG call is reordered and every seed keeps its
layout; only the offending spot loses its prop.

- `groundClear`: the ground under the whole footprint (8 ring samples plus the
  4 footprint corners) is within 0.3 of the ground at the centre. Terrace steps
  and cliff faces fail it; flat country passes untouched.
- `overCut`: the spot is not over the dropped piece of a chamfered corner.
- `nearRoad`: clear of the graded road bed and kerb.
- `onRampart`: clear of the wall line and gate footprint (open sectors only).
- `propClear` / `keepClear`: all of the above for a scatter pass, at the centre
  and on the footprint ring. A tree is dropped whole (crown, trunk, shrub); a
  monument (ruin ring, cairn, moot, monolith and glyph) is tested once at its
  centre, so it is either whole or gone.
- `seatY`: a boulder, outcrop or scree is seated from its geometry's bounding
  box, so its lowest point rests just under the surface whatever its size.
- `buildCliffCrown`: rock tiles beside the graded ramp get a flat stone cap a
  hair above the tile instead of being skipped, so the ramp no longer shows a
  bare untextured block top beside the kerb.

## Before / after numbers (Barrow Hills, same seed, both builds in a real browser)

Measured on the full instance lists (before the per-frame instance cull), with
each pass's own rule applied to every instance:

| Pass | Before (`main`) | Breaking the rule | After (branch) | Dropped |
|---|---|---|---|---|
| Cliff crest teeth | 3384 | 791 straddle a step or cut | 2593 | 791 |
| Cliff boulders | 1025 | 129 (119 step/cut, 9 road, 1 wall) | 896 | 129 |
| Scree | 1897 | 99 (70 step/cut, 4 road, 25 wall) | 1794 | 103 |
| Forest trees (trunk + crown per tree) | 2942 | 242 straddle a step | 2700 | 242 |
| Understory shrubs (go with their tree) | 252 | 7 | 230 | 22 |
| Edge outcrops | 627 | 308 straddle a step | 319 | 308 |
| Edge shrubs | 446 | 7 | 439 | 7 |
| Fallen timber | 12 | 1 | 11 | 1 |
| Ground boulders | 44 | 4 | 40 | 4 |
| Standing stones (monument slabs) | 60 | 2 on the road | 41 | 19 (whole monuments) |
| Grass tufts | 678 | 0 | 674 | 4 |
| Pebbles | 118 | 0 | 117 | 1 |
| Timber posts, glow | 303 | 0 | 303 | 0 |
| **All scattered props (trees counted once)** | **11788** | **1590 (1549 step/cut, 15 road, 26 wall)** | **10157** | **1631** |
| Ore crystals (gameplay marker, not dressed) | 96 | 0 | 96 | 0 |

Counting every instance buffer (trunks and crowns separately): 14730 before,
12857 after. After: 0 instances break their rule. The few rows where "dropped"
is larger than "breaking the rule" are whole-tree and whole-monument drops and
the footprint-ring probes for the road and wall, which the per-centre count
does not see.

Seating (lowest point of the instance minus the ground under its centre):

| Pass | Before | After |
|---|---|---|
| Edge outcrops | −0.216 … −0.101 (mean −0.158): sunk 10–22 cm | −0.050 |
| Ground boulders | −0.267 … −0.106 (mean −0.172): sunk 11–27 cm | −0.060 |
| Scree | −0.008 … +0.027 (mean +0.009): hovering up to 2.7 cm | −0.030 |
| Cliff boulders | −0.020 | −0.050 |

Unit tests: `tests/prop-placement.test.mjs` (6 tests: each predicate, plus
every level's `TerrainField` run through the rules) and
`tests/cliff-crown-ramp-cap.test.mjs` (the ramp-side rock tiles are capped flat
at their own top — fails on `main` with "0 interior vertices"). `npm test`:
412 pass, 0 fail.

## Screenshots

Headless Chromium, 1440×900, game canvas only, both builds served from
separate checkouts of the same commit range. Same camera pose on both sides
(`camYaw 0`, focus and distance pinned; camera position read back and equal to
2 decimals). 0 console errors on either build. Paused match, city founded at
site 0 so the gate and walls stand. Each pair is **before | after** (red
divider).

- `pair-site-wide.webp` — the whole of site 0 "High Shelf", focus (72, 104),
  distance 58.
- `pair-cliff-foot-close.webp` — low ground, the cliff foot west of the site,
  focus (61.4, 98), distance 16. Before: two boulders straddle the terrace step
  by the road bend; after: gone, the rest of the dressing unchanged.
- `pair-plateau-cut-close.webp` — high ground, the plateau lip by the gate,
  focus (85, 101.5), distance 16. Before: boulders over a chamfered corner and
  scree in the wall band; after: the lip is clear.
- `before-plateau-gate.webp` / `after-plateau-gate.webp` — the gate shelf and
  ramp at distance 30.
- `before-cliff-foot.webp` / `after-cliff-foot.webp` — the cliff foot at
  distance 30.

The individual defects are small at gameplay distance (a boulder edge over a
1-unit step); the numbers above are the proof, the shots are the record. The
gold readout differs between the two runs of the plateau pair (a payout tick
landed before one capture and not the other); the HUD is not under test.
