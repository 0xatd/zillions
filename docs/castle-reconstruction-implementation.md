# Castle Defense terrain reconstruction — first local study

## Scope and present result

Alex requested the actual filmed terrain, correlated with the minimap, including
roughly twenty alternative founding pockets and both bases he played. This is
now a **runnable coarse terrain study**, not a finished faithful remake or a
verified census of the original bases. It is available in Custom Games as
**Castle Defense — Terrain Study**, solo only. Existing maps/world progression
are unchanged. No merge or deployment has been performed.

The study supports normal hero movement, choosing a reachable founding flag,
construction, economy, squads and saving/restoring. It deliberately has **no
enemy waves, original event triggers or rewards**: those locations/rules have
not been verified. The UI labels this as exploration, not an ordinary Iron Rain
battle. Existing maps remain the complete combat scenarios.

## Evidence registration

- Private downloaded clips: `clip-01`, `clip-02a/b/c`, `clip-03a/b`, and the
  dedicated `-base` clip. Source media stays outside the repository.
- Extracted/inspected 24 main-view/minimap contact-sheet samples from those six
  clips, plus the pulse composite and clean frame. This is **not** a claim that
  every frame of the 2h14m53s recording has been watched.
- A temporal median of **44 minimap samples**, five seconds apart in clip 01,
  removes transient camera rectangles, pings and units. Keeping only the clean
  single frame and filling its entire southeast camera rectangle would erase
  real terrain; that approach was replaced before this checkpoint.
- Source crop: `(313,820,190,238)` in the 1920x1080 clip. East is +x, south is +z.
  Preserve the visible 190:238 ratio in the engine's square 384-tile grid, with
  water outside the photographed extent. World scale is an adaptation, not a
  recovered Warcraft unit scale.
- `tools/terrain/register_castle_minimap.py` generates compact class rows in
  `src/castle-reference-raster.js`. It records source/frame hashes and permanent
  icon masks. Those hidden pixels are interpolated and explicitly uncertain.
- Color classes identify broad water, sandy ground, paths, grass, and likely
  natural barriers. They **do not prove exact collision, ramp width or height**.
  Confirmed cliff-backed regions around the two played bases retype existing
  blocked cells as rock; they do not add new barriers. Rock height is estimated.
- 23 manually registered pulse-center **candidates**, plus the two played-base
  anchors, are reconciled for overlapping fitted flags. The current result has
  24 viable study founding anchors, **not 24 proven original base sites**.
  Do not silently round that result to Alex's approximate twenty.

## Both played bases recovered

Additional original stills were retrieved through the already-authenticated
Drive browser, without asking Alex to reshare or change permissions:

| Recording time | Registration | Observation |
| --- | --- | --- |
| 08:20 / t500 | u≈0.64, v≈0.86 | Game 1 spawn near southern pool, fountain and rocky arch. This is not yet the built base. |
| 13:40 / t820 | u≈0.79, v≈0.96 | Game 1 built base in the southern sandy pocket: cliff-backed sides and northern approach. Camera reaches the south edge. |
| 32:10 / t1930 | u≈0.67, v≈0.73 | Game 2 played southeast ridge pocket, north of the desert. |
| 106:50 / t6410 | u≈0.08, v≈0.06 | Docks are in the **far northwest**. |
| 111:15 / t6675; 113:05 / t6785 | u≈0.64–0.65, v≈0.61–0.62 | Stone crossing is **immediately north of the southeast played base**, not proof of another distant castle. |

These camera-center registrations have low-resolution/perspective uncertainty.
A camera rectangle locates a view, not every object within it. The earlier prose
report's generic “second castle” interpretation is superseded by this map
correlation. `CASTLE_VIEWS` retains the observations separately from founding
candidates and game objects.

## Implementation boundaries

- Reserved ID `1000001` stays outside backend planet band `1..1000000`.
  `CUSTOM_LEVELS` is separate from `LEVELS`; appending to the latter would shift
  procedural galaxy identities. `balanceLevel` avoids million-level balance.
- `buildCastleReference` bypasses random terrain, site-pad flattening, war-road
  carving and automatic pocket connectors. **No arbitrary road is carved to
  make the study pass a connectivity test.**
- `castleStudyPlots` fits HQ/camp/economy/tower footprints onto existing buildable
  ground and reserves real walkable aprons. No source tile or height changes
  when founding. These are Zillions playtest buildings, not a reconstruction of
  original building ownership, income amounts or exact placement.
- All 24 anchors can be founded headlessly, with camps connected to the HQ apron
  after the offered buildings are constructed. 23 are in the southeast start's
  connected mainland; the northern island remains separated. Its crossing or
  transport mechanic is unresolved, so no speculative bridge was added.
- Host, invite and reward-ticket paths reject the local study. Custom battle
  isolation continues to preserve campaign saves and account progression.

## Verification and artifacts

Private local evidence root:
`/home/atd/.openclaw/workspace/outputs/zillions-castle-reference-20261128/`

- `registration/source-to-terrain.png`: source/engine overview with fitted flags.
- `registration/clip-*-survey.jpg`: main view beside the associated minimap.
- `registration/g1-start-0.png`, `g1-base-0.png`: both first-game source views.
- `playtest/terrain-{laptop,phone,landscape}.png`: real Three.js gameplay views.
- `playtest/maps-*.png`, `setup-*.png`: actual custom-map selection/setup.
- `tests/castle-reconstruction.test.mjs`: registry safety, unchanged source
  geometry through founding, actual movement/restore, no invented waves, and
  camp-apron connectivity for every fitted anchor.
- `scripts/castle-study-browser-check.mjs`: real menu/start interaction and
  rendered study checks; founding is a simulation fixture, not a pointer test.

Initial full unit run: 350/351 passed; a method-extraction test lacked the new
`levelById` dependency before its existing early return. Moving the local-study
check after that existing custom-room guard fixed it; targeted rerun passed.
Initial combined browser run passed laptop/phone, then the browser closed during
landscape capture. Isolated unchanged landscape rerun passed. This is not a
hardware performance or long-session stability claim.

Final full-check/build receipts are appended below once settled.

## Remaining reconstruction work

1. Refine low-resolution barrier types, openings and elevation by registering
   overlapping main-camera views, rather than treating color classes as exact
   geometry. The sampled map is a first spatial scaffold.
2. Reconcile pulse candidates across frames into the actual base census; identify
   additional sites hidden by edge clipping/permanent icons.
3. Establish the northern-island access and validate all original traversals.
4. Trace complete perimeters of both played bases and other visible pockets;
   replace broad classification bounds with measured entrance/outline evidence.
5. Trace overlapping views from the recovered full recording (inventory below)
   before claiming complete coverage; locate source spawns/events from actual
   observations, not minimap flashes or units already in combat.
6. Restore combat rules only when spawn/event placement is evidence-backed;
   original timers, economic values and hidden triggers are not known yet.

This study is reviewable progress, not completion of the authorized remake.

## Settled local verification

- Full `npm run check`: **exit 0**, including all prior script gates and **353/353
  unit tests** (`playtest/full-check-final.log`). The registry-coverage gate was
  updated to recognize isolated `CUSTOM_LEVELS` without changing campaign
  coverage or weakening its existing guarantees.
- Final UI-only follow-up removed the misleading ordinary battle banner/tutorial
  from the no-wave study and excluded the study from live-room selectors. After
  that follow-up: focused tests **10/10**, syntax check, real rendered study
  startup/live-room exclusion check, and final `vercel build --prod --yes`
  **exit 0** (`targeted-final.log`, `browser-southern-final.log`, `build-final.log`).
- Existing full custom-navigation journey: laptop, phone and landscape pass
  (`navigation-final.log`). Its persistent-character fixture now runs the
  production normalizer before taking its baseline; this fixes a race on the
  benign `firstHourGuideDismissed:false` default without allowing any roster,
  progression or hero-identity mutation through the assertion.
- Actual hero traversal verified from the southeast base to the southern played
  base, then north and southwest across mainland routes, without entering any
  blocked tile. Independent test also proves every constructed camp has a
  connected HQ apron. The northern island limitation remains explicit.
- Southern base capture `playtest/southern-final/terrain-laptop.png` uses actual
  Space-to-recenter and waits for camera convergence plus two completed renderer
  frames. The earlier capture was taken before camera convergence and is retained
  as an intermediate artifact, not the final visual evidence.
- Full recording access was subsequently recovered directly from the authenticated
  Drive browser; absence of connected remote nodes was not an access blocker.
  The complete 15-part recording is now local; see the coverage update below.

No source videos, original screenshots, login material or private Drive URLs are
included in runtime assets. The source-derived class matrix and frame hashes are
included for reproducibility. No production release verdict is implied.

## Full recording recovered and surveyed after the code checkpoint

All **15 encoded parts / 8092.758 seconds** of the source recording were retrieved
through the existing authenticated browser. They are 1280×720, 60fps and remain
private under `full/part*.mp4`; `full/sources.json` records hashes and media
metadata. No new sharing permissions or user login action were needed.

An automated keyframe pass extracted **8096 minimap samples**, using the 720p
crop `(208,546,128,160)`. A white-camera-box detector proposed 462 registrations.
Spatial/time binning selected **47 representative full-camera frames**, all
visually inspected in three contact sheets. This is frame sampling, **not a
claim to have watched all 2h14m53s continuously**. Four small marker rectangles
were rejected for terrain registration and three dense allied-marker views are
ambiguous. The other coordinates are still provisional camera centers, not
surveyed object coordinates.

The review confirms real pans beyond the previously downloaded short clips:

| Approximate source time | Region | Visible topology |
| --- | --- | --- |
| 14:37 | East-central | Grass lane bordered by forest. |
| 15:18 | Northern shore | Water, wooded shoreline and landward approach. |
| 26:47–26:50 | Northeast/north | Forest pockets and branching grass paths. |
| 28:35–29:14 | East-central through south | Wooded outcrops, clearing, crossing and southern lake. |
| 38:15–38:25 | Southwest-central | Water crossing, rocky barrier, winding wooded routes. |
| 65:27–66:10 | West-central | Looping paths, cliff-backed grass pocket and forest corridor. |
| 104:14–106:30 | Far west/northwest | Woodland route, rocky outcrop and stone-sided opening. |

`docs/reviews/castle-full-video-observations-20261128.json` preserves every sampled
registration, review status and observation. Full frames/contact sheets remain
in `full/views/`, while raw detector proposals remain in
`full/camera-registrations.json`. Automated candidates are not accepted terrain
polygons. These views expand the evidence for the next outline/entrance pass;
the shipped local study still uses the documented coarse minimap scaffold.

The inventory also shows combat and a glowing eastern pool/structure, but neither
proves an enemy spawn origin, event trigger, resource value or timer. Those rules
remain unimplemented rather than guessed. Full video availability removes the
previous source-access gap; **precise reconstruction remains unfinished**.

## Registered elevation pass

`src/castle-reference-relief.js` now layers **eight observed relative-relief
features** onto the source raster, using the engine's existing terrace mesh and
cliff-face rendering. This replaces the entirely flat traversable ground in the
first study; it is not procedural hill noise.

| Source seconds | Feature implemented | Evidence / uncertainty |
| --- | --- | --- |
| 820 | Southern played-base shelf and taller east wall | Main view shows the sandy founding floor above lower west terrain and a higher east cliff. Horizontal patch bounds estimated within the edge-clipped camera footprint. |
| 1930 / 3997.9 | Southeast base floor and stepped northern spine | Clearly visible grass-topped rock ledges with a lower lane south/east. Individual original cliff steps are not yet measured. |
| 3960.9 | West-central raised clearing and rocky southern rim | Cliff-backed clearing, lower southern margin, northern approach. Approximate polygon registration. |
| 5347.9 | Sunken crossing channel and raised banks | Dark recessed channel below a rock arch/bridge, wooded banks above. Ground lowered without changing existing material/access; whether the dark floor is water remains unresolved. No invented walkable bridge. |

Heights are **relative art-unit estimates**, not recovered Warcraft height data.
Only already-impassable forest/rock cells inside observed ridge patches become
rock faces. Existing walkable cells remain walkable. A deterministic minimum
height envelope grades the edges of walkable shelves to at most 0.22 world units
per tile; these are safe provisional approaches, **not claimed exact source ramp
positions or pitches**. Unobserved terrain stays at its original study height.
The rendered rock terrace tops/skirts use existing renderer support; there are
no new global engine height or movement rules.

The targeted regression checks verify distinct walkable elevation, tall blocked
cliffs, no abrupt vertical step between adjacent walkable tiles, construction
preserving relief, and deterministic save/restore. Existing end-to-end hero
traversals across the played-base regions still pass. Source/perimeter precision
and original bridge traversal remain open reconstruction work.

Elevation-pass receipts: full unit run **355/355 passed**; final focused study
suite **8/8 passed**, plus **2/2** final assertions after adding an explicit
nonempty-geometry check for every feature. Local production build passed after
the final relief change. Existing `cliff-check` and `map-check` passed. Browser
runs for both played bases and phone passed; wide laptop capture completed its
assertions and saved the screenshot but its process ended with signal 143 during
cleanup, so that run is not counted as a clean process exit. No hardware
performance or long-session stability claim is made.

New private artifacts: `registration/relief-source-comparison.png`,
`registration/relief-overview.png`, `registration/relief-grid.json`, and
`playtest/relief-{se,south,wide,phone}/`. The side-by-side source/render comparison
shows relative raised-ground/cliff treatment, not camera-identical reprojection.
The overview explicitly shows which local regions received new relief; the rest
of the map has **not** silently been certified as flat.

## Detail batch 2 — additional pocket boundaries and approaches

Seven further relief features are implemented, bringing the local total to
**15 features**, not 15 certified bases. These remain bounded source-view
registrations rather than a completed whole-map height model:

| Source time | New geometry | Visible approach/resource evidence |
| --- | --- | --- |
| 1609.6 / 26:49.6 | Northern plot shelf and western rock edge | Fenced plot above the recessed western side. East/south ground remains open. Plot function and income value are unverified. |
| 876.6 / 14:36.6 | Eastern plot clearing and northern rocky/tree rim | Plot outlines within a grass clearing; winding lower lane wraps south/east. Fog obscures the exact rear perimeter. |
| 2300.9 / 38:20.9 | Southwest-central rocky/tree outcrop | Fenced plots sit southeast of the raised outcrop. The surrounding clearing stays low; no unsupported plateau is added. |
| 6390 / 106:30 | Northwest recessed channel and eastern bank | Hero beside eastern tree line, open grass to south/east. Pale recessed surface is not confidently classified as water. |

Confidence: visible relative relief **medium**; horizontal polygon bounds
**low-to-medium**, because camera footprint projection is approximate; absolute
height and graded slope are **adaptation estimates**. The unchanged source
walkability raster remains authoritative. These patches cannot certify exact
ramps or opening widths. No resource mechanics, claims of ownership, original
income values or neutral-building rules were added.

Rejected observation: t1606.6 shows a northeast tree-covered spine, but its
provisional projected polygon contains no corresponding blocked raster cells.
It was **not implemented** and no wall was forced into the open ground. Resolve
that camera/perspective registration before changing topology there. This
explicit rejection also prevents calling all inspected views implemented.

The traversal regression now travels from the southern played base through
northern P02/P03, eastern P08, western P13 and southwest P21. All founding plots
continue to fit without terrain flattening. The per-cell source-access assertion
checks every opening and blocked cell, not only selected successful routes.

## Combined quadrant integration — 2026-11-28

The live terrain generator now imports all four quadrant modules. The registry
contains 34 unique relief records: 15 earlier forms, nine NE, six NW, two SE and
two SW. Every polygon passes through the same relief and walkable-grade pass.
The NW Waygate surface correction runs before elevation and founding-site fitting;
it corrects the filmed dry platform rather than treating its dark minimap icon
as a lake. All other raster walkability remains authoritative. Quadrant resource
and event observations remain metadata, not invented economy/spawn rules.

The integration updates the source-access invariant only for explicitly tagged
water-to-grass Waygate cells. It still checks every other raster opening and
barrier. Combined tests exercise actual hero travel across quadrant boundaries,
every founding site's buildable plots and camp exits, and deterministic restore.

Runtime ownership: `castle-reference.js` composes raster, surface corrections and
site fitting; `castle-reference-relief.js` composes independent quadrant records;
`castle-detail-{ne,nw,se,sw}.js` owns source-derived data. No shared renderer,
existing campaign layout, multiplayer or server authority changes are made.

Visual fidelity remains incomplete: all numerical heights and polygon bounds are
estimates. Several founding pockets, exact ramp widths, northern island access,
resource values and trigger rules remain unsurveyed. Integration is not evidence
that every original base has been reconstructed.

Combined integration verification so far:

- All-four-quadrant focused regression: **12/12 passed**. This covers every
  founding location, camp connectivity, cross-map actual hero movement,
  every source-cell access invariant and deterministic restored heights.
- Local `vercel build --prod --yes`: **exit 0**, after SW integration.
- Live-source laptop review: eight camera positions, **exit 0**, no page errors.
  Final SW additions have separate laptop captures; the first eight-camera run
  loaded before the SW import and is not misrepresented as SW visual evidence.
- All-four-quadrant landscape-phone review: ten camera positions, **exit 0**,
  no page errors. Normal fog retained. Review hero/camera relocation is a visual
  fixture, not movement proof; the independent test uses actual movement.
- Broad rock faces and gaps are readable, including the corrected dry Waygate
  platform. Crowns remain coarse and less wooded than the source. Hero/HUD fit
  the landscape viewport. This is not final art-fidelity approval.

Evidence: `playtest/quadrants-laptop/`, `playtest/quadrants-phone/`,
`playtest/quadrants-sw-laptop/` and `playtest/quadrant-integration/` under the
private reference output root. Reproduce with
`scripts/castle-quadrants-browser.mjs`; `QA_PHONE=1` selects landscape phone,
`QA_SCENES` optionally selects comma-separated registered views.

Final combined gate: **`npm run check` exit 0, 359/359 unit tests passed**,
including the existing map, cliff, deterministic simulation and campaign
playthrough checks. Final SW laptop two-camera review also exited 0; both
captures were inspected. Narrow changed-file whitespace/syntax checks passed.
Nothing pushed, merged or deployed. Private logs are retained in
`playtest/quadrant-integration/`.
