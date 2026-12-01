# P02 · Counterweight Cut
Original Iron Rain location, not a claim about an original CCD quarry. In the retreat, the winding crew dropped the last ore load across the cut rather than surrender its trains. The broken sheave above the split rails and the jammed brake piers mark the position a scout can reclaim.

## Reading the ground
Two approaches lead into the winding yard: a narrow upper cable throat and a broader brake gate above the low timber landing. The western rail spur is a dead-end mine, not a third invasion front. The high yard (2.97) overlooks the lower mills (0.69); the upper throat is slightly higher than the keep (3.27). Grading keeps underlying passability intact. Each gate or pier is separately purchasable, not a free defense or one perimeter upgrade.

Build room is distributed, not an open rectangle: 19 total founding plots including the keep, 3 camps, 4 towers, 4 farms, 4 houses, 2 mills and 1 mine, plus 8 initially ruined defense pieces. Expansion is a choice: a 20-gold mill is 4 land steps to its apron from the south side of the HQ, the second 7. Both pay 11 per income period but are outside the brake. The 30-gold mine pays 18 and is a 12-step walk up the blind western spur. Eastern tower plots require a longer rotation (16–23 steps to the apron). Distances are shortest cardinal walks with the keep built and the rest of the colony still empty, not battle arrival times.

## Reproduce
- `node --test tests/{counterweight-cut,mill-wall-walk,castle-flagship}.test.mjs`
- `node scripts/counterweight-capacity.mjs`
- `QA_OUTPUT=/tmp/counterweight node scripts/counterweight-proof.mjs` — walks the spy from spawn, clicks the ruin meshes in browser, pays for a tier-one colony through normal hero orders, then stages four attackers. No preview or release implied.

Browser evidence: workspace `outputs/counterweight-p02/bedrock/`. 01 and 04 show matched scout and paid colony; 02 partial repair; 05 expansion overview; 06 and 07 show a controlled attack with wall-top troops on laptop and phone landscape. In the full-colony drill all four attackers died, with three shots from deck troops. In a separate south-wall drill five starters occupied the deck and fired without built towers. See report.json, drill.json and capacity.json.

## Follow-up: grade, gates and first expansion
The original broad test run was 31/32. Runtime-isolated baselines identified 242 walkable edges in the North Bay rectangle x124–158, z6–30 exceeding 0.221; disabling P02 yielded identical coordinates and heights (same SHA-256). Disabling coastal terrain eliminated all failures. Moving coastal terrain ahead of the final shared join grading step, rather than loosening the constraint, gives **zero** global violations. The follow-up regional suite passed 39/39 including North Bay expansion, tide gate firing, original plot checks and the previously failing terrain test. Reproduce with `node scripts/counterweight-slope-audit.mjs ungraded` and `live`.

Testing the *occupied* colony also exposed a northern gate facing a dead end. New games move that two-piece throat one row onto the HQ side; older P02 saves retain the original footprint. At full occupancy both the hero and a troop crossed each open arch in their real movement simulation. Blocking both arches isolates the keep apron.

The first mill is at (186,60), **outside the southern brake**. Its apron is four cardinal walking steps from the yard. In the browser the scout paid 20 gold (58→38), adding 11 per 40 seconds (+16.5/min). Five starters on the restored southern wall killed four staged walkers approaching the exposed mill, without towers; the mill remained 380/380. This demonstrates that opening against that raid, not every later siege. Evidence in bedrock/08-first-mill.jpg, 09-mill-defense.jpg, first-mill.json and slope-{baselines.jsonl,after.json}. Final north-throat-aligned matched gameplay views are under outputs/counterweight-p02/review/.

## Northern expansion route

Counterweight and Hollow Keel look only 51 tiles apart, but their keep aprons are on opposite sides of the northern divide. It takes 420 cardinal steps between them; a waypoint-guided Alexander walked the open-ground detour via the eastern bend in 75.9 game seconds in each direction before founding. This is travel without an army or a defended opponent, not a raid timing. The Broken Choir lies 76 land steps from Counterweight, and Lowwater Signal Station lies 77 steps from Hollow Keel. The west ore spur is **not** a shortcut: its timber buffer marks the final rail at the blind mine. No traversable cells, gates or resources were changed.

Reproduce the path and two actual walks with an existing output directory: run `QA_OUTPUT=<dir> node scripts/north-detour-audit.mjs`, then `QA_OUTPUT=<dir> node scripts/north-detour-walk.mjs`. The JSON contains both a cardinal and diagonal route for plotting.
