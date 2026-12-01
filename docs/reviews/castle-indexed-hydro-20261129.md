# Indexed water / island / mid-east implementation

## Scope and evidence

Own module: `src/castle-indexed-hydro.js`. The module does not silently modify the
shared renderer, config, simulation or reconstruction registry. It is ready for
the integration owner to compose once. All coordinates are normalized minimap
registration estimates; numerical heights are Zillions art units.

Directly inspected originals from the 82-shot set:

- `05-north-bay-island/ccd-north-bay-open-water-rocks-02_12-35-40.png`.
- `05-north-bay-island/ccd-north-bay-island-towers-overview-03_12-35-42.png`.
- `02-mid-east-river-fortress/ccd-mid-east-river-fortress-overview-02_11-52-30.png`.
- `02-mid-east-river-fortress/ccd-mid-east-river-fortress-west-angle-03_11-52-38.png`.
- `02-mid-east-river-fortress/ccd-mid-east-river-fortress-shore-04_11-52-40.png`.

The index was read separately; the screenshots above, not index prose alone,
justify the geometry. No claim to have watched all 41 indexed clips.

## Registered forms

Island: the pale submerged strip goes north from the mainland beach to the
island mouth. Ground actors stand on it in open-water-rocks02. Blue deep water
flanks it on both sides. Island overview03 shows a low sandy oval and rock/palm
abutments, not a raised circular fortress pad. Existing raster island/shore
shape provides the stable anchors. The missing water gap between those tips is
now an explicit narrow shallow polygon, approximately u=.32–.34, v=.074–.125.
Only that strip changes water access. Land-only beach material correction does
not fill the enclosing island polygon's existing water.

Mid-east: minimap white camera rectangles and overlapping terrain register the
complex around u=.53–.65, v=.33–.44. The upper grass floor and lower southern /
eastern tongue are separate connected shelves. Pale water around them contains
ground units. Two blue pockets remain impassable: the east waterfall receiving
pool and the inlet southwest of the connecting neck. The south-shore frame
makes the lower tongue's irregular outline particularly clear. Do not confuse
this with the previous lower-SE crossing near v=.7.

Three continuous cliff polylines delimit the upper west/south and lower-south
brows. Collision is stamped only on the corrected dry shelf side, not across
the outer shallow channel. Open northern neck and eastern lower approach are
kept outside those cliff runs. Ramp descriptors explain the intended joins;
exact widths/pitches are estimates and need matched-view acceptance.

The eastern waterfall has an explicit lip, foot and vertical interval. It is
render metadata only; its receiving pool is independently deep collision.
Player-built tower rows are not baked into natural walls.

## Integration contract

1. Define `TILE.SHALLOW` and `TILE_INFO[TILE.SHALLOW]` with `walk:true`,
   `build:false`. It must be a genuine wet tile, not PATH/SAND. The surface helper
   fails early if given a buildable tile or deep water.
2. In reconstruction generation, run `applyCastleIndexedHydroSurface(map)` after
   source classification and other non-overlapping surface corrections, before
   relief and founding-site fitting. The module records every owned surface
   cell in `referenceHydroSurface`, shallow cells in `referenceShallow`, and
   cliff cells in `referenceHydroCliff`.
3. Append `CASTLE_HYDRO_RELIEF` once to the shared relief list. Apply the common
   relief pass once, then `applyCastleIndexedHydroHeights(map)` to restore wet
   bed heights and explicit cliff tops. It grades only owned traversable cells;
   does not erode the blocked faces. Keep exact-count tests in sync or prefer
   unique registry IDs plus application checks.
4. Renderer: `referenceWaterY` is the water surface, not bed height. It is NaN
   outside these hydrology regions. `CASTLE_HYDRO_WATER` describes regions;
   `CASTLE_HYDRO_WATERFALLS` provides cascade lip/foot. The existing one global
   water plane at y=-.22 is insufficient for the raised river/fall presentation.
   Do not make shallow beds dry just to avoid adding the renderer treatment.
5. Use `CASTLE_HYDRO_CLIFFS` for continuous grass-topped brows instead of per-tile
   cone scatter. These polylines have real blocked shelf footprints. Render
   faces within them and don't occlude the neighboring valid shallow channel.
6. Ensure snapshots rebuild these deterministic masks, and bump the local study
   layout version for changed collision (not campaign saves). The island's
   previous founding site should now be reachable; fit dry plots only.

`CASTLE_HYDRO_ANCHORS` exports test/review points. Group09/10 boundary owner must
reconcile the eastern bank around u=.665 and southern approach around v=.44;
this module owns the river/waterfall, not their interior ravines or village.
Native parent/sibling progress relay was unavailable during this run, so this
file is the durable shared contract.

## Tests and limitations

`tests/castle-indexed-hydro.test.mjs` performs isolated integration: it registers
an in-process SHALLOW tile fixture without modifying source config, runs the
real source map, surface/relief compiler and Game actor movement. It checks:

- Hero shore → strip → island → shore, and actual starter troops both ways.
- Sideways walking into deep flank water is blocked.
- Shallower water is nonbuildable and its bed stays below its water surface.
- Upper/lower fortress floors remain raised, pool cells remain deep, and actual
  hero traverses eastern shallows → lower tongue → upper floor → north neck.
- Identical independent generation and snapshot/restore preserve tile/height/
  shallow arrays. Changed surface cells remain inside explicit source polygons.
- Passing PATH as the shallow tile fails instead of silently creating dry land.

This is not live-source integration, a finished renderer screenshot, or final
art-fidelity approval. Parent integration must capture matching source/game
views, test all newly offered founding sites and actual squad formation behavior,
and run the final combined build/check. Polygon vertices are still estimates;
waterwalk classification is high confidence at the filmed island strip and
occupied channel, while precise ramp endpoints are lower confidence. No new
resource quantities, spawn rules, teleport, bridge or event timing were added.
