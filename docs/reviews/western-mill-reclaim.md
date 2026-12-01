# The Last Grist — Western Mill Terrace (P09)

**Story.** When the valley roads closed, the millers sent their last grain sled south. The broken wheel still faces the western haul road. This is original Zillions history, not evidence about the source map.

**Ground.** A low freight track enters between the western rock lips; the separate southern sled route bends up to the HQ apron. To the east stands the higher production bench; the shallow cut immediately north of the apron is an abandoned headrace. The worn meeting yard, weigh-house, granary belt and loader crane belong to these roads. Solid industrial structures stand on existing blocked dry terrain, not inside friendly movement lanes.

**Capacity.** With all nineteen actual plots simultaneously constructed in a capacity fixture, the two troop routes from the benchmark starts first share a tile at (136,154), *at* the apron. The west passes (122,148), the south (132,159); outside-to-apron trips take 30 and 21 cardinal tiles, respectively. With full occupancy every plot has an accessible service edge. Fitted sites are not free construction space.

- Inner terrace (east of western lip and north of southern notch): Keep, three camps (one of each), four farms, two houses, two mills, one mine and one tower.
- West outside: one house, one tower. South outside: one house and two towers.
- Survey ground levels: west low road 0.28, south low approach 0.41, keep 1.93, east bench 2.52. These are engine units, not reference-map elevations.

**Economy and defense.** Measured from keep apron to plot edge on fully occupied ground, at 5 units/sec: first protected mill 1.7 seconds (20 gold; 11 gold/40 s), inner mine 1.9 seconds (30; 18/40 s). The outer houses pay 6/40 s for 12 and take 3.6 s west or 4 s south. These are catalogue base incomes, before run modifiers. The unmodified study is easy to develop inward and offers only a modest exterior payoff. A claim of an exterior high-yield resource would be false for this revision.

In a two-front 48-enemy stress fixture, one 20-gold forward tower plus a static western defense lost the keep after 68.8 s; 22 entered the 8-unit keep radius. Rotating the same budget and force between approaches admitted six, had 1646 keep HP at 115 s, and ended the 210 s fixture with 317 HP and three enemies still alive. This is a controlled test, not a full flagship playthrough or a win rate. East production is behind the two entries, not invulnerable.

Reproduce with `node scripts/western-mill-capacity.mjs`, `node scripts/western-mill-drill.mjs`, and the focused `tests/western-mill-ruin.test.mjs`. Browser QA uses `QA_OUTPUT=<path> node scripts/western-mill-proof.mjs` on the local terrain study, ordinary camera/fog, no wave injection, actual founding and paid build commands.

A real militia soldier at 3.4 movement speed, starting at the militia-camp service edge with the complete colony occupied, took 4.0 s to reinforce the west income plot and 5.1 s for the south one. This is unopposed walking, not a guarantee under enemy fire or a camp spawn delay.
