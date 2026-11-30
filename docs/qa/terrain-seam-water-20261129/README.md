# Terrain seam: water showing through the fade ring (Barrow Hills)

QA finding: "blue path chevrons (move-order decals) clip into cliff/rock meshes" on Barrow Hills
(level 4). The blue shapes are not move-order decals. They are holes in the terrain mesh at the
foot of the cliff ridge, and the map-wide water plane (`landscape-water`, y = -0.22) shows through
them as flat blue wedges.

## Cause

On a terraced landform `tileCorners` gives tiles that are fully on the landform flattened corners
(they blend only with same-level ground), while tiles in the fade-out ring (`ledgeW < 0.999`) keep
the smooth shared `cornerH`. Where a ring tile ramps up to a rock block and its flattened neighbour
stays level, the two disagree on the height of their shared edge. `cliffSkirt` is what closes such
seams, but it only looked at an edge when **both** tiles were "full", so the ring/landform seam was
left open.

On Barrow Hills (seed 20404): tile (97,94) is in the ring (`ledgeW = 0.965`) and ramps from 0.05 to
0.78 along its shared edge with the rock at x = 98. Tile (97,95) is on the landform and stays at
0.05. The seam at z = 95 was open from 0.055 up to 0.78, and the camera ray at that spot hit
nothing but the water plane.

## Fix

`cliffSkirt` now emits a face when **either** side is on the landform. Edges whose two sides agree
still emit nothing, so ring/ring and plain-country seams are unchanged. A regression test builds a
ring tile beside a flattened neighbour and fails on the old condition.

## Shots (1440 x 900, identical camera on Barrow Hills)

| Shot | Whole-frame blue px | Cliff-foot blue px (x 560-800, y 180-340) |
| --- | --- | --- |
| `before-barrow-hills.webp` | 2052 | 1399 |
| `after-barrow-hills.webp` | 490 (HUD only) | 0 |

Blue-family classifier: `b > 140 and b - r > 50 and g > 110 and r < 130` (channel deltas, not exact
RGB). 4.29% of pixels changed between the two frames: the new skirt faces and their anti-aliasing.

- `barrow-hills-before-after-3x.webp`: left = before, right = after, 3x nearest crop of the cliff foot.
- `after-greenfall-marches.webp`: a moor map with no landform (`map.ledgeW` absent, `tileCorners`
  returns null), so the skirt path is not touched; renders as before.
