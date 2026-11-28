# Southeast detail pass — 2026-11-28

## Owned scope

Normalized minimap **u>=0.5, v>=0.5** only. `src/castle-detail-se.js` is an
independent data module with no import-time side effects. It does not edit the
shared terrain generator, registry, relief applier or other quadrants.

## Two implemented relief records

| ID | Source seconds | Observation | Registration / height confidence |
| --- | --- | --- | --- |
| `se-looped-rock-outcrop` | 1716.6 | Wooded loop of exposed rock east of winding lane, partial fenced plot below-left. | Relative rock rise medium; polygon low-to-medium; 3.2 art-unit height estimated. |
| `se-far-east-wall` | 1714.6 | Rock wall on the right edge of the Magic Vault view, open approach to its west. | Relative rock rise medium; polygon low-to-medium and east extent clipped; 3.5 art-unit height estimated. |

Both use `kind:ridge`, so the existing relief applier affects **only existing
impassable forest/rock cells**, never inserts a wall across an opening. In the
current shared checkout, they affect 167 and 63 cells respectively. This is not
an original base census or a claim to have traced complete perimeters.

The sources are full-recording part03, at approximately local246.029s and
244.029s. Private full-camera frames: `full/views/16-t1716.6.png` and
`full/views/14-t1714.6.png` beneath the established reference output directory.
The camera-center registrations are (.730,.662) and (.914,.669), with perspective
uncertainty. Boundaries were kept inside those view regions rather than exported
as exact screen-to-map surveyed polygons.

## Additional observed evidence, not fabricated mechanics

The t1714.6 screen explicitly reads **“A Magic Vault has appeared on the map.
Grab its treasures before it disappears!”** A blue-surrounded structure is
visible west of that frame. This supports an observed event, but not a fixed
spawn coordinate, recurrence timer, reward value or trigger implementation.

At t1752.6 there is an open southern clearing between palm stands. No shelf was
added because relative floor height is not established. At t1753.6 the southern
lake's north shore is visible. The provisional rocky-bank trace did not intersect
blocked raster cells, so it was rejected rather than forcing a new barrier.
Neither view supplies an exact traversable ramp trace yet. Evidence records live
in `CASTLE_DETAIL_SE_OBSERVATIONS` separately from terrain data.

## Parent integration

Import `CASTLE_DETAIL_SE` from `./castle-detail-se.js` in the shared relief module
and spread it **once** into `CASTLE_RELIEF` before terrain generation. Use the
existing applier; do not apply it after map meshes or founding plots are built.
Keep the final combined source-access, graded-height, founding and restore tests.
Update the shared exact-count assertion to the actual merged feature count.

The worker did **not** modify shared files after the quadrant reassignment.
Earlier uncommitted cross-quadrant batch2 changes were reported to the parent for
reconciliation; they must not be mistaken for this SE-only module's scope.

## Verification

Injected the two records into the existing array in an isolated Node process:
all coordinates remain within the SE quadrant; every old walkable/blocked cell
retains its classification; both records affect existing geometry; an actual
hero travels southeast-base → eastern P20 → southern played base without
clipping/stalling; restoring the simulation reproduces the relief height array.
Browser verification injects the module before starting the map, preserving
shared files. Integration is still a parent action, not silently claimed done.

Rendered injected-module browser run **exit0**: eastern site20 starts, founds,
shows19 plots/no enemy nests, and remains excluded from live-room selection.
Reviewed `playtest/detail-se/terrain-laptop.png` (wide camera), plus its menu and
setup screenshots. Source-output root:
`/home/atd/.openclaw/workspace/outputs/zillions-castle-reference-20261128/`.
The private reproducible injection runner is
`registration/se-detail-browser.mjs`; it changes only that browser session's
module array. Shared production integration/build remains the parent's gate.
