# Southwest detail pass — 2026-11-28

Scope: normalized minimap u<0.5, v>=0.5. This adds two small source-grounded
rock forms, not a complete SW survey. The previous `southwest-resource-outcrop`
is preserved; it is the northern outcrop, not the new southern spur.

## Evidence

Reviewed the existing full-camera views at 2300.921, 2304.921 and 6276.958 seconds.
Then extracted 18 two-second samples from part04 local88–124 and 20 three-second
samples from part09b local12–72. Individually inspected part04 local96,102,108,114
and part09b local30. Contact sheets and frames remain private under
`outputs/zillions-castle-reference-20261128/full/sw-review/`.
This is sampled inspection, not continuous viewing of the full recording.

- At 2300.921, a small exposed rock spur is visible below the open plot clearing.
  It is separate from the already-authored northern outcrop. The subsequent
  west/east pans show tree fingers and broad low ground, not a basis for a
  new raised plateau.
- At 6278.463 (part09b local30), a tree-topped exposed rock mound appears east
  of the branching far-west dirt route. Its west/north approach remains open.
- Fenced plots are visible at 2319.921; no resource identity, amount, or actual
  fence collision is established. Those observations stay metadata only.

Both registrations use the minimap camera footprint and main view. Perspective,
fog and trees hide the exact foot of the rock. Bounds have low-to-medium
confidence; relative rock rise has medium confidence. Heights (2.3 and2.6) are
Zillions art units, not Warcraft measurements. The far-west rock intersects only
11 already-blocked cells: the unmatched source contour is NOT silently converted
into a new impassable wall.

## Implementation

Import `CASTLE_DETAIL_SW` from `src/castle-detail-sw.js` and append it once to
`CASTLE_RELIEF` before terrain generation. Use the one shared relief/grade pass.
There are no surface corrections and no shared runtime files changed by this
worker. `CASTLE_DETAIL_SW_OBSERVATIONS` is evidence metadata, not income/spawn
configuration. Both ridge polygons only affect already-blocked forest/crag.

The two records affect 77 and11 tagged cells; 88 height cells change over the
current baseline. No walkability cells or founding anchors change. No ramps,
bridges, event triggers, resource values, enemy spawns or new base claims are
invented.

## Verification

`node --test tests/castle-detail-sw.test.mjs`: **1/1 passed**.
The behavioral test checks every cell's accessibility, graded walking neighbors,
meaningful height changes, both polygons intersecting terrain, founding-site
invariance, actual hero traversal through P13/P16/P21 and deterministic snapshot
restore (including state hash and height array).

`scripts/castle-detail-sw-browser.mjs` is an isolated browser injection preview.
It locates the review hero near each feature using existing open ground, retains
normal fog, and waits for completed rendered frames. This relocation is for
visual review, not claimed movement proof; the independent test covers movement.
Parent integration owns the combined production build and screenshot acceptance.

## Explicit remaining gaps

The current detector inventory has only nine SW camera candidates, concentrated
in these two pan areas. It is not proof that the other SW footage lacks detail.
Far-southwestern candidate bases, precise resource-pocket outlines, all ramp
widths and southern elevation remain unsurveyed in this batch. Keep their coarse
minimap scaffold; do not claim every SW base or every ledge has been recovered.
No push, merge or deployment was performed.

### Visual review

The first completed `render/plots.png` capture was visually reviewed. It shows
both rock masses, the open low clearing and wooded boundaries. The current
renderer makes the rocks read as broad exposed slabs; it does not reproduce
the source's tree-topped rock silhouette. Dense canopy also obscures the review
hero at this camera angle. These are visual quality gaps, not proof of clipping
(the movement test passes). Do not call this exact visual fidelity.

The complete two-camera browser run finished with exit0 and no page errors.
`render/west-route.png` was also reviewed. It preserves the branching open
route and small rocky edge; the remaining larger source contour is still coarse.
