# Played southeast ridge — The Hart’s Table

**Source and adaptation are different:** the Nov 27 Game 2 still at 32:10 shows a grassy ridge pocket, a forest edge and open frontage. At 68:45 the earlier survey recorded player tower lines. They do not imply permanent cliff walls. The nearby stone crossing to the north stays where it was; it is not a new base. This pass never reclassifies or obstructs a source tile, relocates an anchor, or changes a crossing. The feature adds local grades, original architecture and optional purchased defenses. The antler hall and the last refuge feast are invented for Iron Rain. Older saved colonies keep their former plot plan.

**Opening:** the scout can follow an open grazing field to a fork. Beyond the cracked gateway are stone steps to the high communal hall and the pantry lane down to two timber mills and a mine. The broken rafters, cold masonry oven, long set table and antlers over the hearth tell the story before founding. Nothing in the abandoned hall shoots. Only player-funded sections and towers defend the gates.

**Choices and capacity:**
- Feast Gate faces the grazing ground; Pantry Gate opens onto the east spur. The ridge and existing woodland secure the rear. Eight independently repaired sections cost 21 gold altogether. Once breached, a single missing cell could be clicked and repaired for one gold without replacing its neighbors.
- Nineteen founding plots remain usable, including two income mills (20 gold, +11 each) at 15 and 18 ground steps from the yard, and a mine (30, +18) at 15 steps. All three sit inside the closed refuge. Four external farms extend beyond the initial defenses; the north grazers cost 8 for +5. In a matched four-walker drill, their 240-HP farm fell without a watch but survived with 205 HP after paying 20 gold for Grazer Watch.
- Two bastions cover their assigned exterior approaches. With gates standing, outside melee can get no closer than four tiles to Banner Bastion or three to Hearth Bastion (melee reach: 2.1). Both damaged a walker on their assigned approach. Breaking the matching gate reduced clearance to one tile. Plated attackers broke the perimeter; a separately placed post-breach attacker confirmed each tower could then take damage. Grazer Watch and Drovers Watch are intentionally exposed.
- Paid browser play built all 27 plots. Real heroes and troops sortied through both gates; real defenders in Defend climbed the walls and fired. Four staged walkers tested the paid colony, not the duration or balance of a full match.

**Evidence:** in workspace `outputs/harts-table-se`, `before/01-scouting.jpg` records the existing ground; `hall/01-scouting.jpg` and `hall/04-colony.jpg` are the matched redressing and paid founding states. Partial walls, eight mouse receipts and the damaged-cell purchase are in `repair/`. Gate, resource and slope receipts are `bastions.json`, `capacity.json`, `expansion.json`, `slopes.json` and `tests.log`. No production or kit work.

```sh
QA_OUTPUT=/tmp/hart-paid PAID_REPLAY=1 node scripts/harts-table-proof.mjs
QA_OUTPUT=/tmp/hart-repair QUICK_CLICK=1 node scripts/harts-table-proof.mjs
node scripts/harts-table-bastions.mjs
node scripts/harts-table-capacity.mjs
node scripts/harts-table-expansion.mjs
node scripts/counterweight-slope-audit.mjs
node --test tests/{harts-table,letterwing,castle-survey-sites,castle-flagship,castle-quests}.test.mjs
```

## Southeast / Lantern Whale boundary

The anomalous five pale ribs in the original scouting capture were **P19** meshes, not terrain or hart antlers. The old spine began at (259.1,284.8), much nearer this refuge than the whale site; claiming *any other* base then hid the entire whale group regardless of sight. The corrected spine sits on the existing P19 chalk outcrop near (269–273,296–298). The whale grader now blends its quarry only on the whale side of the divide; it no longer converts the southeast forest to rock. The real shared terrain and sight, rather than the choice of base, now determine whether the fossil is seen. When an SE party visits the fossil at P19 it sees the landmark without obtaining P19 repair targets. The antler trophy on the SE hearth itself does not change.

Updated matched scout, paid colony and cold reload are in workspace `outputs/harts-table-se/seam-restore/{01-scouting.jpg,04-colony.jpg,04b-reloaded.jpg,restore.json}`. The neighboring fossil proof is `outputs/harts-table-se/whale-neighbor/02-fossil.jpg`. Use `RESTORE_SEAM=1 PAID_REPLAY=1` with the screenshot harness; run `node --test tests/{whale-hart-watershed,lantern-whale,harts-table,castle-flagship,castle-quests}.test.mjs` for SE/Whale discovery, founding, real fog, non-owner visits, old saves, restored state, both bases’ gate and expansion regressions. No production changes.
