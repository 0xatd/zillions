# Two terrain-specific defense trials
Run locally: `node scripts/castle-siege-drill.mjs` (optional argument: P01 or defended-river-fortress). This is a CLI-only scenario diagnostic, never enabled in Custom Games. It does not propose Warcraft III trigger positions or timings.

Each fresh game uses actual terrain, collision, HQ flow, movement, damage, tower fire, and troop/hero orders at 30 ticks/sec. Start with Scott, two soldiers, three rangers, a 4,200 HP keep, the identical precommissioned 20g watchtower at that base and paused builders. Omit the map's 110 idle ambient enemies in this diagnostic only. Inject the identical 12 enemies (including brutes and spitters) four times at 12/26/40/54 seconds, at walkable points with finite keep flow. No further spending, abilities or reinforcements. Hold orders rally and move to one choke. Mobile guards the moving hero, rotating to predefined points four seconds before subsequent groups; this gives the mobile tactic advance information, not a neutral test of player skill.

| Base / orders | Kills at 115s | Keep HP at 115s | First within eight keep tiles | End |
|---|---:|---:|---:|---|
| North bay island / hold | 40/48 | 2,798 | 76.67s | 8 enemies remain at 210s |
| North bay island / mobile | 44/48 | 3,380 | 86.90s | 4 remain at 210s |
| River fortress / hold north | 41/48 | 0 | 30.23s | Keep fell at 110.47s |
| River fortress / rotate north/east | 42/48 | 2,930 | 43.40s | 6 remain at 210s |

Both island fronts feed the same southern entrance; the river fortress has two separate attacking directions. On the river map switching fronts kept the keep standing; in neither surviving island case did the drill clear every enemy. The surviving runs made no additional kills or keep damage after the 115s sample; investigate survivors before claiming complete attack convergence. This exercises two bases, one seed and a scripted warning schedule, not all sites, multiplayer or general balance. CLI JSON includes initial army, spend, positions, orders, surviving counts, structure damage and maximum single-tick enemy displacement.
