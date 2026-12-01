# Terrain survey — private reference to original Zillions landscape

Base revision ea4dd68. The Terrain Study is still an approximation, not recovered
editor coordinates. Generated art and tile masks are original; media remains
outside the repository. No enemy rules or tower placements are supplied by this
terrain patch.

## Observations and changes

| Area | Source actually sampled | Changed / deliberately not inferred |
| --- | --- | --- |
| North bay | Drive clips 09 (source start 02:23:45), 10 (02:26:30); frames in first 48 s at 4-second spacing, plus screenshot group 05 | Both tower passes show open south beach, wooded back-right and irregular rock-lined, pale water mouth. Replaced raster pixel steps and false land islets with a registered oval, graded curved shallow strip and blocked dense-tree core on the island; dry approaches remain on both sides of the trees. Two instanced original bent palm/frond meshes provide the grove. The southeast grass islet was a false minimap shape. Matching exact water depth, tree count and sub-tile shoreline remains unverified. No tower rows or hut obstacle built. |
| Mid-east fortress | Clip 04 +10 s (source 01:08:10); clips 04/05 sample cues; overview02/west-angle03/shore04 | The waterfall discharges from a rock shelf into a distinct pool with trees along its right bank. Previously **the lip floated over walkable shallows**. Every sample across the lip now rests on a 2-unit blocked rock headwall; foot lies in impassable water. Dry southern apron, adjacent evergreen strip and outer channel are distinct. Curved animated streams and impact froth replace the flat white rectangle. No inferred access behind the cataract. |
| South-central start | Clip 03; group 01 stills pocket01 and inn-complete02, overlapping grass breaks around a small fir stand | A narrow grass fork wraps the retained clump and connects back to the original clearing, instead of the minimap's single west tree mass. The main HQ pocket remains dry and open. Hidden widths, individual trees and the exact stream bed remain estimates. |
| Other sampled regions | All 41 indexed clips decoded to private cue sheets at eight-second spacing, overview selected cues at +0/+16/+32 s where available. This is sparse footage inspection, **not** 41 continuous viewings; blanks on short clips are not evidence. Clips 11–14 show stepped green rock lips with conifer margins; clips 06–08 show the west settlement and paths; clips 20–22 show small wooded landings. | Shared Terrain Study-only art: darker mixed conifer stands, fractured moss-capped rim coloration, occasional low capstones on already blocked brows, subtler meadow/soil variation and shoreline depth/foam. Confirmed photographic land and path labels govern ground wear: **unused founding markers no longer create circular dirt clearings**. No new blind valley/spawn is created from a colored minimap pixel. |
| Far NW skull house & far SE desert/pit | Index distinguishes these from NW inland shrine, northwest ship landing and earlier played southern desert pocket. The supplied cue sheets did not yield verified ground-level footage of both exact targets. | Original uncertain masks retained. Do not call the skull an exact spawn, recast the first southern base as the far-SE pit, or claim these are fully surveyed. A high-resolution editor export or additional camera tour resolving those locations is still valuable. |

Horizontal coordinates are registered estimates within the supplied camera
footprints; numerical heights, plant species and material palette are Zillions
adaptations. Collision changes are intentionally scoped to the registered island,
falls and south-start strips. The terrain case still offers 26 **fitted**, not 26
proven original, founding sites on this branch. Gameplay save compatibility must
advance the study layout version in integration; existing non-study saves stay valid.

## Review and evidence

Private evidence: `outputs/zillions-ccd-terrain-20261130/` (cue sheets,
waterfall source still, baseline and revised live laptop/phone camera captures).
Both generations use the real Custom Games route, same requested camera and
normal fog; test-only teleport to nearest legal location does not demonstrate
walking. Movement/restore and real footprint fitting are exercised independently
in the simulation tests. Shot times, unit positions and lighting are not locked
to a single clock tick. The source and game use different projections; these
are not pixel-exact overlays.

Focused regressions assert the headwall and foot along 33 samples, island grove
and eastern offshore correction, flooded/not-buildable strip, grass channels
around the south-start fir clump, and absence of invented dirt pads. Existing
hero/squad crossing, combined lane, snapshot, plot, cliff-shell tests are kept.
No publish, production acceptance or exact-match claim.
