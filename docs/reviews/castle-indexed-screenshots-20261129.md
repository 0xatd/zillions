# Direct visual inspection notes

## 01 South-central (6/6 images inspected)
Irregular broad grass clearing with continuous tree margins; low stream/ditch channels weave through the forest fingers, including a narrow north/south strip on the right of stream-towers05. Ground is not a round fortress pad. House/hut plus newly built Inn/Bank and towers must not be interpreted as immutable cliffs. Northwestern/left approaches branch between tree masses; exact shore walkability not proved by stills alone.

## 02 Mid-east river fortress (4/4 inspected, overview full-resolution)
Critical discrepancy from flat water raster: irregular grass shelves sit above a winding pale/turquoise bed occupied by fighting ground units. A tall waterfall on right descends to a distinctly deeper dark-blue lower pool. The overview has a broad upper platform and narrower lower tongue/second defended shelf; cliffs are continuous grassy brows, not disconnected conical crags. Shore04 shows the southern tip and pale surrounding approach channel. Towers hide part of the floor but do not define natural boundaries. Separate walkable shallows, impassable deeper pools and waterfall vertical transitions. Do not blanket-mark river blue as water collision.

## 03 Mid-west (13/13 inspected; settlement07 and grass-field08 full-resolution)
Broad grassy terrace with stepped rock edge down to the left dirt lane. Fenced mill plots lie on the terrace; a timber settlement and cobbled road lie behind a tree/rock partition. Right-hand forest fingers contain winding lower paths/ditch, not a uniform solid forest block. Several combat frames are near duplicates; they corroborate frontage, not additional sites. Fence placement alone is not collision evidence.

## 04 West edge (8/8 inspected)
Linear settlement along the hard west map edge; winding dirt street connects huts to a separate stone-gate/ruin complex and timber buildings. Blue-capped columns, large arches and open passages are visible. This should be a distinct structural landmark, not misidentified as an east/central water crossing or random cliff. Precise arch collision/ownership needs clip7/8 corroboration. No enemies can approach through the map void; east/northeast road clearance matters.

## 05 North island (12/12 inspected; open-water-rocks02 full-resolution)
The narrow shallow-water crossing is DIRECTLY visible: pale north/south submerged strip from the south shore to island entrance, deep-blue water on both sides. Hero/units are on the strip. Palm/rock clusters flank the island mouth; two player tower clusters guard it. Island interior is a broad low sandy/grey oval with a hut and dense palms on the north/back; do not turn all bay water walkable or invent a bridge. The minimap rectangle shifts with each shot and must register object positions, not merely camera centers.

## 06–08 Enemy camp frames (3/3 inspected)
NW: circular shrine in small tree-enclosed clearing near branching road and western water. Center: recessed dirt camp with a continuous tiered eastern grass-topped rock wall; attackers visible. NE: elongated clearing flanked by rock/tree strips and a separate low enclosed plot to the right. These images establish geometry/landmarks and present combat, not exact spawn timing or complete lane graphs. The index labels these spawn camps; retain that provenance rather than claiming a still shows unit creation.

## 09 Center-north (17/17 inspected; ravine-lane04 full-resolution)
Major missing form: a deep, narrow, tree-lined vertical cleft separates broad built grass floor on the left from a higher stepped approach/camp on the right. The cliff faces have grass-topped shelves and continuous walls, not isolated spires. The base has branching dirt routes, a southern water-facing cliff and small cove, and a northern wooded approach. Combat/tower-funnel views clarify which side routes stay open. Player tower rows hide interior; do not bake them into terrain collision.

## 10 Eastern complex (19/19 inspected; east-approach07 full-resolution)
Connected multi-level landscape, not a single round pad: upper defended shelf, central inset fenced plot bounded by cliff, lower open grass road eastward, timber-house village, broad eastern clearing dotted with objects, and a tree-lined ditch along far-right route. Visible stone bridge/arched crossing joins raised sides on the left of approach07; needs clip13/14 to classify permanent versus built, but not to erase its visible footprint. A lower east route wraps around the separate inset pocket and tree mass. Ground-floor reserve areas and slope hierarchy matter more than copying tower grids.

## Review completeness
All82 originals inspected via numbered contact sheets at720px/image plus full-resolution critical views listed above. This is an image review, not an exact polygon survey, and not a claim to have watched the41clips. All originals are local with SHA256manifest. The index texts were read separately. Fog, effects, tower density and perspective still limit exact boundaries.

## Evidence-grounded four-agent implementation plan

This supersedes a generic NE/NW/SE/SW split: several of the largest defects are
continuous river/ravine systems crossing quadrant boundaries. Run agents1–3
concurrently in independent data modules, then agent4 with exclusive ownership
of shared integration/rendering. Parent owns review and starts the fourth on the
first released slot; do not rely on a saved queue note as a continuation.

### Agent1 — Water, island approach and mid-east fortress

Sources: all group05 images, group02 images, clips04/05/09/10.
Deliver: registered island footprint and shallow entrance strip; explicit deep
water exclusion; mid-east broad upper peninsula/lower tongue; river shallows,
waterfall step and lower deep pool. Keep shore/relief/collision as one coherent
plan. Export source-tagged shallow masks, shelves, cliffs and water levels in
`src/castle-indexed-hydro.js`; no edits to shared renderer/config.
Acceptance: hero and squad walk shore→strip→island; cannot shortcut through deep
water; same for confirmed mid-east shallow approaches; founding ground stays
dry/buildable; source/game comparison from island mouth and fortress overview.
Needs renderer support request to agent4 rather than hacking water into dry path.

### Agent2 — Western and southern base interiors/settlements

Sources: groups01/03/04/06, earlier six high-resolution SW screenshots, clips02,
03/06/07/08/20 and earlier SW pans.
Deliver: irregular south-central start and its forest/ditch margins; mid-west
stepped terrace, lower loop road, mill pockets and timber settlement; west-edge
linear gunship village/gate passage footprint; NW shrine clearing. Complete and
verify the existing uncommitted SW pond/annex/terrace work rather than replacing
it. Export new west/south data and landmark metadata independently. No guessed
resource quantities, teleport logic or permanent player tower rows.
Acceptance: traversable old and new base entrances, preserved low road between
SW terrace and separate outcrop, founding/buildable interior, distinct sites
rather than conflated screenshot clusters.

### Agent3 — Center-north/east ravines and connected approaches

Sources: groups07/08/09/10; clips11–14/21/22.
Deliver: continuous deep cleft/grass-topped cliff boundaries at center-north,
base floor/ravine frontage/cove; eastern upper shelf, inset plot, lower east lane,
village and raised crossing footprint. Register central/NE camp geometry as
landmarks, not an invented spawn system. Export independent east/north landform
and connection descriptors. Hydrology-side boundary is shared with agent1 and
agreed as anchors before edits; no overlapping ownership of waterfall/river.
Acceptance: no path straight across a cliff; the actual ramps/bridge approaches
remain connected; separate raised pockets and lower routes remain readable;
neighboring base entrances and old movement paths still work.

### Agent4 — Integration, terrain rendering and independent comparison

Exclusive owner of shared terrain composition, tile/collision representation,
height transitions, water/shore rendering, scene landmarks and common tests.
Integrate the three authored descriptor layers once; replace unbounded averaging
where it blurs a required cliff into a walkable slope. Render continuous rock
faces with grassy tops, not a field of disconnected mountain cones. Preserve
futuristic Zillions art instead of copying Warcraft models. Confirm landmark
footprints/scale without turning every source building or tower into scenery.
Run meaningful actual hero/squad traversal, founding/building constraints,
deep-water exclusion, cliff non-crossing and deterministic restore. Then full
checks, local production build, and matching-camera laptop/mobile screenshots
for each changed connected area. A passing build is not a visual-match verdict.

### Shared contract / stopping criteria

Before mesh edits, establish normalized minimap anchors and region connections;
attach source filename/time and confidence to each boundary. Each agent returns
implemented/uncertain/rejected feature ledger, source/game screenshots and tests.
No invented base census, offscreen trigger schedule, mining model or precise
height claim. No merge/deploy. Do not request more images for already-covered
island, center-north or eastern complex. In this82-image set the far-NW skull
house and far-SE desert/pit remain absent at ground level, but check older
recordings before asking Alex for more.

### Existing dirty work to preserve

Inspection found unpublished SW correction work from the failed worker:
`src/castle-sw-pond.js`, `tests/castle-sw-pond.test.mjs`, and shared changes in
`castle-reference.js`, `castle-reference-relief.js`, `config.js`, `game.js`, and
`tests/castle-reconstruction.test.mjs`. The SW module includes five rock faces,
nine relief records plus those faces, and two route corrections. This review
has not validated it. Do not report it absent, validated or completed merely
because the worker failed; recover and review it before integration.
