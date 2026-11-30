# P26 — The Letterwing

**Original Iron Rain story, not source-history attribution.** The high threshold served a forest mail station. The last returning glider sheared its wing on the pines; the ground crew used old strip shutters to seal the surviving yard. The crumpled wing remains at the western end, but the sorting house and loading apron dominate the east. Three sawtooth-roofed bays slide sacks down brass chutes to a flagged quay at elevation 3.22; the former western receiving apron is at 1.29. The long cart route loops around the north to gain height; the courier cuts across the low south lane and climbs worn stone steps. The racked shutter bays directly mark the individually repairable perimeter. Both routes link the same two points after all plots are built: 21.6 ground units on foot vs 27.4 on the freight ramp. The breach shelf substitutes rock **only** for previously obstructing forest cells.

- **What to defend:** three two-cell passages, facing west, north and south. There are thirteen independently priced sections (46 gold total), rather than a free perimeter or a single schematic purchase. Gates allow friendly sorties. The three inner bastions support different entries; the Runner Watch by the south mine deliberately sits outside.
- **Expansion:** nineteen original founding plots plus the thirteen sections. The timber mills take 20 gold each (+11 income) and lie 17 and 25 tile steps from the yard measurement point. The mine costs 30 (+18), 20 steps from the yard via the exterior apron. Resources aren't free or safely tucked behind walls. In matched six-walker trials, the undefended mine fell; the mine with the 20-gold Runner Watch survived at 225/480. The outpost fired 18 shots.
- **Play:** the scout walks from the actual spawn to P26, claims, restores and builds all 32 plots to tier one using gold earned in a normal Long Siege. Ten defenders were mounted before four staged walkers arrived at the launch approach; they fired from the wall and the colony stopped all four. The comparison is a local playtest, not a measured multiplayer win rate.
- **Gate geometry and combat:** in an eight-neighbor exterior flood, all three bastions stand at least four tiles from reachable outside ground, vs a 2.1 melee reach. Each bastion hit its own real approaching walker. Breaking the matching gate reduced clearance to one tile. Three plated siege fixtures broke perimeter cells; separate post-breach positive controls on the reachable interior apron confirmed that each gun could then take damage. No claim that a charging sieger reached the gun spontaneously.
- **Persistence:** old saves without the feature keep their earlier layout. Paid repair restores only the broken cell; intact adjacent wall pieces retain identity and HP.

## Reproduce

From the working checkout, enable the local Long Siege selector via each script's built-in QA flag. The browser harness starts its own static server. Save screenshots and receipts with:
```sh
QA_OUTPUT=/tmp/p26-colony PAID_REPLAY=1 node scripts/letterwing-proof.mjs
QA_OUTPUT=/tmp/p26-repairs QUICK_CLICK=1 node scripts/letterwing-proof.mjs
node scripts/letterwing-capacity.mjs
node scripts/letterwing-bastions.mjs
node scripts/letterwing-expansion.mjs
node scripts/counterweight-slope-audit.mjs
node --test tests/{letterwing,unfinished-face,castle-flagship,castle-quests,castle-survey-sites}.test.mjs
```

Review artifacts: workspace `outputs/letterwing-p26/dispatch/{01-scouting.jpg,04-colony.jpg,06-phone.jpg,report.json}`, `post-repairs/{02-first-paid.jpg,mouse-receipts.json,breach.json}`, `post-capacity.json`, `post-bastions.json`, `post-expansion.json`, `post-slopes.json`, `dispatch-tests.log`. No publication or release work.
