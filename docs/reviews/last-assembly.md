# P12 · The Last Assembly
Original Iron Rain fiction, not recovered CCD history: the final public evacuation vote was called here. The delegates abandoned their broken acoustic shell, slipped out through the clerks’ stair and left the galleries to weather. The foundable floor is the old speaking court. An interrupted half-dome and banked seats cut into the southwest rock, a dished floor, an arcing audience entrance and an independent rear stair give it a plan even without player buildings. Plot anchors and old saves remain intact.

**Terrain and capacity.** Court 0.49, northern timber landing 2.50, rear-stair mouth 1.02 world units. The crescent front has one paid assembly portal; the lower evacuation corridor has its own gate. The other fifteen clickable masonry sections close the two entrances and carry independent wall decks. At full occupancy, blocking both arches isolates the keep, while opening either lets an actual hero and trooper sortie. There are 19 ordinary plots including the keep: 3 camps, 4 towers, 4 farms, 4 houses, 2 mills and a mine. Sections repair discrete masonry spans of one to three cells, not the whole perimeter.

**Expansion choice.** The inside east farm is 9 cardinal steps from the yard apron; the two northern mills are 19 and 24 steps away, beyond the paid wall. The nearer mill costs 20 and adds 11 per 40 seconds. The mine costs 30, pays 18 per 40 seconds and is 14 steps away. These are unopposed walking distances, not combat arrival times. A movement regression walks every turn of the public stone aisle to the mill with the entire colony built.

**Outcome, not a balance claim.** From a single restored start with no towers, an identical ten-walker fixture destroyed the 380-HP mill when five defenders held the gallery. The same five troops rallied forward saved it at 275 HP. Both armies killed all ten. The far landing is an expansion the player has to protect, not free income inside the walls.

**Evidence:** workspace `outputs/last-assembly-p12/hemicycle/` for final stone court views, and `outputs/last-assembly-p12/gallery/` for expansion and wall-firing evidence. Matched scouting (01) and paid colony (04) images, partial repair, expansion view, phone landscape, order and payment receipts, comparable attack outcomes and local regression results. Captures are actual local Long Siege. Drill attackers are staged; purchases and combat are not. Before the update the plot had no spectator bowl, shell or gallery. No release/production claim.

Reproduce:
- `node --test tests/last-assembly.test.mjs`
- `node scripts/last-assembly-capacity.mjs && node scripts/last-assembly-expansion.mjs`
- `QA_OUTPUT=/tmp/p12 node scripts/last-assembly-proof.mjs`
- `QA_OUTPUT=/tmp/p12 node scripts/last-assembly-mill.mjs`
