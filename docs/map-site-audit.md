# Playable map and base-site audit

Baseline revision `c2061a1`. The inventory records the implemented Zillions layout. Iron Rain story details describe the adaptation. Terrain and plan geometry do not establish the behavior of the source map.

## Playable layouts

| Map or ruleset | Level ID | Founding sites and terrain |
| --- | ---: | --- |
| Greenfall Marches | 1 | The Meeting Stones, Waymeet, Kingsford Bend. Moorland with a bastion plan. |
| Rotmire | 2 | Waymeet, Sunken Reach, Kingsford Bend. Fen and causeways with a fort plan. |
| Cinder Wastes | 3 | Kingsford Bend, Old Crossroads, The Meeting Stones. Canyon passes with an outpost plan. |
| Barrow Hills | 4 | High Shelf, Old Crossroads, The Meeting Stones. Rolling ground with a crescent plan. |
| The Black Vale | 5 | The Meeting Stones, High Shelf, Waymeet. Rift country with a keyhole plan. |
| Iron Rain — The Long Siege | 1000003 | 33 founding sites on the 384 × 384 reconstruction. See the site table below. |
| Iron Rain — Battle or Ally | 1000003 | Same 33 pads. Multiplayer rules change occupation, ownership, alliances, and the victory condition. |
| Twin Outposts — Lane Practice | 1000004 | West Keep starts built. The scripted East Outpost is across the center lane. |
| Twin Outposts — Duel | 1000005 | Prebuilt West and East Keeps. A level lane joins them and either side can host a commander seat. |
| Endless Siege | 1, Survival | The three Greenfall sites. Reinforcements continue after the last hive falls. |
| Trial of the Howling Depth | 9001 | Sanctuary entry. No colony, builders, or army production. |
| Trial of the Drowned Vault | 9002 | Sanctuary entry. No colony, builders, or army production. |
| Trial of the Sunless Crown | 9003 | Sanctuary entry. No colony, builders, or army production. |
| Castle Defense — Terrain Study | 1000001 | Local preview, same 33 pads. Survey without invasion waves or rewards. |
| Castle Defense — Last Stand | 1000002 | Local preview, same 33 pads. Short invasion trial with its own enemy placement. |

The campaign frontier generates maps from the level ID beyond the authored campaign. It cycles through 25 combinations of moor, fen, wastes, hills and vale with bastion, fort, star, crescent and keyhole plans. Its standard, holdout and derelict rules repeat independently of that cycle. The terrain seed is `77000 + 613 × level ID` reduced to an unsigned 32-bit integer. The finite Special and Labyrinth IDs take precedence. The current Custom Games catalog lists 11 cards and 13 playable choices with the ruleset selectors included. The procedural frontier is a separate campaign family with no entry in that catalog.

Daily has an implemented internal entry outside the public Custom Games catalog. Daily selects one eligible Earth landform and regenerates it with the UTC date-derived seed. It can found a colony. Its generated site names and coordinates belong to that date. Overworld is disabled in the title menu and has no playable layout in this audit.

## Iron Rain site index

The capture entrance is one gate chosen by travel distance from the site's tactical approach. The JSON inventory lists all gates, their coordinates, the tactical approaches, and sampled routes to the three nearest walkable neighbors. Distances below are cardinal tile steps between apron tiles on static terrain. They exclude constructed defenses and actor movement. Treat those paths as possible approaches for review. Use actual orders and built gates to evaluate troop exits and siege behavior.

| Site ID | Site | Defining landmark | Capture entrance | Two nearest sites by walk |
| --- | --- | --- | --- | --- |
| played-SE | The Hart’s Table | Antlered ridge hall and pantry mills | Pantry Gate | P15 (59), P19 (69) |
| played-south | The Rain Jar | Broken jar, clay gutters and settling pan | Pitcher Gate | P22 (48), P23 (74) |
| P01 | North bay island | Island frontage and south ford | Lowwater Tide Gate | P05 (77), defended-west-cove (165) |
| P02 | Counterweight Cut | Ore hoist and brake gates | Cable throat · gate | P03 (76), P04 (179) |
| P03 | The Broken Choir | Wind station and copper sails | Windward shutter · gate | P02 (76), P04 (103) |
| P04 | Stormglass Light | Lenskeepers’ lantern and glass-salt beds | Grinding Court Gate | P08 (88), defended-east-shelf (88) |
| P05 | The Hollow Keel | Grounded landing barge | Slip Gate | P01 (77), defended-west-cove (110) |
| P06 | North ravine shelf | Quiet Line switchback and wind wheel | Switchback Gate | defended-east-shelf (54), defended-river-fortress (77) |
| P07 | Ember Vault | Clay archives and kilns | Kiln Lock | defended-east-shelf (43), defended-river-fortress (68) |
| P08 | Last Orchard | Amberfruit nursery | South seed yard · gate | P26 (70), P07 (71) |
| P09 | Western mill terrace | Mill terrace and haul road | Haul Road Tollgate | P25 (80), P10 (91) |
| P10 | Starling Fold | Crashed seed glider and nursery | Nursery Gate | P12 (71), P25 (77) |
| P11 | The White Ledger | Cliff archive and ceramic ledger | Archive dispatch · gate | P25 (54), defended-river-fortress (68) |
| P12 | The Last Assembly | Evacuation assembly and clerk stairs | Assembly Portal | played-south-central (38), P25 (40) |
| P13 | The Last Grip | Severed shield-engine hand and wrist cables | Haulers’ Sluice | played-SW (28), P16 (95) |
| P14 | Siphon Crown | Broken aqueduct and filter beds | Headwater Gate | P26 (39), P27 (55) |
| P15 | Cinderwheel Cut | Rail plow and tie mills | Cinder freight gate | played-SE (59), P18 (70) |
| P16 | The Night Dial | Night dial and brass foundry | Solstice Door | P12 (95), P13 (95) |
| P17 | The Mourning Loom | Cliff loom and madder yard | Dyers’ Gate | P18 (72), P15 (108) |
| P19 | The Lantern Whale | Whale ribs and quarry lamps | Amber Gate | played-SE (69), P18 (74) |
| P20 | Red Salt Kilns | Twin salt kilns | Raker Gate | P19 (84), P23 (84) |
| P21 | Violet Salt Stair | Salt pans and split stair | Spring door | P16 (181), P17 (234) |
| P22 | The Unfinished Face | Unfinished cliff portrait and scaffolds | Portrait Gate | played-south (48), P18 (88) |
| P23 | The Painted Giant | Painted showboat figure and winch rig | Winch gate | played-south (74), P20 (84) |
| played-SW | Southwest pond shelf · The Pearl Bell | Diving bell and pond portage | Portage arch | P13 (28), P10 (83) |
| played-south-central | Candlekeepers’ Hollow | Fire-hollowed oak and wick beds | Wick Gate | P12 (38), P25 (60) |
| defended-river-fortress | Heron Ferry Fortress | Ferry wreck and mill stair | Sounding Gate | P07 (68), P11 (68) |
| defended-east-shelf | Prism Break | Folded glass ridge and lens yard | Lens Gate | P07 (43), P06 (54) |
| defended-west-cove | Westwater Cove · The Empty Saddle | Abandoned saddle and supply mills | Cairn arch | P05 (110), P09 (110) |
| P25 | The Blue Lung | Mine airlocks and spore beds | Ash Gate | P12 (40), P11 (54) |
| P26 | The Letterwing | Courier wing and freight ramp | Apron Gate | P14 (39), P27 (56) |
| P27 | Ninth Descent | Pressure globe and pump mill | Ridge seal | P14 (55), P26 (56) |
| P18 | Bellwether Trench | Foundry bell and casting pit | Foundry Gate | P15 (70), P17 (72) |

The JSON also records the displayed claim name. P01 reads Lowwater Signal Station, P06 reads The Quiet Line and P09 reads The Last Mill in play. The Heron Ferry Fortress ID is `defended-river-fortress`. The recovered P24 ping refers to that same pad. P18 fitted last to preserve the existing save site indexes.

## Reproduce the evidence

Run the inventory against the checkout being reviewed. Write the browser images to separate directories for the baseline and revision under test.

```sh
QA_OUTPUT=/tmp/zillions-site-inventory.json node scripts/map-site-inventory.mjs
QA_DEVICE=desktop QA_OUTPUT=/tmp/zillions-scout-before QA_REVISION="$(git rev-parse HEAD)" node scripts/map-site-capture.mjs
QA_DEVICE=phone QA_OUTPUT=/tmp/zillions-scout-before QA_REVISION="$(git rev-parse HEAD)" node scripts/map-site-capture.mjs
QA_DEVICE=desktop QA_BUILT=1 QA_OUTPUT=/tmp/zillions-built-before QA_REVISION="$(git rev-parse HEAD)" node scripts/map-site-capture.mjs
QA_DEVICE=phone QA_BUILT=1 QA_OUTPUT=/tmp/zillions-built-before QA_REVISION="$(git rev-parse HEAD)" node scripts/map-site-capture.mjs
```

The capture uses the live WebGL scene and HUD. Desktop is 1280 × 800. Phone is 393 × 852 with touch emulation. Both use the normal battle camera distance of 42, or 32 in Twin Outposts. The harness stages Scott at the selected focus and waits for the renderer. The pre-claim view has normal local fog and shows the unclaimed ruin, except in Twin Outposts where the game starts with prebuilt structures. A Labyrinth shot shows the entry. The built view establishes the Keep, builds the authored first-tier ramparts, towers, farms, mills and mines, and damages one nearby non-gate panel using the simulation. These are paused presentation fixtures. Context in the image index includes the focus type, focus position, genuinely walkable scout placement, phase, and any failed sites.

Set `QA_ANCHORS_JSON` to the baseline device’s image index to preserve exact camera focus across revisions. Use `QA_VIEW=site` for a center view, `QA_MAPS=1000003,survival-1` and `QA_SITES=P25,played-SW` to narrow the capture, or `QA_LOCAL=1` to include local studies. Battle or Ally shares the Iron Rain layout. Its multiplayer and diplomacy browser proof is `scripts/castle-rival-ui-browser.mjs`. The harness uses packaged or locally cached art where available. Check for model fallback before judging an authored silhouette.

## Baseline findings

- The raw southwest approach for P25 is beside P12’s Assembly Portal. At phone size the portal and its flag fill the view. A shot intended to evaluate P25 should face its own Ash Gate. The inventory records both positions.
- At the normal center scout camera, some landmark silhouettes appear outside local sight or outside the phone framing. P25’s central flag does not show the spore beds. The scout image alone cannot establish whether that art reads on entry through the Bellows, Spore, or Ash Gate.
- Pearl Bell can show a straight fallback plaza ribbon against closed masonry. In the baseline, the fallback renderer passes inherited plan streets through nine sites’ solid wall tiles. Sampled centerlines intersect non-gate panels at P07, P14, P17, P19, P25, Pearl Bell, Candlekeepers’ Hollow, Heron Ferry Fortress and Prism Break. P01 uses the fallback and its sampled centerlines clear the solid panels. This check compares footprints and art placement. A troop command is still needed to prove an exit works.
- The Pearl Bell portage is connected on empty terrain. In the separate five-troop baseline proof, every soldier reached its assigned flank slot after one squad order, but only two were still there at the final observation. Guard released completed orders and sent the early arrivals back to the hero. That shelf is connected on empty terrain. The baseline defect concerned holding an explicit order.
