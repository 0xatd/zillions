# Northeast detail pass — 2026-11-28

Scope: normalized minimap `u >= .5, v < .5`. Source footage is private. This
pass adds nine relative-relief polygons; it does **not** complete a survey of
every NE founding pocket or recover the original map collision mesh.

## Evidence inspected

Viewed the existing 14:36.571, 26:46.571 and 26:49.571 full-camera frames. Then
extracted and visually reviewed a 22-frame north-pan contact sheet and a 20-frame
east-pan contact sheet at one-second intervals. Inspected individual frames at:

- Part 03 local 129, 130, 134, 135, 137, 138, 140 seconds.
- Part 02 local 133, 138, 145 seconds.

These frames fill gaps between the prior 47 representative samples. This is
sampled video review, not continuous inspection of the complete recording.

| Feature group | Recording time | Registration and observed form |
| --- | --- | --- |
| Eastern oval terrace | 14:33.571 (part02/138) | Camera about (.922,.369). Fenced plot on an oval grass shelf; curved west stone face and darker east drop. Lower routes flank both sides. |
| Coastal pocket and rock steps | 26:44.571–26:45.571 (part03/134–135) | Camera about (.945,.081–.094). Narrow wooded coastal shelf, fenced pocket below its inner edge, west/south approach. |
| Inland fork spine | 26:47.571 (part03/137) | Camera about (.781,.094). Long wooded stone spine separates two branches that reconnect below it. |
| Northern curved clearing | 26:40.571 (part03/130) | Camera about (.773,.025), clipped at northern map edge. Broad grassy floor with a curved wooded rock edge eastward. |

The manually read white camera rectangles register **camera footprints**, not
exact object vertices. Perspective, fog, camera motion and the HUD limit the
transfer. Polygon bounds have low-to-medium confidence; relative raised/low
relationships have medium confidence. Absolute heights are Zillions art units.
The east/west original ramp widths and the oval terrace's southern access are
not resolved. No fence is converted into a new barrier on that evidence alone.

Private evidence and captures:
`outputs/zillions-castle-reference-20261128/ne-detail/` in the workspace.
`north-pan.jpg`, `east-pan.jpg`, `t*.png` and `e*.png` retain reviewed sources.

## Implementation and integration

`src/castle-detail-ne.js` exports:

- `CASTLE_DETAIL_NE`: nine records using the existing `id/time/kind/height/polygon/note` relief interface.
- `CASTLE_DETAIL_NE_OBSERVATIONS`: three survey annotations. Resource type/value
  is explicitly null. These are not reward/economy objects or proof of the
  original base count.

Parent integration: import `CASTLE_DETAIL_NE` into
`src/castle-reference-relief.js` and spread it at the end of `CASTLE_RELIEF`.
Do not run a second independent elevation pass: the shared pass must grade all
quadrants together. The module is intentionally not wired into shared files by
this worker, to avoid concurrent edits.

No overlap with the earlier `north-resource-*` and `east-resource-*` batch2
patches is intended. The older rejected 26:46 northeast spine is not reinstated;
the new inland-spine registration uses the separately inspected 26:47 view.

All ridge edits apply only to already-blocked forest/crag. Ground shelves retain
existing water and use the shared slope grading. No new paths, fence collision,
economic values, enemy origins or event rules are invented. There are no edits
outside NE and no edits to LFS assets or shared integration files.

## Verification

- `node --test tests/castle-detail-ne.test.mjs`: **1/1 passed**. The behavioral
  test compares every cell's access before/after, checks all nine polygons
  actually affect geometry, preserves founding positions, verifies graded
  walkable neighbors, moves the actual hero to P03/P04/P08, and validates
  deterministic save/restore including height data.
- In isolated NE integration, **1,596 height cells** change by more than .01
  units and **zero walkability cells** change.
- Nine tagged footprint counts: 497, 6, 67, 258, 154, 59, 84, 412, 59. The western
  oval lip has only six existing blocked cells; most of that source cliff is
  not represented as impassable in the coarse minimap. We do not silently wall
  off that source-uncertain area.
- `scripts/castle-detail-ne-browser.mjs` injects the NE module through a local
  browser response override without touching shared source. It captures coast,
  fork, northern arc and oval terrace after completed rendered frames. Review
  moves the hero/camera for inspection; it does not globally reveal fog.
- Initial coast/fork/arc laptop captures passed with no page errors and were
  visually inspected. Broad cliffs and open side routes read clearly; cliff
  tops are less wooded than the source because the existing renderer retypes
  forest to rock. This is still a coarse stylized reconstruction.
- Final four-camera run passed without page errors; captures are in
  `ne-detail/render-final/`. The added oval view was also inspected. Its east
  lip reads clearly, but its western source cliff remains mostly a graded
  slope because source-minimap walkability is preserved. That gap is explicit.

The parent owns final combined-quadrant build, mobile checks and visual review.
No production build/merge/deploy verdict is claimed for this unintegrated module.

## Remaining coverage gaps

P03 is near the previously added northern resource shelf. P08 is near the newly
registered eastern oval terrace. P04, P06 and P07 remain coarse candidate
locations rather than fully surveyed source-base perimeters. Their existence
as founding candidates must not be presented as verified original base census.
Terrain near the NE/NW and NE/SE boundaries is unchanged, preserving known
connections. Resource identity/capacity, precise ramps and original collision
remain unresolved. This pass adds source-grounded detail, not all possible detail.
