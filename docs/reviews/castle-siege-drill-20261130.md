# Two terrain-specific defense trials
Run locally: `node scripts/castle-siege-drill.mjs` (optional argument: P01 or defended-river-fortress). This is a CLI-only scenario diagnostic, never enabled in Custom Games. It does not propose Warcraft III trigger positions or timings.

Each fresh game uses actual terrain, collision, HQ flow, movement, damage, tower fire, and troop/hero orders at 30 ticks/sec. Start with Scott, two soldiers, three rangers, a 4,200 HP keep, the identical precommissioned 20g watchtower at that base and paused builders. Omit the map's 110 idle ambient enemies in this diagnostic only. Inject the identical 12 enemies (including brutes and spitters) four times at 12/26/40/54 seconds, at walkable points with finite keep flow. No further spending, abilities or reinforcements. Hold orders rally and move to one choke. Mobile guards the moving hero, rotating to predefined points four seconds before subsequent groups; this gives the mobile tactic advance information, not a neutral test of player skill.

| Base / orders | Kills at 115s | Keep HP at 115s | Enemies within 8 tiles; first entry | Closest enemy | End |
|---|---:|---:|---|---:|---|
| North bay island / hold | 40/48 | 3,878 | 1; 85.20s | 2.81 tiles | 8 remain at 210s |
| North bay island / mobile | 48/48 | 4,200 | 0; none | 10.44 tiles | All cleared at 94.93s |
| River fortress / hold north | 41/48 | 0 | 19; 30.23s | 2.37 tiles | Keep fell at 110.47s |
| River fortress / rotate north/east | 42/48 | 2,930 | 14; 43.40s | 2.23 tiles | 6 remain at 210s |

Breach is an enemy center strictly within eight horizontal tiles of the keep center, not a synonym for damage to any building. Distances include the spawn point and each simulated movement tick through death or end. Each enemy counts once, and no breach yields a null time, never a zero timestamp. Earliest actual entry and minimum distance are measured independently; a terminal result before 115s carries forward at that horizon.

Both island fronts feed one southern entrance. With the current ford shoulders, the mobile island intercept kept every enemy at least 10.44 tiles from the keep and cleared the entire drill. The river has two approaches: rotation preserved the keep but did not clear all hostiles. These are two bases, one seed and known scripted timings, not a general balance or source-fidelity verdict. CLI JSON also records paired launch formations, timing, composition, starting army, spend, orders, surviving counts, structure damage and maximum single-tick enemy displacement.
