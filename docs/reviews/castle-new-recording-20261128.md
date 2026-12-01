# New November 28 recording and screenshots — review

## Source and coverage

Reviewed the newly supplied `Recording - Nov 28 2026` folder and its `screenshots`
child through the existing authenticated browser. Downloaded all **seven MP4
parts, six original PNG screenshots, and README**. Private source root:
`/home/atd/.openclaw/workspace/outputs/zillions-castle-reference-new-20261128/`.
`manifest.json` records SHA-256, sizes and probed durations. No source imagery or
private links are packaged into the game.

The README describes a 1:12:05.80 recording. The individually rounded media
probes total about 1:12:05.82. Parts 1–6 are nominally twelve minutes; part7 is a
short tail. At the 30-second sampling cadence, gameplay ends between 63:30 and
64:00; the remaining samples through72:00 show the desktop, not extra terrain.

Visually reviewed **all six screenshots**, all **145 frames sampled every thirty
seconds** in seven contact sheets, and **25 additional ten-second samples from
2:50–6:50**, with focused full-resolution inspection of screenshots and event/
terrain frames. The sample sets overlap at nine timestamps. This is a systematic
sampled visual review, **not continuous viewing or audio transcription**. Short
pans between samples can still be missed. Times below are recording offsets,
not the in-game Time Elapsed counter; part boundaries can differ by fractions of
a second from the nominal twelve-minute offsets.

## Most important result: another played base, not a repeat of the two old bases

This recording establishes a **southwestern, pond-backed played base** near the
western side of the map. It is distinct from the older southeast ridge and
southern desert bases. A substantial amount of the new footage revisits this
base as it develops; it is not seventy-two minutes of new whole-map survey.

The six screenshots are especially useful because their original resolution is
higher than the encoded video:

| Screenshot suffix / game clock | Visible evidence | Consequence for current study |
| --- | --- | --- |
| `08-16-52`, 4:04 | Three small income buildings in a grassy pocket, west/south rocky rim, irregular north/east terrain and an open approach | Trace this income annex separately from the main base; do not assume a circular pad |
| `08-17-09`, 4:22 | Broad raised grassy base floor, rock/tree margins, narrow passage through the northwest/west edge; low surrounding dirt routes | SW needs an actual shelf and entrance registration, not just isolated decorative crags |
| `08-17-30`, 4:43 | Long, tiered grassy plateau beside western water; multiple cliff levels and lower dirt corridor eastward | Current coarse relief misses the continuous stepped landform |
| `08-17-38`, 4:51 | Fenced plots and two mills on the same western waterfront terrace; steep west/south faces and an open eastern approach | Confirms resource/building pocket topology; fences alone are not collision proof |
| `08-17-42`, about4:55 | Lower continuation of the mill terrace, looping dirt junction, separate rock outcrop across the route | Need preserve road clearance between the terrace and eastern outcrop |
| `091446_000`, 1:01:08 | Developed base: dense defensive building lines on the western/northern approaches; broad interior and pond behind/right | Confirms later-use footprint and defense-facing direction, not a natural wall along every tower line |

The white minimap camera rectangles put these views broadly in western/SW
territory, around normalized u=.08–.25, v=.58–.73. These are **camera regions**,
not object coordinates; no exact polygon vertices were recovered from these
screenshots. Terrain perspective and vertical displacement must be accounted
for before converting screen outlines to collision boundaries.

## Recording observations and comparison

| Recording offset | Evidence reviewed | What it adds / does not establish |
| --- | --- | --- |
| 2:50–4:40 | Early base, round pond, founding/building views | Clean early-state views before dense defenses obscure the terrain; useful for base floor and pond rim registration |
| 5:40–6:50 | Income annex, west-facing base entrance, waterfront terrace pans | Corroborates the five screenshot views; best next geometry work is this connected SW cluster |
| 7:00–20:30, repeated later | Tower construction and combat at SW base | Reveals defended approaches and usable interior; does not locate distant enemy spawners |
| 21:00 | Hero beside a Magic Vault on a sandy/watery eastern feature; announcement visible | Direct observed event occurrence and location context. Does not establish fixed recurring spawn coordinates or timer |
| 26:00–29:00 | Hero travel through northern/eastern wooded lanes and fenced clearing | Useful supplemental route/plot evidence, not a complete survey of all those base perimeters |
| 27:00 | Magic Vault beside a small structure and fenced plots; white camera region in north-central/eastern map | Confirms a second observed vault context, distinct from21:00; avoid treating the event model as a static terrain resource |
| 39:30–43:30 | Water-edged route, forest corridor, far-west/northwestern structures | Potential access/landmark follow-up; sample gaps prevent an exact travel route claim |
| 45:30 | Optional quest text, `IT'S TREE TAG TIME!`, visible during hero travel | See exact text below; recurrence/trigger still unknown |
| 47:30–48:00 | Southern/eastern sandy route beside tall layered rock, then darker clearing | Strong cliff-height hierarchy evidence for later SE tracing, not yet registered to vertices |
| 54:00–57:30 | Forest-route excursions, then return to base | Additional route views; no inferred enemy source |
| 58:30–63:30 | Mature base, defenses and repeated combat | Confirms expanded playable base footprint and multiple defensive sectors |

### Verifiable mechanics visible, not implemented by this review

The screenshot UI explicitly shows income increments and completed Bank/Inn
construction. `08-16-52` includes `Income increased by 3.00! Total income is [28]`
and `Income increased by 4.00! Total income is [32]`, plus `Completed: Bank`.
That supports income-building behavior, but does **not** alone assign each
increment to a particular building type/upgrade/cost.

The45:30 frame says:

- Optional quest: **IT'S TREE TAG TIME!**
- Objective: **Slay the treant**.
- Displayed rewards: **2000 Gold (all players)**; **Wand of Inferno (killer)**;
  **Blink max distance improved (all players)**; **Eredar Diabolist available
  from Mercenary Camp**.

These are source observations, not automatically adopted Zillions rules. The
same recording shows Magic Vault announcements and actual vault objects at
21:00 and27:00. Neither a fixed event schedule nor hidden spawn logic follows
from that evidence.

## Gap against current combined map

Baseline comparison is commit `60dfcb8` (34 integrated relief records). Its SW
module has only `sw-plot-south-rock-spur` around(.40,.67) and
`sw-west-route-east-rock` around(.16,.54), plus earlier central-SW outcrop data.
Those **do not reconstruct this newly shown pond-backed base and western
waterfront terraces**. The broad raster coastline is useful, but claiming this
new base's ledges/entrances were already finished would be incorrect.

Prioritized corrections:

1. Register the main SW base/pond floor and its low outer routes using early
   views and minimap overlap. Preserve the narrow natural openings rather than
   substituting a round founding pad.
2. Trace the adjacent income annex and waterfront mill terrace as distinct
   connected sites/landforms. Preserve the open east-side route between the
   terrace and the separate rock outcrop.
3. Reconcile low walkable ramps versus impassable cliff faces from denser
   sequential footage. The existing raster may encode both as ordinary grass;
   simply raising old forest cells cannot recover the missing cliff geometry.
4. Use late built-base views to verify usable area and defense frontage, without
   converting player-built towers into permanent natural obstacles.
5. Register additional sandy SE cliff and northern route evidence separately;
   do not overwrite earlier verified geometry from camera-center estimates.

## Scope of this checkpoint

All supplied files were retrieved and the visual review/evidence inventory is
complete at the stated sampling depth. **No runtime geometry or mechanics were
changed** in this review: exact collision/entrance correction is not yet
calibrated well enough to call safe. Existing tests/build results belong to the
prior integrated baseline, not a new implementation. No push, merge or deploy.

## Alex clarification — northern island access (2026-11-28)

Alex confirms the northern island is accessible on foot through shallow water.
Treat the crossing as traversable shallow water, not deep-water isolation; do not
invent a bridge or teleport requirement. Exact crossing footprint still needs
source registration. This overrides the earlier unresolved access assumption.

Further clarification: ONLY a narrow shallow-water strip leading to the island entrance is walkable. Surrounding water is deep and impassable. Preserve this constrained approach/choke; do not make the whole surrounding water traversable.
