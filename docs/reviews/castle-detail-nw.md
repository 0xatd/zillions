# Northwest terrain detail — 2026-11-28

## Scope

NW means normalized `u < 0.5, v < 0.5`, east right and south down. This batch
adds six relief forms and one source-backed surface correction in `src/castle-detail-nw.js`. It does not claim a complete
NW base census, exact collision reconstruction or original Warcraft heights.
It preserves the already-authored western clearing/drop and northwest channel/
east bank in `castle-reference-relief.js` rather than duplicating them.

The source review inspected six existing full-camera frames plus 57 additional
sampled frames across these pan sequences: 15:05–15:31, 26:49–26:54,
65:18–66:13 and 104:08–107:08. Contact sheets and selected full frames are under
the private evidence root, `full/nw-review/`. This is sampled inspection, not
continuous viewing of the full video. Many intervening samples show combat
back at the southeast base; those are not NW geometry evidence.

## Implemented forms

| ID | Recording seconds | Visible source form | Adaptation |
| --- | ---: | --- | --- |
| `nw-coastal-bluff` | 917.571; corroborated 1614.571 | Tree-topped rock spur south of shoreline route | Existing forest barriers become a 2.7-unit ridge |
| `nw-channel-west-spur` | 925.571 | Narrow, steep-sided north/south rock finger west of recessed channel | Existing barriers become a 3.1-unit ridge |
| `nw-coast-approach-west-wall` | 6393.463 | Stepped wooded cliff west of northbound route | 2.85-unit ridge on existing barriers |
| `nw-coast-approach-east-wall` | 6393.463 | Taller stepped rock masses on the other side of that route | 3.2-unit ridge on existing barriers |
| `nw-waygate-platform` | 3967.921 | Tree-enclosed platform with north and south/southeast openings | Graded 1.05-unit shelf, openings preserved |
| `nw-waygate-west-drop` | 3967.921 | Dark rock outer edge west/southwest of the platform | 2.6-unit ridge on existing barriers |

Horizontal polygons are estimates from each main-camera view and its minimap
camera rectangle, with broad minimap terrain used as the constraint. Perspective,
fog and screen-space vertical displacement prevent an exact object-coordinate
transfer. The narrow retyping rule avoids inventing closures from those uncertain
bounds. Relative cliff/shelf relationships have medium confidence; exact bounds
have low-to-medium confidence; all numerical heights are adaptation estimates.

## Corrected minimap classification

The first in-game capture exposed a false lake at the West Waygate: the dark
minimap landmark icon had been classified as water. The full-camera frame at
3967.921 clearly shows a dry grassy platform. `applyCastleNwSurfaceCorrections`
converts only water-classified cells inside that visible platform polygon to
grass. It leaves existing forest/rock boundaries and all outside water intact.
This creates 131 newly traversable dry-ground cells; it is an intentional
source correction, not a simulation-equivalent cosmetic edit.

## Landmarks and resource observations

`CASTLE_NW_OBSERVATIONS` records evidence, not gameplay behavior:

- The label **West Waygate** is legible at 3967.921. Its pairing, travel rules and
  cooldown are unverified. No teleport mechanic or new base flag was created.
- The dock buildings and shallow coast are visible at 6403.463. Combat at this
  location does not prove it is an enemy spawn. No bridge or island access added.
- Fenced plots south of the western clearing appear at 3960.921. Their resource
  type, income and original building footprints remain unverified.
- Fenced plots at the far-west edge appear at 6373.463 beside branching open
  paths. No raised base or enclosing cliff was invented for this flat view.
- The tooltip at 3952.921 says **Gold Medallion** (an inventory item), not a
  gold-producing terrain feature. It was deliberately excluded from resource
  geometry and income inference.

The northern island and the inner-NW candidate pockets around P02/P05 are not
fully surveyed by this batch. Do not claim their individual entrances, resource
values or elevations have all been recovered.

## Integration

Call `applyCastleNwSurfaceCorrections(map)` from `castle-reference.js` after the
raster classification loop and **before** relief application and site fitting.
Then import `CASTLE_NW_RELIEF` and append its six unique descriptors to
`CASTLE_RELIEF` **before map generation**. Keep the existing `applyCastleRelief`
rules: ridge retyping only on blocked cells, existing openings unmodified, and
graded adjacent walkable cells. No quadrant boundary crossing is introduced.
`CASTLE_NW_OBSERVATIONS` is reference metadata; do not turn it into spawn/resource
simulation data automatically.

The dedicated test temporarily appends the data when it has not yet been wired
into the shared registry. It also works after integration and does not depend on
a fixed combined feature count. Parent owns shared registry/test-count changes.

## Verification

`node --test tests/castle-detail-nw.test.mjs`: **2/2 passed** before integration.

- All six descriptors intersect terrain. Tagged cells respectively:
  16, 38, 45, 115, 223 and 75 in the 384-tile study.
- 538 heights changed; 289 existing barriers retyped and 131 false-water cells
  corrected to grass. No existing opening closes; existing founding ground
  remains buildable.
- All adjacent walkable height differences remain below 0.221 units.
- Actual hero movement southeast → P09 → waygate approach → P02 passes without
  entering blocked cells; snapshot restore reproduces heights and tile classes.

Browser preview uses request interception to integrate the NW exports without
editing shared source. The two rendered captures (`full/nw-review/render-waygate.png`
and `render-coast-approach.png`) use a relocated review hero and normal fog,
not a claim of traversal from the screenshot. The independent movement test
above exercises actual pathing. Preview script is saved beside the captures. Both captures were visually
reviewed; there were no browser page errors. The corrected platform is dry
grass instead of the false lake. Natural rock crowns remain coarse rather
than matching every Warcraft silhouette.

Update the old all-cells-equal-to-raster test to admit only the explicit
`referenceNwSurface` corrections; otherwise it incorrectly rejects the repaired
false lake. Keep all other source-access invariants.

No shared runtime files or LFS assets were changed by this worker. Production
build and combined screenshot acceptance belong to parent integration, not this
data-only verification. Nothing pushed, merged or deployed.
