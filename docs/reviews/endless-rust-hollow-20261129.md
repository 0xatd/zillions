# Endless Siege: enemies stop after conquest

## Reproduction and cause

From Custom Games on laptop and phone, selecting Survival → Endless Siege → Play solo started Greenfall Marches (level 1), mode `survival`, no Iron Rain rules. Rust Hollow is capture node 7 on this map.

On the previous code, a founded Greenfall with all reachable hives razed, its commander gone, all flags captured, and Threat capped produced no further enemies across 600 simulated siege seconds. This is a controlled reproduction of the reported symptoms, not a reconstruction of a specific player's save. The last-hive branch launched the campaign's one-off finale, but Survival does not win on the commander's death. Enemy surges had no live source. With no live hive or open flag, Push had no new objective and could retain the last flag's target.

## Change and evidence

- Endless Siege alone sends new columns every 24 simulated seconds after conquest. Reachable approaches rotate; a commander can accompany every fifth scheduled assault. An active-body ceiling keeps unattended fronts bounded. Razed hives remain destroyed.
- Push distributes squads across invasion lanes once all capture objectives are secured. Guard, Hold/defend and manual Rally keep their own behavior.
- Deterministic tests use the real Greenfall terrain and fixed simulation updates. A scripted defense clears repeated columns for 145 seconds at max Threat; the test requires at least six assaults, a commander and multiple fronts. Six Push squads leave captured Rust Hollow and move along connected lanes. A checkpoint immediately before an assault restores the same wave, enemies, and hash; immediately after it, loading does not repeat the assault.
- Both browser viewport checks launched the selected mode. A production build was generated locally; nothing deployed. The simulation, replay version and lobby protocol change together, so old and new peers cannot silently mix.
- This does not establish that every instance of troop clustering is a bug: units intentionally gather at an explicit Rally point. It also does not test live public-room discovery.
