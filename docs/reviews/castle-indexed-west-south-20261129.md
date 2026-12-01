# Indexed western/southern reconstruction

## Delivered ownership

`src/castle-indexed-west-south.js` is an independent descriptor/correction layer.
It adds fourteen relief records, three explicit cliff-face footprints, four
source road-clearance traces, two source-confirmed open-interior corrections,
one played-site anchor, and five landmark groups. It does not silently
wire itself into the shared runtime. No shared renderer/config/game files were
edited by this worker. Other workers' geometry and dirty LFS assets are intact.

The existing unpublished `src/castle-sw-pond.js` and its tests were recovered,
read and exercised without modification. Their three checks pass: raised
pond/annex/waterfront floors with preserved water, real founding/building and
hero traversal through the entrances, deterministic restored terrain, and
study-only layout-version rejection. This validates that local pending layer,
not a release of it or the complete original SW map.

## Source registration

All source originals are in the private indexed evidence directory. Reviewed
groups 01/03/04/06 as contact sheets and the following at full resolution:

| Source | Registration | Implemented relationship |
| --- | --- | --- |
| `ccd-south-central-start-stream-towers-05_10-14-59.png` | camera rectangle approximately u .344–.516, v .617–.689 | Irregular low grass floor, tree-lined eastern ditch, no circular raised fort |
| `ccd-midwest-grass-field-towers-08_12-02-40.png` | u .237–.395, v .340–.411 | Broad mill terrace above the low western loop road; two distinct western cliff sections and an open middle entrance |
| `ccd-midwest-wooden-settlement-07_12-02-39.png` | u .224–.396, v .315–.391 | Separate settlement north of the terrace, with continuous stepped tree/rock partition and mill pockets below |
| `ccd-west-edge-stone-gates-01_12-21-17.png` | u .010–.200, v .340–.410 | Raised western bank beside lower through-street; two open structural gate groups, not a water crossing |
| `ccd-west-edge-gunship-huts-04_12-21-36.png` | adjacent southward pan along west map edge | Linear settlement and winding street; no western map-edge approach |
| `ccd-enemy-spawn-northwest-inland-shrine-01_13-03-13.png` | u .079–.242, v .165–.233 | Shrine clearing, wooded north bank, east exit to branching road |

The rectangle extents are manual minimap reads. Main-camera ground points are
placed within those footprints and reconciled against adjoining views. They
are not exact inverse projections: perspective and vertical silhouette shift
still leave low-to-medium horizontal confidence. Relative terrace/road height
relationships are clearer than exact vertex positions. Numerical heights are
Zillions art units, not recovered Warcraft values.

No player tower grid was converted into a permanent obstacle. Fenced mill
plots are source landmarks, not new resource payouts or fence collision.
The index calls the NW shrine an enemy camp; this quiet still does not show
unit creation, so this module does not create spawn schedules or enemies.

## Integration contract

1. Import `applyCastleIndexedWestSouth` into `castle-reference.js`.
2. Call it after existing NW/SW surface corrections, **before**
   `applyCastleRelief(map)` and founding-site fitting.
3. Import and append `CASTLE_INDEXED_WEST_SOUTH_RELIEF` **once**, after prior
   relief records. Use the common grading pass, not a separate post-mesh pass.
4. Preserve the recovered SW pond module/imports and its pending shared
   layout-version change. When combined collision settles, advance the study
   layout version appropriately; do not alter ordinary campaign save versions.
5. Shared source-access checks must admit only new tagged face/route cells:
   `referenceIndexedWestFace`, `referenceIndexedWestRoute`, and
   `referenceIndexedWestClearing`. Keep every other
   existing source-access assertion. Never broadly waive the raster invariant.
6. Append `CASTLE_INDEXED_WEST_SOUTH_SITES` to the candidate anchors before
   normal fitting/deduplication. The south-central played anchor fits a 7×7 HQ
   within two tiles of its registered center without flattening.
7. Render `CASTLE_INDEXED_WEST_SOUTH_LANDMARKS` or
   `map.referenceWestSouthLandmarks` with the futuristic kit. They describe
   scale/position and open passages; they are **not rendered structures yet**.
   Fit all supports to valid blocked ground and keep the registered streets
   clear. The gate complex must not be replaced with cliff scenery.

Explicit faces repair otherwise-green minimap ground only where the source
shows a continuous cliff. The two western terrace lips leave a gap between
v .380 and .388. Registered road traces reopen only raster forest or this
layer's own face cells, never source water or unrelated mountains. Other ridge
records affect existing barriers only. The south-central ditch keeps the
raster's access classification: a blue-looking line alone is not sufficient
proof of a walkable ford.

## Behavioral verification

`node --test tests/castle-indexed-west-south.test.mjs tests/castle-sw-pond.test.mjs`
passes **7/7** across the current indexed suite (4/4) and unchanged recovered
SW suite (3/3) in the isolated module preview.

- Fourteen records all affect real terrain. Against the current pending SW
  baseline, 2,723 height cells change; 313 cells open along registered roads/interiors,
  44 formerly walkable cells become cliff faces. Thus this is a real layout
  correction, **not** a cosmetic-equivalent change.
- All source water is preserved. Every new blocked/open cell must be in its
  explicit face/road mask. Every old founding center remains buildable.
- The mill floor stands above the western low loop. The cliff lip is blocked
  and the middle ramp gap remains open. Adjacent walkable heights are graded.
- Actual hero movement reaches the mill terrace, descends through its middle
  gap to the low loop, reaches the western street/gate approach, and continues
  to the shrine exit without entering blocked tiles. Restored tile/height and
  correction masks are identical.
- Four production soldier units in guard stance enter the mill terrace from
  the low road without crossing either blocked cliff lip. This exercises the
  real friendly pathing code, not only a flood fill.

## Visual preview and remaining work

`scripts/castle-indexed-west-south-browser.mjs` previews the module with browser
response overrides. It does not edit shared source while other agents work.
The preview keeps normal fog and captures six regions after completed frames;
hero relocation is a review fixture, not a claim of traversing from screenshot
to screenshot. The independent movement tests cover traversal.

The initial six-camera preview passed with no browser page errors. Its first
capture revealed the founding tooltip obscuring terrain, so the final run
founds at the existing SE site before moving the review camera. Preview output
is private under `outputs/zillions-ccd-indexed-20261129/west-south-final/`.

The current generic renderer still lacks the authored settlement/gate landmark
meshes and continuous grass-topped shelf finish required by the approved plan.
Those belong to integration/rendering Agent4. Do not claim that metadata alone
has reproduced the village or gunship gate complex. Exact source ramp widths,
precise field polygons and source-equivalent cliff silhouettes remain estimates.
The final six-region preview plus the two-camera clearing follow-up both exited
0, with no page errors. Every final image was visually inspected. Review caught
that elevation-only shelves left forest inside the clearly photographed
south-central floor and shrine center; the two narrow forest-to-grass interior
corrections fix that rather than claiming a shelf alone recovered usable ground.
Older coarse rock boundaries outside these inset clearings still need the
combined visual pass, particularly beside the south-central ditch.

Combined all-agent production build, full-suite checks, mobile captures and
source/game visual acceptance remain the integration owner's gate. Nothing
pushed, merged or deployed.
