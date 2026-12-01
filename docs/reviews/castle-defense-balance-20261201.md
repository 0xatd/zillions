# Castle Defense balance lab

Base `17017ea` includes the first-window changes from PR #193. This review measures the command-only simulation with a 900-second match cap. All runs use the same authored maps and the first town site.

## Inputs

Each build runs 54 cases across Greenfall, Rotmire, and Cinder. Each map uses Casual, Normal, and Brutal. Match RNG seeds 43 and 107 are crossed with these opening and hero combinations.

| Opening | Hero | Posture |
| --- | --- | --- |
| Develop | Scott | Proactive attacks |
| Fortify | Turtle | Defend until established |
| Mobilize | Alexander | Proactive attacks |

The opening order is given immediately after the claim. Fortify and Mobilize switch to Develop after 60 seconds. The controller buys and builds through normal commands, uses the hero's abilities, and pursues hive and commander objectives. It reads battle state to observe results. It assumes informed play and uses one controller per opening, so the runs cannot isolate hero strength from the opening or estimate human win rates.

Six additional Cinder Normal cases use holdout seeds 17 and 89 with the same controller combinations. Run an individual case from the repository root with the following command.

```sh
DIFF=normal SEED=43 HERO=scott node scripts/core-defense-playtest.mjs develop 900 3 proactive
```

For a base comparison, use the same measurement script with the base simulation. All reported timings, except match duration, are seconds after founding. First contact means a live wave enemy entered a 20-tile radius around the Keep. Keep damage counts decreases between simulation steps. A cap means the run reached 900 seconds without a result.

## Findings and change

| Map | Difficulty | Before W/L/cap | After W/L/cap |
| --- | --- | --- | --- |
| Greenfall | Casual | 6 / 0 / 0 | 6 / 0 / 0 |
| Greenfall | Normal | 6 / 0 / 0 | 6 / 0 / 0 |
| Greenfall | Brutal | 6 / 0 / 0 | 6 / 0 / 0 |
| Rotmire | Casual | 5 / 0 / 1 | 5 / 0 / 1 |
| Rotmire | Normal | 2 / 4 / 0 | 2 / 4 / 0 |
| Rotmire | Brutal | 1 / 5 / 0 | 1 / 5 / 0 |
| Cinder | Casual | 5 / 0 / 1 | 6 / 0 / 0 |
| Cinder | Normal, including holdouts | 1 / 11 / 0 | 5 / 7 / 0 |
| Cinder | Brutal | 0 / 6 / 0 | 0 / 6 / 0 |

Cinder was the strongest candidate for tuning. Its four hives applied repeat pressure on multiple fronts, and every primary Normal run lost the Keep. The Cinder hives now wait eight additional seconds before repeating an Iron Rain muster. The west and east first attacks still muster together. Southern first attacks, pack sizes, Threat progression, and objectives keep their original rules. I tested four- and six-second intervals on the primary Normal cases. Both yielded one win. Eight seconds yielded two wins plus three wins on the six holdout cases, up from one at baseline.

| Cinder metric | Normal before → after | Brutal before → after |
| --- | --- | --- |
| Median first muster, seconds | 42.0 → 42.0 | 32.0 → 32.0 |
| Median first contact, seconds | 62.5 → 69.9 | 50.7 → 50.7 |
| Median Keep damage by 180 seconds | 106 → 0 | 266 → 18 |
| Runs with Keep damage | 12 / 12 → 7 / 12 | 6 / 6 → 6 / 6 |
| Median buildings lost per match | 14.5 → 13.0 | 22.5 → 19.0 |
| Median hero deaths per match | 0 → 0 | 0.5 → 1.0 |

The Normal win gains came from Develop and Mobilize. Fortify did not win on Normal, and all six Brutal runs still lost. Greenfall wins were common even on Brutal, but repeated matches with these scripted inputs do not establish how a first-time player fares. Rotmire remains sensitive to the approach. The current change targets the reproducible Cinder recovery issue.

Snapshot version 17 is unchanged. The existing muster timer stores each in-progress countdown. The multiplayer protocol, lockstep salt, and share replay simulation version advance to 36 to gate incompatible clients and replays.
