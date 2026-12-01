# P05 — The Hollow Keel
**Original Iron Rain story.** The convoy was trapped above a retreating tide. Its people stripped a landing barge to the ribs, used its armor to close the refuge and walked out along the upper timber road. The keel, mast and disconnected armor plates are what the scout finds. This is not a claim about a recovered CCD event.

**Before founding:** a hollow barge sits on the existing impassable western horn, not on a playable plot. Its nose follows the break in the wood. The curved salt line, shorn tether rings and sunken launch road carry the history through the yard. There is no new water or phantom collision on the road.

**Defense:** the Convoy Door closes the northern opening. To close the broad southeastern landing, the Slip Gate turns back into the tree line. The two gates and ten anchored armor sections start abandoned and must be bought independently. Restoring one caisson repairs that intact span of 2–3 occupied tiles, not the perimeter or the next breach. Each bulkhead supplies wall stations; gate arches remain available to friendly sorties. The defense regression closes both openings, then sends a real hero and a troop through each arch across a fully occupied site.

**Ground, room and economy:** HQ yard height 2.28, north timber land 2.28, south launch landing 0.63. 19 founding plots: keep, 4 towers, 3 camps, 4 houses, 4 farms, 2 mills, 1 mine, plus 12 ruin sections. The inner yard is deliberately tight; most working buildings sit beyond the gates. From the southern yard the lower mill's apron is 11 cardinal steps and the nearby farm's is 9, compared with 19 to the upper mill and 23 to the upper mine. Both mills cost 20 and pay 11 per 40s; mine costs 30 and pays 18 per 40s. These are empty-colony walking distances, not combat arrival times.

**Reproduce locally:**
- `node --test tests/hollow-keel.test.mjs`
- `node scripts/hollow-keel-capacity.mjs`
- `QA_OUTPUT=/tmp/keel-proof node scripts/hollow-keel-proof.mjs`
- `QA_OUTPUT=/tmp/keel-mill node scripts/hollow-keel-mill.mjs`

Evidence is retained in workspace `outputs/keel-p05/`: before is the original scouting camera; salt-cradle is the revised terrain. Drill attackers are staged, movement and fire are live. No kit or deployment.

## Review receipts
Salt-cradle/01-scouting.jpg and 10-intact-staged.jpg are matched views; the latter is an explicitly staged 31/31 intact footprint, **not** a purchase proof. In a separate live run the scout walked from spawn, clicked and paid for all 12 caissons independently, and purchased every founding plot. 04-colony.jpg shows that colony under pressure, not guaranteed simultaneously undamaged. 02-partial.jpg shows an incomplete defense. Four staged attackers died with nine wall shots in the full-colony drill. In the independent first-expansion replay (08-first-mill.jpg and 09-mill-defense.jpg), the first southern mill cost 20, added 16.5/minute, survived 380/380, and all four walkers died. All seven southern sections were repaired before the attack and no towers were built. The six-file regional test run passed 22/22; the whole-map walkable-grade sweep found zero violations. No full production release verdict.

## Launch-cut revision
New matched scouting and actual paid-colony captures: workspace `outputs/keel-p05/launch-reviewed/{01-scouting,04-colony}.jpg`. The upper launch bed beside the hull now falls monotonically **4.59 → 0.47** between measured stations 24 world units apart. At the upper cradle the bed is 4.06 and the two rock shoulders 6.00 and 5.10. The long granite skid exits on the diagonal; the narrower gravel towpath bends through the Slip Gate to the southern mill apron. The hero traversed the entire towpath with every plot occupied. Existing founding footprints, independent gate/wall contracts and entrance routes were not displaced. The grade audit found no map-wide walkable edge above 0.221. The live paid run repaired twelve sections and built all eighteen non-HQ plots. In the independent mill drill eleven wall shots stopped the four staged walkers with the mill still 380/380.
