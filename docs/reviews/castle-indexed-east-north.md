# Center-north / eastern connected landforms — implementation in progress

Owner: indexed_east_north. Independent `src/castle-indexed-east-north.js` only;
shared integration belongs to agent4. No water classification changes.

## Integration contract (early)

Call `applyCastleIndexedEastNorthSurface(map)` after source raster corrections
and before `applyCastleRelief` and founding-site fitting. Append
`CASTLE_INDEXED_EAST_NORTH_RELIEF` once to the relief registry. Surface helper
exports narrow source-traced cliff faces and explicitly observed ground routes,
with per-cell provenance masks. It must not fill source WATER. The helper may
correct grass/forest collision only inside those traced footprints. A list of
crossing/settlement/plot annotations is metadata, not automatically a spawn or
income system. Continuous grass-topped cliff rendering remains agent4's job.

## Boundary coordination

My region is landward center-north cleft (roughly u=.60-.65,v=.20-.30), southern
landward coast (u=.50-.65,v=.30-.35), eastern complex (u=.66-.87,v=.21-.39),
and central camp around (.40,.42). Hydrology owner owns all actual river,
shallows, waterfall and pool surfaces. Existing WATER is untouched here.
No blanket clearing or mountain conversion across either region.

Evidence is the local82-shot set, groups07/08/09/10. Reviewed critical full
images: group09 ravine-lane04, tower-grid02, cove09; group10 east-approach07;
groups07/08 single camp frames. Contact sheets cover the overlapping pans.
White camera footprints measured on minimap: ravine04 x103..135,y51..66;
tower-grid02 x93..122,y48..63; east-approach07 x133..163,y56..71, relative to
190x238 map. These locate footprints, not exact world vertices. Projection and
height displacement still limit boundary precision. Source filenames attached
to each descriptor; heights are relative art units, never recovered WC3 values.

## Implemented scope

The independent module is now authored (not wired into shared runtime):

- Nine continuous cliff-face polygons, including both cleft banks, cove brow,
  central camp's eastern wall, eastern upper shelf/inset-plot wall/spine and
  village terrace drop.
- Eight irregular interior/step polygons. Dry forest misclassified inside the
  inspected broad grass interiors is cleared; pre-existing rock and every water
  cell are preserved unless a narrow, separately traced opening overlaps our
  own new face. This is an intentional collision correction, not cosmetic.
- Five narrow dirt/ramp centerlines: center-north north entrance and south loop,
  inset plot's southern mouth, lower eastern road and village approach.
- One low cleft basin. Its dark bottom is NOT automatically walkable.
- Four landmark annotations: visible raised crossing, inset plot, village and
  central camp. An annotation is not a new structure/spawn/income implementation.

`CASTLE_INDEXED_EAST_NORTH_RELIEF` has18 records (one cleft basin, eight floors,
nine faces). `applyCastleIndexedEastNorthSurface` tags every correction with
`referenceIndexedEastNorthFace/Floor/Route`. Consumers can audit every changed
cell against an explicit feature. Original water is unchanged, including the
cove; hydrology ownership is preserved. Exact bounds remain approximate.

### Accepted versus still uncertain

Accepted: existence and relative organization of the continuous cleft, eastern
upper/lower landforms, inset plot's south opening, village road, central camp
wall. Broad source correspondence is supported by overlapping stills.

Estimated: horizontal vertices, numerical heights, road radii, exact ramp angles.
The main-camera projection is not calibrated enough for a pixel-exact survey.
The source shows more jagged and multi-tiered faces than this first polygon pass.

Deferred to combined integration: the **visible raised crossing is metadata,
not a functional new bridge** in this module. It needs proper deck/collision
and endpoint height integration; do not claim a flat dirt shortcut is equivalent.
Source route connectivity is tested around the landform. Static village/plot
models likewise remain metadata rather than an invented economy or immutable
player-built towers.

## Verification

- `node --test tests/castle-indexed-east-north.test.mjs`: **2/2 passed**.
  These exercise the real terrain builder with an isolated pre-relief hook.
  Actual hero movement visits center-north floor, south loop, opposite cleft
  side, eastern upper floor, inset plot, lower east road, village and central
  camp. Every movement position remains walkable; no cliff/water shortcut.
- Every cliff polygon affects real cells; faces tag82,73,83,59,61,49,28,43,57
  cells respectively at384 resolution. Every fitted founding apron remains
  buildable. Founding/building doesn't bulldoze the new terrain. Snapshot
  restore reproduces tile/height/correction masks and simulation hash.
- Every original water cell is preserved. Unmarked cells preserve original tile
  classification. Adjacent walkable height differences stay below.221 units.
- `scripts/castle-indexed-east-north-browser.mjs`: **exit0**, four camera scenes,
  no page errors. Uses browser response overrides only; no shared code edits.
  Reviewed actual screenshots of cleft, inset plot, central camp and village.
  Normal fog is retained. Review-only hero relocation is not movement proof;
  the separate regression performs actual movement.
- Own-file syntax and whitespace checks passed. Combined production build,
  squad movement, mobile review and global regression remain the integrator's
  gate; no claim that this unintegrated module passed those checks.

Private artifacts under `outputs/zillions-ccd-indexed-20261129/east-north/`:
`minimap-registration.png`, `render/{cn-cleft,east-inset,central-camp,east-village}.png`,
`render/result.json`, `source-vs-module.jpg`. Comparison images show corresponding
features, not an exact same-projection pixel overlay.

## Required integration/render corrections

1. Keep module hook before relief/site fitting and spread relief once. Increment
   study `layoutVersion` beyond current2 because this changes collision/site fits.
   Do not invalidate unrelated campaign saves.
2. Shared cliff rendering currently makes these continuous faces readable but
   gives their tops bare beige stone. Source has grassy brows, multiple steps
   and trees atop larger masses. Agent4 must apply turf-top/face material
   separation and appropriate crown vegetation, not add conical rocks.
3. Add the raised crossing as a real supported deck with connected endpoints,
   matching current `bridges/deckY` contract or an explicit new one; don't infer
   a walkable underpass from the 2D evidence. Crossing coordinates are provisional.
4. Add futuristic equivalents of source settlement/plot landmarks using explicit
   footprints. Keep player towers out of permanent terrain collision.
5. Reconcile southern cove with hydrology. Land helper never fills water and
   deliberately leaves waterfall/pool/shallows to that owner.

No shared runtime, dirty SW work or LFS assets were modified. Nothing pushed,
merged or deployed. Collaboration progress relay failed repeatedly; this file
is the durable handoff rather than evidence that the parent received a message.
