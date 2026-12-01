# Played southern desert — The Rain Jar

**What came from the source:** the 13:40 Game 1 registration (u≈0.79, v≈0.96) shows the played sandy pocket, cliff-backed sides, northern approach and southern map edge. Tents and player-built palisades do not justify raising another cliff. The original founding index, terrain classes, passable grass/sand boundary, coast and rock footprints remain untouched. P28 is a nearby marker, not an extra colony. **Original Iron Rain fiction:** a water depot once dispensed rainwater to caravans until its giant ceramic cistern split. The shell still has handles, a teal glazed lip and irregular exposed earthenware edges. A broken aqueduct runs into three dry, lower settling pans and the return lane. Nothing in the abandoned depot provides free defenses.

**Player's choice:** keep the two caravansary gates intact and defend the compact inner ward or send troops outside to hold the income routes. The ruined clay-gutter sections show where to repair before founding. A broad cart road enters from the north; the narrow eastern lane serves the pitcher carriers. The southern berm loops back to the same natural rock shoulder. No invented pool or artificial outer canyon.

- **Build area:** nineteen founding plots plus fourteen separately payable curtain and gate sections. Eight-way exterior flood, actual hero and troop sorties, native wall fire and a complete paid browser colony verify that the core closes without trapping the player. Both mills, all four farms and the mine remain reachable outside. The western and eastern mill aprons lie 22 and 17 ground steps away (20 gold, +11 each); the mine is 17 steps (30, +18).
- **Guns:** the two covered gates fire on their own approaches. Exterior melee can reach no closer than three tiles to the Caravan Bastion and four to the Pitcher Bastion while sealed (melee range 2.1); breaching the served gate reduces each to one tile. The two exterior economic towers deliberately trade safety for coverage. Plated siege units breached masonry; independent positive controls then hit each exposed gun.
- **Economic consequence:** the hero paid for the western mill; six staged walkers destroyed it in the unsupported branch. From the exact same save, buying Mill Watch for 20 gold preserved the mill at 135/380 HP. The tower fired 18 shots. This is an economic drill, not a match win-rate claim.
- **Fog and ownership:** scouting another site after founding must not hide a local landmark simply because a different site was claimed. The Rain Jar and P22 portrait use actual allied sight; only the site's owner sees functional repair IDs. Garrisoned troops correctly continue to see their local landmark after their hero leaves. Both sites were tested fresh and restored; the matching southern capture revisits the fully paid colony after a browser reload.
- **Scope:** no production or kit work; no claimed reconstruction of original building architecture.

Evidence lives in workspace `outputs/rain-jar-south`: `before/01-scouting.jpg`, `pans/{01-scouting.jpg,04-colony.jpg,04b-reloaded.jpg,restore.json,report.json}`, the partial purchase and damaged-cell receipts in `repair/`, and `capacity.json`, `bastions.json`, `expansion.json`, `slopes.json`, `review-tests.log`.

```sh
QA_OUTPUT=/tmp/jar-paid RESTORE_JAR=1 PAID_REPLAY=1 node scripts/rain-jar-proof.mjs
QA_OUTPUT=/tmp/jar-repairs QUICK_CLICK=1 node scripts/rain-jar-proof.mjs
node scripts/rain-jar-bastions.mjs
node scripts/rain-jar-expansion.mjs
node scripts/rain-jar-capacity.mjs
node scripts/counterweight-slope-audit.mjs
node --test tests/{rain-jar,unfinished-face,castle-survey-sites,castle-flagship,castle-quests}.test.mjs
```
