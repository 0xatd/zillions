# Agent Brief

Read this before you review, audit, or change Zillions.

## Current Live State

- Production URL: `https://zillions.taborlin.co`.
- Production host: Vercel project `zillions`.
- GitHub repo: `0xatd/zillions`, default branch `main`.
- Account backend: Supabase project `zillions`, ref `skqggyvkblqtyggtcxbc`.
- Static GitHub Pages is only a fallback/review build.

The live game is a siege game. The player signs in, selects a character,
presses Deploy, and plays a campaign, survival, or labyrinth mission, alone or
in co-op. The living world (overworld, galaxy map, parties, encounters, region
workers) was removed.

Signed-in XP, levels, loot, Salvage Alloy, and stats are granted only by the
server (`api/match-result.js` and the `apply_match_result()` RPC). The client
sends a bounded match report and renders what the server returns. Guest
progress stays in the browser. See `docs/backend.md`.

## Shipped Combat Loop

Day, night, dawn and the bell are gone. `game.phase` is only `found` or `live`.

- Both sides run an economy. Each living camp musters its full squad every
  `every` seconds forever. There is no troop supply cap. Destroyed or ruined
  producers stop. Every living hive musters its own squads on
  `hiveInterval(threat)`.
- Human musters keep stable formation IDs and slots through save/restore.
  Global Defend, Follow, and Push orders keep the troops in coherent ranks.
  Zombies do not form ranks. Combat target acquisition uses deterministic
  spatial buckets so uncapped armies do not perform all-vs-all scans.
- One opening hive produces at least 1.5 times the units per second of the
  fastest single human producer, then accelerates with Threat. Humans overcome
  that deficit with multiple camps, captured outposts, and hive destruction.
- Greenfall begins with a bounded first-siege encounter before the normal
  Threat clock and hive reinforcement loop. See [Opening siege](product-contract.md#opening-siege-2026-11-25). Existing world enemies remain dangerous.
- Threat is the clock (`THREAT` in `src/config.js`): time + living hives +
  your own conquests. Casual and Normal scale that clock by the full
  difficulty multiplier. Brutal uses `threatClockMult()`, a fraction of its
  extra, so the opening still exists. Squad counts use `hordeCountMult()` the
  same way. Nest health, the boss, and the closing wave take the full
  multiplier. Each whole level triggers a surge — every hive musters at once
  at `SURGE_MULT`.
- Lane graph in `src/lanes.js`: deterministic BFS-built lanes between capture
  nodes, hives, and the city. Squads route node-to-node. A third of the army
  (`_isHolder`, by unit id) takes and holds nodes; the rest march on hives.
- Nodes flip on `SIEGE.captureTime` seconds of uncontested presence, pay
  `SIEGE.nodeIncome * kind.income`, and carry one flag-centered `outpost` plot
  that is locked until the node is player-owned. The player can fund it from
  anywhere inside the capture circle. Its first tier adds income and recurring
  troops; later tiers visibly add a palisade and twin towers. A clearing
  (Kiln Yard, Ember Walk, and the other names in that list) is an expansion
  yard: it is placed at least `CLEARING_YARD.siteGap` tiles from every
  fortress flag, and it also carries a Field Kiln that pays gold only while
  the yard is held.
- Node placement comes from terrain analysis (`TerrainField._findNodeFeatures`):
  a summed-area openness field finds fords and clearings, tile clustering finds
  ore and quarries, mountain counts find barrows. Kinds are drawn round-robin
  against per-kind quotas so every map has a mix, and the quota is per-landform
  (`TERRAIN_SHAPES[kind].nodes`) so a fen is a map of fords and the wastes are
  stone and ore. Pure function of the tiles — no RNG, because lockstep peers
  must agree.
- Kind vs owner is the design rule: `node.kind`/`node.def` (NODE_KINDS) is
  terrain and always true; `node.owner` is claimed at setup by `_claimNodes`
  (hive takes the ground furthest from the city, ~`SIEGE.hiveClaim` of it, some
  neutral ground is `empty`) and stays hidden until `node.seen` is set by
  `_updateScouting`. Garrison size follows the claim, not the kind.
- Hive-held nodes are forward staging: ~40% of a hive's muster appears there
  instead of at the nest. This moves pressure without adding volume, so taking
  that ground is worth doing for position. Note the feedback loop — the hive
  also captures undefended neutral nodes, which grows its staging. Watch for
  runaway on the larger maps.
- Income is credited automatically over `SIEGE.incomePeriod`. Coins on the
  ground come only from kills, node captures, and razed hives.
- Node forts (`Game._buildNodeWorks`) are created in `_buildLaneSystems`, which
  runs on BOTH found and restore — keep it a pure function of map + node, never
  `this.rng`, or lockstep peers desync. Each node gets one outpost at its flag;
  its palisade and towers are tier visuals, not separate plots. A clearing
  also gets one kiln plot at a fixed offset, id `8000 + node.id`. Plot ids come
  from a fixed base so they survive a reload. `plotLocked` gates anything with
  a `nodeId`.
- Field loot lives in `game.loot`, is scattered once in `_setupStart` (seeded),
  and round-trips through the snapshot. Pickup and drop are sim-side, so the
  drop key goes over the wire as a `drop` command like every other input. A
  hero's `pack` is separate from career `items`; mods are the sum of both, via
  `_refreshPackMods`.

## Maps and Cities

- The Labyrinth is one fixed authored dungeon in every game. It starts at the
  Last Lantern, offers two mutually exclusive choices across six bespoke room
  contracts, reconverges at Crown Gate, and ends at the Sunless Throne. A separate
  Pursuit Clock sends escalating packs from the entrance until they become a
  sustained flood. Clearing every required chamber opens the final boss fight;
  killing that boss is the only victory condition. Active room fights and
  blessing choices pause the Pursuit Clock.

- Every level names a landform (`theme.terrain`) and a city plan
  (`theme.city`). Both must stay unique per level — `scripts/map-check.mjs`
  fails the build if two levels share either, because that is exactly how the
  maps became interchangeable last time.
- `TERRAIN_SHAPES` in `src/terrain.js` paints a pattern (basins, ridged crag
  lines, barrow domes, a rift band with passes) and then thresholds it by
  COVERAGE QUANTILE, not by a fixed noise value. That is why a map is always
  playable however the noise landed: "19% of this planet is crag" holds either
  way. Change the pattern freely; change the coverage carefully.
- Nothing may be marooned. `_carveWarRoads` gives every hive a road toward the
  nearest site, and `_connectFrontier` floods from the heart site and bridges
  anything it could not reach. The check asserts every hive is reachable from
  every site — a marooned hive is an unwinnable campaign.
- The terrain renderer uses the elevation field. `TerrainField.heightAt()`
  converts terrain elevation to world height. `GameMap.groundY()` interpolates
  the rendered surface for units, structures, effects, and camera focus.
- Visual relief does not change tile walkability. Crag, water, and deep woods
  remain the simulation barriers. Keep that boundary explicit.
- `GameMap._buildDetail()` adds deterministic instanced set dressing. Keep prop
  placement seeded. Dispose owned geometry and materials when a map is removed.
- `CITY_PLANS` in `src/plots.js` is a radial silhouette `radius(t, R)` plus a
  gate list, both in the city's own frame where `t = 0` faces the hives. The
  rampart tracer walks one axis at a time, so any silhouette stays closed and
  4-connected. Gate-flanking towers are placed from the gate tile
  (`gateFlank`), never by angle offset — an angle offset lands outside the wall
  on a star or a throat.
- Founding levels the INTERIOR only (`d < radius - 2.2`). The rampart band is
  left as the land made it, and ring tiles that are impassable become free,
  indestructible wall. A wall plot's `tiles` are only the open tiles of its
  side, so barriers (which cost per tile) get cheaper on good ground. A plot
  may now have `gate: null` — use `plot.anchor` for build targeting and UI, and
  guard `plot.gate` before dereferencing it.
- Every gate gets two towers and a ward camp in `generatePlots`, not in the
  per-plan layouts; layouts only place districts and their signature towers.
  `map-check` asserts the ward kit, and asserts squads actually get OUT of the
  city under the attack stance — friendly units only pass buildings in
  `gateIds`, so a city whose gates the terrain closed would trap its own army.
- `TerrainField._findChokepoints` finds gaps 2-9 tiles wide pinched between
  impassable masses; `pickOuterWorks` turns the best three near the city into
  fence + watchtower plots. Outer works always carry a gate.
- The historical reasoning behind all of the above is in
  `docs/fortress-inspiration.md`. Read it before redesigning any of it.
- The check plays two real minutes of siege on every level's real terrain
  (lane graph, hive musters, the horde's walk to the walls). If you change map
  generation, run `node scripts/map-check.mjs --report` and read the numbers.
- Nothing auto-repairs. `plotAction()` returns `build | branch | repair |
  rebuild`, all funded through the same select-and-confirm card.
- Hives have real health, spit defenders when damaged (`defendT`), and blight
  the ground within `NEST_BLIGHT_R`. Units siege a hive even while its garrison
  swarms, unless something is inside `SIEGE_GUARD_R`.
- Campaign win: raze every hive, then break the boss wave — the map's
  champion plus an escort from `bossWaveCount()`. Loss: the Keep falls.
  Horde damage steps up with the map (`hordeDamageScale`); health does not,
  so shot-counts against walkers stay stable.

## Balance Status

Do not claim current completion times from the automated suite. The repository
does not run an end-to-end victory bot today.

Current automated guarantees:

- `scripts/balance-check.mjs` checks opening economy, upgrade payback, upgrade
  access, structure repair, construction refunds, continuous troop production,
  Threat, and campaign scaling invariants.
- `scripts/map-check.mjs` checks all five authored maps, early procedural
  planets, route reachability, city closure, gates, troop exits, expansion-fort
  spacing, loot, and two minutes of siege.
- Each authored level has a unique landform and city plan.
- Nest health and campaign multipliers rise across the authored campaign,
  one gradual step per Earth map. Each map closes on a boss wave.
- The four culture armies stay inside one power band, and every culture's
  trooper kills a walker in the same number of shots.
- Human playtesting is still the source of truth for difficulty and completion
  time.

Historical routing lesson:

- An older bot showed later maps finishing faster than level 1. The useful
  signal was hive-health damage per minute, not raw win time.
- Do not tune nest health, pressure, or Threat before you inspect lane topology
  and the number of troops that reach each hive.
- Hive capture of neutral nodes can compound pressure. Validate that behavior
  with human multiplayer tests before increasing it.

History worth keeping, so old mistakes are not repeated:

- An earlier build appeared to win level 1 in 13 minutes. That was a FALSE PASS:
  the lane graph was fragmented, routing failed, and units fell through to
  steering straight at the objective. Do not "fix" a regression by reverting the
  connectivity work.
- The long stall after that was three separate bugs, not balance. In order:
  routes joined at index 0 (a squad mid-lane was sent BACK to the node behind
  it, arrived, re-pathed, and oscillated forever — 114 of 114 units routed to
  the last hive with zero within 40 tiles of it); the stall detector asked "did
  it move" instead of "did it get closer"; and supply was a flat cap, so the
  player's power went flat while Threat rose and 26,000 gold sat unspendable.
- Two attempted fixes made things worse and were reverted: making the route
  outrank the chase, and narrowing the transit `seek` radius. Both caused squads
  to walk past everything and raze nothing.

## Multiplayer Runtime

- Supabase owns usernames, presence, rooms, room seats, chat, and invites.
  WebRTC carries match traffic. The backend does not run the simulation.
- The lobby shows signed-in usernames. It separates open rooms from active
  games. Open rooms support Join. Active games support Rejoin or read-only
  Watch.
- The room screen shows the host's mode, map, difficulty, hero, and player
  limit. Guests can select their own hero. Only the host changes match setup.
- The host cannot start until each listed player has a direct connection.
- A room records its multiplayer protocol and build version. Reject an old
  client before the client takes a seat or starts Watch.
- A guest must explicitly mark Ready after choosing a hero. Changing the hero
  clears Ready. The host owns START and is implicitly ready.
- Back from online staging is a real lifecycle action. The host closes an open
  room. A guest removes their seat. Do not replace this with screen-only
  navigation or an async unload handler.
  Campaign rooms also block levels that any seated player has not unlocked.
- Match startup uses a load barrier. Each guest sends `startReady` after the
  battlefield loads. The host starts window 0 after all guests are ready.
- The host sends a lockstep window about every 66 ms. Packets repeat four
  recent windows. The host stores 64 windows for exact repair requests.
- A guest buffers 3–10 consecutive windows. The target uses measured round-trip
  time and jitter. A guest requests a missing window every 180 ms until it
  arrives.
- The diagnostics chip shows route, round-trip time, jitter, buffer state, and
  device frame time. Use it to separate network catch-up from device stalls.
- Mid-game Rejoin is only for a previously seated guest. A stranger cannot
  create a seat after the match starts. A watcher never creates a seat.
- Invite copies `/?coop=<code>`. A friend opens it with no account and joins
  the same lockstep siege before the host starts. The link expires after two
  hours, caps at four players, and refuses a full lobby, a dead host, a bad
  code, a protocol or client mismatch, and a late join. Guests mark Ready.
  Campaign seats carry an unlocked level, and Start waits until every seat
  can play the chosen mission. `src/share-link.js` owns those rules.
  `src/share-bus.js` carries the WebRTC handshake and the deployment ICE list.

Key multiplayer files:

- `src/net.js`: WebRTC channels and connection diagnostics.
- `src/main.js`: host sequencing, startup barrier, repair, rejoin, and Watch.
- `src/online.js`: Supabase rooms, seats, roster refresh, and signaling.
- `src/multiplayer-readiness.js`: direct-connection readiness.
- `src/main.js`: guest load-barrier readiness and `startReady` handling.
- `src/multiplayer-eligibility.js`: campaign unlock checks.
- `src/multiplayer-pacing.js`: adaptive buffer and window history helpers.

Do not replace measured buffering with a fixed two-window buffer. Do not count
nonconsecutive windows as ready. Both changes cause repeated guest freezes.

## Failure Recovery

- `recoverableRestore()` catches a failed save restore. The UI removes the
  corrupt save and returns to the menu.
- `FrameGuard` catches an uncaught frame-loop error. The battlefield stops and
  shows a reload message. Do not hide the error and continue a damaged sim.
- `_construct()` validates the next tier before it changes plot state. Keep the
  operation transactional.

## Not Implemented

`docs/design-vision.md` describes folklore factions, world-placed missions,
and landmarks. Those systems are not built. The endless procedural campaign
maps are built and shipped. A persistent shared world is out of scope.

## Product Boundaries

- Google email is private login identity only.
- Public identity is the claimed `@username`.
- Never show email addresses or Google profile names in profile, lobby, chat,
  room, invite, or presence surfaces.
- Do not show fake rooms, fake players, fake stats, fake population, or seeded
  production activity.
- Empty lobbies should show a clean empty state.
- Do not point Zillions at Soshi, Weather.fun, or any other product backend.
- Do not restore old free-build RTS, asset-browser launcher, or debug profile
  surfaces.

## Gameplay Invariants

- The canonical hero roster is Scott English, Alexander Thomas, Danny
  Donovan, Turtle Voss, John Marlowe, Tiger Reyes, and Aaron Whitlock. Do not
  rename heroes from stale branches or summaries. `src/config.js` is the
  source of truth for keys, names, stats, and abilities.
- Scott, Alexander, and Danny have portrait and voice assets. The other four
  heroes intentionally use emoji portrait fallbacks and procedural sound until
  approved character assets exist. Do not invent asset paths for them.
- Movement orders are fixed to world/minimap orientation, not camera-relative.
- Right-click moves or attack-moves. Q, W, E, and R are the four abilities.
  Space centers the camera on the hero. Arrow keys and edge pan move the camera.
  WASD camera pan is an option in Settings → Controls.
- Camera yaw stays fixed during gameplay.
- There is no Build/Fight toggle. V dodges. Q, W, E, and R cast. Click a plot
  or building from anywhere to open its panel and order construction (B opens
  the nearest one). The price is paid up front. A builder walks to the plot
  and the timer runs while that builder is on site. The hero does not build
  or upgrade. N refunds the order. Select builders or a plot to use the
  command-row buttons: Economy, Defense, Troops, Workshop, Approve, Upgrade.
  Auto-attacks still run.
- Founding is the one order that needs the hero on the ground (decided by Alex,
  2026-11-30): the `found` command claims a town only while the hero stands
  on the town's ground — within `claimRadius(site)`, the site's rampart reach
  (src/plots.js `rampartReach`) — and the purse holds KEEP_PRICE; the claim
  settles over CLAIM_SECONDS and breaks if the hero leaves, dies, or loses the
  gold (src/claim.js, game.js `claimTown`/`_updateClaims`). The first claim to
  settle owns the town. Claims are part of the lockstep hash. The client may
  ride the hero to the flag and press the claim on arrival (main.js
  `_rideAndClaim`), but the sim never claims from afar. Everything else on the
  base stays proximity-free.
- Army stances are F1, F2, and F3. They stay off the number row.
- Upgrades must work from all sides of a building footprint.
- City camps/barracks must stay visually road-connected. The balance check
  verifies all three city camps exist and each has a dirt road edge.
- Army control is blended: squads fight automatically, but the player sets the
  global stance. F1 defends the city, F2 follows the hero, and F3 pushes the
  lanes. Do not add individual unit micro.
- Everything new must stay deterministic: seeded RNG and commands through
  `exec()`, or lockstep co-op desyncs. The lane graph is built from the map
  alone, with no RNG.
- Hero level-ups grant visible upgrade points. The player chooses Aura,
  Passive I, Passive II, or Ult Damage from the hero panel. Aura upgrades must
  stay visually obvious in world and reflected in affected ally/enemy stats.
- Campaign economy must be balanced against collectible gold.

## Key Files

- `src/game.js`: simulation, siege, economy, combat, save snapshots.
- `src/main.js`: renderer, input, camera, event FX, app orchestration.
- `src/runtime-guard.js`: corrupt-save recovery and frame-loop failure guard.
- `src/ui.js`: account gate, menus, HUD, lobby, minimap.
- `src/config.js`: heroes, buildings, items, levels, economy, siege.
- `src/terrain.js`: landform archetypes, city sites, hive lairs, node features.
  No three.js import — keep it that way, `scripts/map-check.mjs` runs it in Node.
- `src/map.js`: map rendering only (terrain mesh, foliage, minimap).
- `src/plots.js`: city plans, ramparts, gates, build plots.
- `src/lanes.js`: lane graph, node routing, squad waypoints.
- `src/auth.js`: Supabase auth, username, profile/save/stat sync.
- `src/online.js`: account-backed room, lobby chat, friends, and game chat adapter.
- `src/multiplayer-*.js`: readiness, eligibility, startup, and pacing helpers.
- `api/`: Vercel routes.
- `supabase/schema.sql`: schema and RLS source of truth.

Signed-in social state belongs in Supabase: `lobby_chat` for global lobby chat,
`friendships` for friend requests and online state, and `room_chat` for both
setup-room chat and in-game team chat through the `channel` column. Vercel Blob
is not used.

## Required Checks

Run these before claiming a change is good:

```bash
npm run check
git diff --check
jq empty assets/audio/manifest.json
jq empty assets/audio/click-pack/index.json
jq empty assets/audio/faction-voice-pack/index.json
jq empty assets/audio/sfx-pack/index.json
```

For gameplay work, also run a browser smoke on local and production when
practical. Cover account gate, username display, city founding, building,
upgrade from all sides, camera edge follow, attack visibility, lane pushes,
hive musters, and lobby empty/real-room behavior. For multiplayer work, use two
real browser sessions. Verify roster stability, setup visibility, start gating,
guest loading, Watch, Rejoin, catch-up diagnostics, and simulation progress.

### 2026-11-23 balance revision

Keep combat tuning separate from reward progression. `rewardMult` preserves
production item levels, Alloy and score on Earth maps 3–5, the frontier and Brutal. Ambient
creep counts and starting garrisons also remain unchanged: their random draws
precede loot scatter. Frozen production loot fixtures guard pending reports.
The server retains the old Threat plausibility envelope for in-flight matches.

Opening hive growth and surge counts remain unchanged because lowering them
also cut combat income and delayed automatic builders. Later-map pressure,
culture breakpoints and boss escorts carry the balance change. Black Vale uses
1.5 body pressure after 1.32 produced long stalemates in automated runs.
These bots test completion and routing; they do not establish human win rates.

A defender whose formation slot is covered by new construction now holds its
reachable adjacent tile instead of oscillating through fallback detours.
Protocol 15 prevents mixing the new simulation with older peers. Refresh and
recreate old rooms before playing together; existing account progression stays.
