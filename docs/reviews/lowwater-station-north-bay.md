# North Bay / Lowwater Signal Station — local prototype
**Opening: forgiving. First expansion: exposed.** These are design assessments, not win rates. The reference group 05 shows a broad island yard, groves and rocks on both sides of an approach. One narrow southern ford is confirmed by Alex. The derelict launch, lock-keepers' station, broken signal dish, salvage operation and reconstructed shore relief are original Zillions work, not claims about the WC3 map.

## Decisions a player makes
- Hold both dry shoulders for overlapping fire on a single incoming column; or save gold for the economy and let a mobile hero handle the ford. A walkable flood fill reaches the mainland before cutting the ford's single four-cell cross-section and cannot reach it afterward.
- Found the Keep to raise the station pennant. A **completed** ordinary tower powers the station; founding alone doesn't. The local camera fixture paid 20 gold from a starting 58 rather than awarding a free gun. The restored signal is visual, not a second free damage source.
- In **new flagship games only**, the first external objective is an optional mainland salvage mine: 30 gold, tier-one income 18/40 sim seconds before modifiers. A watchtower there costs another 20. Ignore it and keep the same victory conditions.
- The fully saturated layout has exactly 19 island footprints: Keep, four gun positions, militia/ranger/sniper camps, four farms, four houses, two mills and a mine. Two extra legal mainland pads fit one mine and one gun. An actual hero order in that fully occupied layout reached the forward mine apron in **7.27 simulation seconds**. This means a sortie, not a new path behind the Keep.
- At the section through the ford, cutting all four wet cells isolates both forward pads from the hero's side. Their own aprons remain reachable before the cut, not blocked by their buildings. The island has 295 low (<0.6 world height), 207 middle, and 157 high (>=1.4) buildable cells. These are not interchangeable build slots, nor a combat height bonus.
- Independent **30-second stress fixtures**, not natural spawn locations: three standard walkers sent from the west or east of the landing killed an unguarded forward mine from either side. With one nearby precommissioned tier-one tower, all three died; the mine had 415/480 HP west, 480/480 east, and the Keep stayed at 4200. This creates a second investment to defend, not a second independent island entrance.
- Existing saves without the site capability retain original plots (ids 1–19). Expanded saves restore the two extra pads by id (20, 21). The terrain relief and art don't retype any terrain tiles.

## Checks
- `node --test tests/castle-island-art-footing.test.mjs tests/castle-north-bay-expansion.test.mjs tests/castle-indexed-hydro.test.mjs tests/castle-site-strategy.test.mjs`
- `node scripts/north-bay-defense-audit.mjs` — layout, height bands, ford cut, paid-building footprint stress, real moving hero.
- `node scripts/north-bay-exposure-drill.mjs` — two bearings × two defensive investments.
