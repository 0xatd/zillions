# Architecture

This document explains the current Zillions runtime. It describes shipped
code. It does not describe future product plans.

## System Boundary

Zillions has three runtime layers:

1. The browser runs rendering, input, UI, and the complete combat simulation.
2. Supabase stores durable account and multiplayer coordination data.
3. Vercel serves the static application and same-origin API routes.

The production backend is not server-authoritative for combat. It is
authoritative for rewards: signed-in XP, levels, loot, Salvage Alloy, and
stats are granted only by `api/match-result.js`. Daily Siege scores are the
exception that is checked before they are written: `api/daily.js` replays the
input log and compares the final lockstep hash. Shared replays are the same
input log, stored by `api/replay.js` and played back in the browser.

## The Underkeep

The title links to `underkeep.html`. Its modules live in `src/underkeep/`.
The [dungeon guide](underkeep.md) describes the rules and reconnect behavior.

- `app.js` owns the page, lobby and result transitions. `play.js` owns
  the clock, animation loop, sound, input and disposal for one round.
- `session.js` admits seats, waits for the field and tracks rematch votes.
  `transport.js` uses the shared signaling hubs for discovery and ICE
  negotiation. One ordered WebRTC channel per guest carries gameplay.
  Signaling and tab recovery both use generation 2. Earlier clients cannot
  replay the new hold order or the revised targeting rules.
- `round.js` validates controls and rebuilds the match from its seed,
  four hero choices, bot flags and numbered input log. `sim.js` runs
  fixed 50 ms steps. Only the host sequences orders and substitutions.
- `map.js` supplies the arena, minimap and briefing. `heroes.js` supplies
  abilities and equipment. `command.js` and `scene.js` read the same game
  state. They share Highmere art and controls with the story.
- `records.js` handles local cosmetic titles and recent results.
  Dungeon rounds never enter the account settlement path.

## Fen’s story

The title links to `crown.html` and loads no story code in a Briarford
match. The browser owns the solo simulation and checkpoints.

- `src/crown/chronicle.js` supplies both the story and `storyboard.html`.
  The illustrated book runs without a renderer, a save or a network client.
- `film-script.js` selects dialogue and shots for the recorded route and
  companion. `film.js` owns playback, captions and skip. `film-render.js`
  loads on demand and owns one Three.js renderer per viewing. `film-audio.js`
  shares the battle mute preference and the three knocks. No battle time
  passes during these scenes. A win commits before its closing film.
- `journey.js` validates three local slots under `zillions:fen:1`. A revision
  check protects later progress in a second tab. Room wins and choices save
  immediately. Reloading during combat restarts the room. River Gate saves
  the six item slots alone. Later checkpoints also save XP, level and gold.
  Each cleared room after the gate also records its entry pack. Mission
  replays rebuild the route and upgrades up to entry. Older records borrow
  the current pack. The gate always starts empty.
- The title links a returning slot to `crown.html#missions`. `chapters.js`
  hides future rooms until the player resolves the preceding story and gift.
  `campaign.js` keeps the replay in memory and bypasses checkpoint writes
  on difficulty changes, retries and battle outcomes.
- `river.js` defines River Gate's grid, banks and decks for navigation,
  rendering and the minimap. `command-field.js` and `scene-target.js`
  share camera recovery and visible unit targeting with The Underkeep.
- `campaign.js` owns the screen transitions, dynamic battle imports, animation
  loop and disposal. The command layer sends orders to `sim.js`. Combat uses
  fixed 50 ms steps, seeded random numbers and serializable state. The scene
  reads that state and owns GPU resources. No commands enter the peer protocol.
- The `highmere-*.js` builders in `src/captains/` supply the shared faces,
  armor and silhouettes for Fen, Pell, Nix and Vesper. The Hall and the
  campaign keep the motion controllers and equipment for their own moves.
- Use `node scripts/crown-style-review.mjs` for the desktop art comparison.
  The script stages the actual company models and runs both combat modes
  in a temporary browser profile. Only the review script injects a checkpoint.
- Run `node --test tests/crown-*.test.mjs`, then
  `node scripts/crown-command-browser.mjs` and
  `node scripts/crown-campaign-browser.mjs` in Chromium. The browser checks
  accept `CHROME_PATH` and a static build directory in `QA_SERVED_ROOT`.

## Browser Startup

`index.html` loads `src/main.js` as the application entry point.

The startup flow is:

```text
index.html
  -> src/main.js
     -> title word list over the live planet
     -> account sign-in, or guest play
     -> character select
     -> leader roster → Enter World (campaign); Other battles is secondary
     -> mission setup and staging
     -> deterministic siege
     -> results, then back to the overworld or play hub
     -> Three.js render loop
```

`src/nav/router.js` owns the menu route stack, back, the one modal, the toast
queue, and which routes can open during a match. `src/shell-state.js` re-exports
that router. Character select sets the active character. The secondary mode browser reads
`src/modes.js`. Menus are temporary overlays. The campaign overworld is that
menu's star system. The persistent living world stays removed.

`src/main.js` composes the system. Keep domain rules in smaller modules when a
module already owns that rule.

## Module Ownership

### Simulation

| File | Ownership |
| --- | --- |
| `src/game.js` | Deterministic game state, commands, combat, economy, buildings, snapshots, and restore |
| `src/builders.js` | Shared colony crew orders, job planning, travel, refundable construction escrow and recovery |
| `src/config.js` | Heroes, levels, plot definitions, items, balance constants, and `levelById()` |
| `src/lanes.js` | Deterministic lane graph and route data |
| `src/flowfield.js` | Flow-field pathfinding |
| `src/multiplayer-windows.js` | Lockstep window helpers |
| `src/multiplayer-pacing.js` | Adaptive buffer targets and repair history |
| `src/multiplayer-readiness.js` | Direct connection readiness |
| `src/multiplayer-eligibility.js` | Campaign unlock eligibility |
| `src/items.js` | Item bases, weapon blocks, affix pools, damage types, and deterministic item generation from a key |
| `src/vendor.js` | Deterministic stock and valuation; mutation helpers are offline-only |
| `src/economy.js` | Signed-in economy client, fail-closed mutations, offline legacy archive, and snapshot projection |
| `src/crafting.js` | Pure crafting recipes, socket rules, revision checks, costs, and mutation proposals |
| `src/skilltree.js` | The Lattice: sector table, seeded tree generation, allocation rules, and the resolved payload |
| `src/keybinds.js` | The control scheme: every action, its default key, and rebinding |
| `src/pointer-lock.js` | Match pointer lock, the software cursor, and retargeting of existing pointer input |
| `src/lockstep-hash.js` | The per-window state hash every peer compares to detect divergence |
| `src/share-replay.js` | Shareable replay document, simulation version gate, and headless playback |
| `src/meta.js` | Guest (offline) Alloy ledger, the meta-upgrade tree, and threat tiers |
| `src/match-rewards.js` | Pure match-reward rules shared by client and server: report validation, loot-key proofs, quest re-evaluation, XP, Alloy, item rows |

Simulation code must produce the same result on every peer. Add all new state
to snapshots when the state can affect later simulation.

### World Generation and Rendering

| File | Ownership |
| --- | --- |
| `src/terrain.js` | Deterministic terrain field, elevation, sites, nodes, and chokepoints |
| `src/colony-roads.js` | Deterministic built-footprint-aware courtyard, gate and frontage street network |
| `src/colony-art.js` | Ground-following main/service paving and clearance-checked cliff defenses |
| `src/rampart-art-plan.js` | Presentation-only wall panels, clipped corner joins and gate support fitting |
| `src/plots.js` | Colony plans, ramparts, gates, districts, and outer works |
| `src/map.js` | Three.js terrain geometry, relief, colors, rocks, and set dressing |
| `src/landscape-art.js` | Seeded instanced forest kit, edge outcrops, shrubs, fallen timber and shore reeds |
| `src/environment-art.js` | Painted world-space materials, terrain control maps and animated shallow/deep water |
| `src/tactical-visuals.js` | Tactical presentation helpers, post stack, and graphics presets |
| `src/presentation.js` | PBR material tier, color pipeline, and room image-based lighting |
| `src/graphics-quality.js` | Low, medium, high, and auto graphics presets. Render-only |
| `src/instance-cull.js` | Per-instance frustum cull for static instanced props |
| `src/unit-impostors.js` | Distant-unit stand-ins |
| `src/static-batch.js` | Merged static meshes and instanced bridges |
| `src/perf-hud.js` | Dev-only frame, draw, triangle, and sim-time overlay |
| `src/horde-art.js` | Per-type instanced zombie models and the shared horde writer |
| `src/unit-art.js` | Procedural troop and hero rigs with animatable limbs |
| `src/building-art.js` | Colony-kit building meshes (authored GLB dispatch + procedural fallback) |
| `src/assets.js` | Asset loading and asset paths |
| `src/asset-base.js` | GLB host, remote-then-local fetch, and non-GLB rejection. Presentation only |
| `src/marine-hero-art.js` | Marine-hero manifest, Low-preset LOD choice, and two-handed arm pose. Presentation only |
| `src/audio.js` | Music, voice, and sound effect playback |

Terrain walkability belongs to the simulation. Visual relief must not silently
change walkability.

The default colony GLBs live under `assets/kit/european/`, generated from
`tools/art/toy_kit/frontier.py` for buildings and defenses. Legacy shared units
and props still use `european.py`. The culture registry selects builders without
changing simulation IDs.

Additional authored unit and building models live under `assets/art-slice/`. Their source
and export contract is in `docs/art-pipeline.md`. `src/assets.js` loads each GLB
and `src/main.js` binds named moving parts. Missing GLBs fall back to the
procedural renderer and must not stop a match from starting.

`src/asset-base.js` is the one GLB host. The default is the public R2 bucket
`zillions-assets` at `https://pub-cf11595eb9c04887b6187ec78f8dcbd5.r2.dev`.
Request paths stay the repo-relative paths (`assets/art-marines/hero_sniper.glb`).
Remote URLs add `?v=` from `GLB_ASSET_VERSION`. Object keys stay stable and
the one-year cache header stays. Bump the version when replaced bytes must
reach players who already cached the previous URL.
Override that host with `?assetBase=`, `window.ZILLIONS_ASSET_BASE`, the
`zillions-asset-base` meta tag, or `ZILLIONS_ASSET_BASE` under Node. An empty
`?assetBase=` uses this origin only. A failed response or a body that is not a
GLB, including a Git LFS pointer served with HTTP 200, is discarded. The same
path is then loaded from this origin. If that also fails, the procedural model
or the existing hero mesh is used. The game does not throw. `assets.taborlin.co`
is the planned custom domain and is not attached yet.

`assets/art-marines/` hero files for Rykus (`marineHero_sniper`), Tynor and Draco
are registered the same way. The full GLB is the manifest path. The Low graphics
choice loads `*_lod1.glb` and falls back to the full file if that LOD fails.
Medium, High, and Auto keep the full file. `.gitattributes` still tracks `*.glb`
with Git LFS, except the two compact marine-kit files that are ordinary Git
blobs. Removing the LFS rule for GLBs is a follow-up. Do that only after the
bucket is populated and a production response for a hero file starts with `glTF`.
Until then a remote outage still needs the same-origin file, and those two kit
files must not turn back into pointer text.

### Application and UI

| File | Ownership |
| --- | --- |
| `src/main.js` | Runtime composition, render loop, input, save flow, co-op sequencing, and Watch |
| `src/ui.js` | Menus, setup, staging, HUD, and overlays. Markup is `src/shell-markup.js`. |
| `src/hud-commands.js` | Hero-select gesture and the stance-or-build command row. UI only. |
| `src/nav/router.js` | Route stack, back, modal, toasts, and match-allowed routes |
| `src/modes.js` | Play-hub mode registry |
| `src/shell-state.js` | Re-export of the navigation router |
| `shell.css` | Menu tokens, glass panels, and HUD lanes |
| `src/match-outbox.js` | Signed-in match reports the server has not confirmed yet, resent with the same requestId |
| `src/runtime-guard.js` | Fatal frame-loop recovery |
| `style.css` | Application layout and visual styles |

### Account and Multiplayer Services

| File | Ownership |
| --- | --- |
| `src/supabase.js` | One shared Supabase client and write timeout |
| `src/auth.js` | Google sign-in, username, profile, cloud saves, and read-only hydration of server stats and character progress |
| `src/online.js` | Rooms, seats, roster refresh, chat, presence, and signaling |
| `src/lobby-reliability.js` | Room-card setup, stale seats, rejoin grace, and desync recovery rules |
| `src/tab-session.js` | Per-tab commander id and the lobby lease |
| `src/share-link.js` | Invite-link seats: expiry, full lobby, host left, and late join |
| `src/share-bus.js` | Share-link signaling: same-browser channel, realtime broadcast, and presence |
| `src/room-relay.js` | Private signed-in room relay, acknowledgments and reconnect topics |
| `src/net.js` | WebRTC channels, packets, route data, latency, and jitter |
| `src/backend.js` | Same-origin Vercel API client |
| `api/auth-config.js` | Public auth configuration route |
| `api/match-start.js` | Issues signed, single-use match tickets (seed, room) |
| `api/match-result.js` | The only grant path for signed-in XP, levels, loot, Alloy, and stats; keeps input logs of leaderboard candidates |
| `api/economy.js` | Market, stash, equipment, and Forge transactions |
| `api/account-upgrades.js` | Account upgrade tree purchases, one-time local import, paid Lattice rewire |
| `api/replay.js` | Stores and reads a shared replay. Guests may upload. |
| `api/replay-page.js` | HTML for `/r/<id>`, including Open Graph tags |

`supabase/schema.sql` defines the durable schema.

Co-op rooms support one to four players. The first player hosts the room.
By default the mission uses host-sequenced lockstep. A dropped player can rejoin during a grace
period; the host sends its snapshot and the guest resumes that frame. If a
window hash disagrees, the host sends the same snapshot before the match is
abandoned. The simulation rules do not change.

## Deterministic Simulation

The host orders commands into windows. Each peer executes the same window in
the same order.

```text
player input
  -> transport command
  -> host command window
  -> repeated recent windows
  -> guest consecutive-window buffer
  -> Game.exec()
  -> identical simulation tick
```

The host sends a window about every 66 milliseconds. The host keeps 64 recent
windows. A guest requests an exact missing window until the host repairs the
gap.

Do not resume a guest from nonconsecutive windows. A gap must stop execution
until the missing window arrives.

## Host snapshot experiment

In each tab, set `sessionStorage.setItem('zillions.hostSnapshots', '1')`
before hosting or opening a Custom Games invite. Use the same tab for a
reload. Remove the key to opt out of future matches. The host checks each
guest’s capability against its current session. One to three roster entries
can use this path. A mixed lobby starts in lockstep. An active snapshot
match rejects a replacement tab without the capability. Account rooms, Watch,
ordinary saves, reward validation and the default protocol stay unchanged.

`src/main.js` keeps the Ready and loading barriers. After launch, only the
host advances combat at 30 ticks per second. `src/host-snapshots.js` accepts
numbered inputs for the transport’s seat, validates them with `guestCommand`,
and records executed commands in the host’s normal replay log. A gap in one
guest’s sequence holds only that seat’s later commands. The guest repeats
pending inputs until the host acknowledges them. If the queue fills, the
guest keeps the latest movement direction, including a key release, until
an acknowledgment frees space.

Every six ticks the host captures a complete `Game.snapshot()` and compresses
it once for all recipients. There is one encoder job at a time. A busy
encoder skips a periodic capture and prioritizes the final result. Each
recipient can discard a partial or old frame and use the next complete one.
The final frame carries the outcome and repeats for up to 3.2 seconds unless
acknowledged. A connected guest that missed every retry can request that
frame again while the host remains on the results screen.

Guests restore the host state into the mounted battlefield. They interpolate
remote actors over 200 milliseconds and predict only direct movement of their
own hero. The next snapshot corrects position and state, then replays pending
directions. Click orders, abilities, purchases and damage wait for the host.
A warm correction keeps the input sequence. A replacement connection gets
a fresh sequence and the same seat. The canonical snapshot format stays
unchanged. Hosted games have no persistent Resume or host migration.

Run `node tests/host-snapshots.test.mjs` for controlled loss, duplicate and
reordered inputs, restore and interpolation. Run
`node scripts/coop-e2e.mjs --custom-roster --startup-only --host-snapshots --transport-only`
for two isolated Chromium clients on the local relay. The latter disables
GPU drawing and WebRTC, measures application payload bytes per simulation
second, and times capture and restore. Compression and decoding times include
asynchronous waits. Large late battles and constrained networks still need
profiling before a broader rollout.

## Multiplayer Room Flow

Supabase coordinates the room. Private Realtime carries signed-in player traffic.
Invite-link rooms prefer WebRTC and fall back to Supabase Realtime lockstep
when the data channel cannot open. Guest page nonces reject old mailbox
messages without assuming synchronized clocks. Ready remains an explicit vote.

```text
create or join room
  -> validate protocol and build version
  -> reserve or restore a seat
  -> open private per-sender relay channels
  -> verify each connection in both directions
  -> verify campaign unlocks
  -> collect guest Ready state
  -> run shared countdown
  -> load battlefield on each peer
  -> collect startReady from each guest
  -> start lockstep window 0
```

The host must cancel startup if a player disconnects or becomes ineligible.

Watch mode does not create a player seat. Mid-match Rejoin only restores a
seat that the same account owned before disconnect.

## Share link

Invite copies one URL (`/?coop=` plus a code). The friend opens it with no
account and takes the next hero seat. Signaling uses a same-browser channel
and, when the account backend is reachable, the existing Supabase realtime
broadcast. The lockstep simulation is unchanged.

A link admits players only before the host starts the siege. After that it
answers `started`. The hero list is fixed at lockstep window 0, so a new hero
mid-fight is refused. The link also refuses an invalid code, a link older than
two hours, a fifth player, a different protocol or client version, and a host
who has left or gone quiet. A dropped hero is not given to someone else.

Each seat carries the campaign level that browser has unlocked. The host
cannot start a later mission while any seat is short of it. Guests mark Ready
after choosing a hero. A hero change or a host setup change clears Ready.
Start stays disabled until every friend is connected and Ready. Share sessions
load TURN servers from `/api/auth-config` even when the player is not signed in.

## State Ownership

| State | Owner |
| --- | --- |
| Combat, units, buildings, loot, and Threat during a match | Browser `Game` snapshot |
| Current peer commands | Browser lockstep over private relay or WebRTC |
| Account and public username | Supabase |
| Cloud saves (resume snapshot) | Supabase |
| Character level, XP, career stats | Supabase `game_characters`, written only by `apply_match_result()` |
| Account upgrade tree | Supabase `account_upgrades`, written only by `account_upgrade_mutate()` |
| Stash, equipment, Alloy wallet | Supabase `item_instances` / `player_wallets`, written only by service-role RPCs |
| Games, wins, kills, campaign progress, relics, quests | Supabase `player_stats`, written only by `apply_match_result()` |
| Match history and report idempotency | Supabase `match_history` / `match_reports`, written only by `apply_match_result()` |
| Character appearance, Lattice, selected character | Auth user metadata (client-writable; cosmetic and build data only) |
| Rooms, seats, chat, and signaling | Supabase |
| Guest (offline) progress | Browser local storage only, never uploaded |

## Match Results

When a signed-in match ends, the client never grants anything itself.

```text
POST /api/match-start           signed single-use ticket: user, mission, seed, room
  -> new Game(..., { rngSeed })   ticket seed; commands logged with their tick
victory/defeat event
  -> Main._matchReport()          what the client claims (buildMatchReport)
  -> match outbox (localStorage)  survives a closed tab; same requestId on resend
  -> POST /api/match-result       bearer token verified with Supabase auth
       -> validateMatchReport()   bounds vs duration, map, level unlocks
       -> verifyLootKey()         every pack key re-derived from the map seed
       -> evaluateQuests()        quests re-run on the reported counters
       -> verifyTicket()          HMAC, expiry, user, mission; room from ticket
       -> server clock            duration fits time since the ticket
       -> reviewReasons()         bests / suspicious runs keep their input log
                                  for a later leaderboard check (no replay)
       -> co-op room check        reporter must be a seated room participant
       -> computeMatchRewards()   XP, levels, items, Alloy, stats
       -> apply_match_result()    one transaction: idempotency, rate limit,
                                  duration clock, CAS on progress_revision,
                                  quest/item dedupe, stash cap, wallet credit
  -> end screen shows exactly what the server returned
```

A replayed `requestId` returns the stored response and grants nothing. A
player can report one result per co-op room. Reports are rate limited and must
fit inside the wall-clock time since the match ticket was issued. Combat
counters are still client claims, bounded but not replayed; see
`docs/backend.md` and `docs/leaderboards.md`.

## Gear, the Lattice, and Meta

`src/items.js` owns gear. An item is a string, and the string can be a seed:
`scatter_mk2:7f3a91:62:2` is base, roll seed, item level, and rarity.
`resolveItem()` turns the key back into the full item and is pure, so the same
key produces the same affixes on every peer and every reload. Nothing is stored
but the key, which is why rolled loot needed no change to the snapshot, the
hero pack, the drop command, or the profile blob. A key with no `:` resolves
from the authored `ITEMS` table in `src/config.js`; those items are the
signatures of the system and every profile written before it keeps working.

Local and global mods stay apart. A weapon's own `+% damage` scales that
weapon; the same roll on a coat scales the hero. `applyLocal()` folds the local
bag into the weapon exactly once.

`src/skilltree.js` owns the Lattice, the shared passive tree every persistent
character allocates into. The tree is generated from a fixed seed and a
nine-sector table rather than hand-authored, the same way `terrain.js` and
`lanes.js` generate their structures. Traces, relays and
attribute nodes are bags of numbers on the mod keys `itemMods()` already
speaks. Doctrines are flags: `src/game.js` owns each rule in simulation code,
because a node cannot ship behaviour without breaking snapshot restore and
lockstep.

Both modules resolve to numbers before a run starts. `characterCamp()` folds
gear, the Lattice, and each weapon set into flat bags, and the simulation never
queries an item, an affix, or a tree node while it runs.

`src/meta.js` holds the guest (offline) Alloy ledger. `runScore()` in
`src/game.js` folds a finished run into one score and `awardRun()` converts it
into local Alloy for guests. Signed-in Alloy comes only from
`matchAlloy()` in `src/match-rewards.js`, credited by the server.

Campaign maps past the five authored Earth missions are generated by
`levelById()` in `src/config.js` from the level number alone, so every peer
builds the same map without shipping data.

## Save and Restore

`Game.snapshot()` must include all state that changes future results. Examples
include temporary units, active ability zones, custom combat stats, node
ownership, loot, and random generator state.

`Game.restore()` must create the same future simulation as an uninterrupted
run. `scripts/sim-determinism-check.mjs` and
`scripts/hero-ability-restore-check.mjs` enforce this rule.

If restore fails, the game removes the corrupt save and returns to the menu.

## Map Generation

Each authored mission selects one landform and one colony plan.

`src/terrain.js` creates terrain, elevation, sites, hives, nodes, and
chokepoints. `src/plots.js` fits the colony plan to the selected site.
`src/map.js` renders the resulting relief.

The local-only Castle Defense Terrain Study bypasses procedural carving.
`src/castle-reference.js` reads the registered raster, applies explicit filmed
surface corrections, then fits founding sites to existing ground.
`src/castle-reference-relief.js` combines the independent `castle-detail-*`
quadrant modules in one graded elevation pass. Quadrant observations are
evidence metadata, not automatic resource, event or enemy-spawn rules.
See `docs/castle-reconstruction-implementation.md` for fidelity and verification.

`src/fog-of-war.js` selects living allied heroes and troops plus standing colony structures, including the keep and ramparts (not scaffolds, ruins or distant objectives). `src/main.js`
renders the presentation-only world shroud. `src/ui.js` applies the same
source list to the minimap. Fog must not add simulation state or commands.

Natural water, crag, and deep woods can replace built rampart sections. Gates
must remain reachable. Friendly troops must be able to leave the colony.

Run `node scripts/map-check.mjs --report` after a map-generation change.

## Failure Behavior

- Supabase writes fail after the configured eight-second timeout.
- Room actions show actionable errors and permit retry.
- A missing lockstep window triggers an exact repair request.
- A dropped peer shows per-player connection state.
- A fatal frame-loop error stops the battlefield and shows a reload action.
- A corrupt save returns the player to the menu.

Do not hide these failures or continue with partial state.

## Extension Rules

When you add a system:

1. Put the rule in the module that owns the state.
2. Define the state owner.
3. Define snapshot behavior.
4. Define multiplayer behavior.
5. Define failure behavior.
6. Add a committed check.
7. Update this document if module ownership changes.

## Reusable map-kit prototype

See `docs/reusable-map-kit.md`. `src/map-kit.js` owns piece/prefab contracts,
rotation, connections and authored-layout collision/elevation compilation.
`src/fortress-plan.js` composes Black Vale site0; `map-kit.html` and
`map-kit-page.js` provide local placement, route testing and JSON roundtrip.
Campaign loading of workbench exports is not implemented.

### Mission arrival presentation

`main.js` owns the optional fresh-solo campaign arrival and its camera distance.
`ui.js` renders mission identity and the skip action. The four-second sequence
blocks local simulation advancement and commands, never multiplayer startup.
It is not serialized. Resumed games and reduced-motion users bypass it. The
existing loading screen remains separate and clears on both success and failure.

## Chapter campaign (2026-11-22)

`src/chapter.js` owns cosmetic normalization, five-city presentation and
leader unlock thresholds. `player_stats.campaign_cleared` remains authority;
there is no second conquest ledger. Auth metadata stores chapter name, colors,
insignia and founder ID, plus companion identity links on existing character
records. Capacity is fifteen: eight legacy characters plus seven companions.
Recruitment uses the existing server character-registration/economy path;
repeat recruitment selects the same deterministic per-account character ID.
Founder models remain customizable; named companions use their named hero kit.
No new simulation/snapshot format, database migration or reward grant path.

Chapter/founder/recruit writes suspend older auth hydration while in flight;
otherwise USER_UPDATED can replace a founder just created locally with the
previous roster. A behavioral regression and live create/reload smoke cover
this race. Campaign setup binds the chosen roster leader and announces changes
through the existing multiplayer hero-pick path when switching modes.

## Multi-ability runtime (roster expansion)

`hero-abilities.js` owns the six-slot/cooldown compatibility contract.
`hero-kits.js` owns authored core kits, registered by `config.js`.
`hero-spells.js` owns deterministic targeted spell execution and pending effects.
`game.js` integrates updates, snapshots, upgrades and attack hooks; no DOM timer
may resolve a spell. Legacy single-ability leaders retain their Q action.
`lockstep-hash.js` covers cooldowns, mana, charges, pending effects and hit history.
Protocol 14 rejects older rooms; snapshot 13 is written and snapshot 12 can be
read with empty additional slots. Old clients reject the new snapshot version.

Point/enemy spells enter a target-selection mode. Pointer selection emits the
same cast command as other input; Escape cancels before spending resources.
The sim checks range, visibility for unit targeting, mana and cooldown before
accepting a cast. The host sanitizes guest slots and target coordinates.

### Persistent friend parties

`src/friend-party.js` owns the guarded Supabase RPC client and invite parsing.
`src/friend-party-ui.js` owns the compact chapter modal and bounded-lifetime
refresh loop. Closing it stops polling. `src/main.js` connects its actions to
existing private-room creation/joining. The party never simulates combat.

Chapter -> private party -> existing room -> Ready -> lockstep siege -> same party.
A failed party request leaves the old room system available. A room that finishes
or becomes stale is no longer offered as the next match; membership survives.

## Hero hit feedback

`src/hit-feedback.js` draws up to 24 short-lived hero damage labels. Gold `!` labels
identify the existing attack critical roll. Shot metadata reports primary target
HP loss after mitigation, before follow-up ability damage. It does not add RNG
rolls, change combat math or pause simulation. Fog hides labels; expired labels
and match teardown dispose textures/materials. Spell/range indicators and HUD
layout remain unchanged. This replaces only the hit/crit portion of PR #124.

## Music and ambience

`src/audio-beds.js` owns the lazy-loaded CC0 score salvaged from PR #132.
`AudioSys` shares its context/master limiter with beds. Existing music and master
settings control them; combat SFX remain procedural and hero-local. Base warnings
remain global and duck beds. Failed tracks keep procedural fallback; late loads
cannot switch the current scene. Source records: `assets/audio/cc0/LICENSES.md`.

### Hero attack timing

`src/hero-attacks.js` owns hero wind-up, release, recovery and in-flight damage. `Game` owns orders and movement, invokes the attack clock, and snapshots its state. `main.js` renders wind-up from simulation state and tracks projectile flight against the simulation clock. Autonomous squads retain the existing unit attack path.

## Signed-in player relay (protocol 26)

`src/room-relay.js` carries player-room lockstep messages over private Supabase
Realtime channels, one authenticated sender and recipient per connection.
Migration `20261126000100_private_room_relay.sql` requires both player seats
and a host endpoint. Outsiders cannot receive; recipients cannot publish as
the sender. Each reconnect uses a new UUID topic. Packets are acknowledged,
retried and deduplicated; missing activity closes the connection. Ready and
the all-loaded start barrier are unchanged. Watch still uses WebRTC and may
need TURN on restrictive networks. The backend does not simulate combat.

### Battlefield loading and GPU diagnostics

After a snapshot rebuild, guests and watchers drain large consecutive command
backlogs at up to twice normal simulation speed, easing back to the adaptive
jitter buffer. Every fixed tick and command still executes; missing-window
gates and the per-pump work cap remain unchanged.

Live startup builds presentation without advancing the simulation, awaits
`renderer.compileAsync`, and presents the initial scene before sending loaded.
The loading gate stays visible during this work. Normal rendering does not
request synchronous shader diagnostic logs. Add `?shaderDebug=1` when debugging
a shader; those driver queries can stall SwiftShader for many seconds.

`node scripts/coop-e2e.mjs --profile-render` measures frame, render, GL-call and
event-loop timings through the rendered stress/reload check. `--startup-only`
is a diagnostic subset, not a full co-op pass. `--transport-only` disables
GPU draws and must never be reported as rendered performance evidence.

`node scripts/party-e2e.mjs --live --url <candidate-url>` uses disposable real
accounts and native candidate API handlers. Supply Supabase credentials through
the environment; never commit them. It buys an opening building, waits for a
real defeat, checks results and starts another match with the same group.
The optional `--transport-only` flag isolates networking from GPU work.

Invite startup acknowledges `began` only after the original battlefield load
finishes; repeated start packets cannot release the host early. Refreshing a
host during play ends that invite rather than advertising a lobby without a
simulation. The autosave remains available through the normal solo Resume
path. A pre-match relay guest exits to a host-left notice after the receipt
and presence liveness timeout instead of waiting indefinitely.

Protocol 26 adds per-attempt invite startup IDs. A disappearing or replaced
seat cancels the whole pending attempt, clears Ready and publishes the canceled
ID in subsequent lobby snapshots. Affected guests reload into the same lobby
with fresh page nonces and rebuilt player assignments; stale begins and acks
cannot release the new start barrier. No player is silently removed from an
already prepared simulation. Account-room relay packets are reassembled and
delivered in sender order, including after loss/retry, with a bounded reorder
buffer. A later Stop cannot be overtaken by a retried movement command.

## Leader entry shell

The roster and six-step creation flow live in `src/ui.js` and
`src/shell-markup.js`. `src/nav/router.js` owns menu history and live-match
guards. `src/leader-archetypes.js` is disabled roadmap metadata, not game kits.
See `leader-navigation.md` for current boundaries.

`src/custom-categories.js` assigns presentation categories to admitted maps; it does not register levels or alter simulation or online eligibility. Campaign and explicitly designated Iron Rain maps may share a simulation mode.

## Standalone game presentation

The primary action launches Briarford as standalone Custom Game 1000008.
The browser lists 13 other scenarios. The Iron Rain tab still launches The
Long Siege. `src/title-siege.js` owns the launcher and parses invites locally.
`src/scenario-journey.js` defines the suggested order and objective summaries.
`src/local-scenarios.js` keeps solo progress separate from account progression.

### Conquest

- `src/briarford.js` gives each of the twenty captains a field name,
  portrait and class. Keep the underlying keys for saves and packets.
  Conquest names are separate from campaign identities. The Hall, hero
  recommendations, room and battle report use those same field identities.
  `src/hero-hall.js` and `src/hero-stories.js` provide the roster and lore.
  Read rank numbers from live ability definitions. `src/hero-stage.js` uses
  the same articulated models in `src/captains/` as the game. Clips in
  `src/hero-film.js` load only on request and release the media on close.
- `src/solo-teams.js` owns optional local matchups and seat swaps. The
  solo practice mode in `src/hero-practice.js` starts at level four.
  `src/hero-combos.js` checks the player's own actions against game events.
  `src/mastery-drills.js` stages a partner or rival in optional practice
  and grades only confirmed gains. Practice never issues a ticket, persists
  results or joins a room.
  Start guided match uses regular Casual solo rules and records.
  `src/guided-start.js` waits locally for an opening command. The paired
  march uses the normal post and ally call callbacks at frame zero.
  `src/conquest-hud.js` pairs the instruction with its destination.
  `src/field-waypoint.js` uses public coordinates and already visible hero
  labels to place the marker. Guidance enabled from the solo pause menu
  skips the opening card. Guide state lives outside saves and replay inputs.
  The entry, orders and HUD checks are `scripts/briarford-entry-browser.mjs`,
  `scripts/conquest-guide-browser.mjs` and `scripts/conquest-calm-browser.mjs`.
- `src/briarford.js` orders peers by
  room seat before start. `src/conquest.js` owns the fixed pairs, home camps,
  neutral guards, team capture clocks, reinforcements and ally calls.
  Empty seats become computers at launch. In Together, the host's computer
  ally runs at Normal. Opponents maps two human participants to seats
  0 and 2. Both computer partners use the room's challenge setting.
  Resolve transport peer indices against the frozen roster with
  `guestPlayer`, including chat, reconnect and input validation.
  The host groups commands by sender for each new live Conquest window.
  `hostWindowCommands` alternates priority by side and between teammates
  without changing each sender's command order. Clients, reconnects,
  spectators and replays consume that stream in the recorded order.
  In `src/lockstep-hash.js`, compare computer spell paths and brew centers
  on the movement grid. Preserve human spell orders, timers and hit lists.
  At release, compute Osric's distance bonus on that grid. Measure sweeps
  from the primary target so defenders sharing its position count as hits.
- `src/hero-attacks.js` and `src/hero-eliminations.js` share combat rules.
  `src/lane-computer.js` issues ordinary orders. Keep locations and banners
  are public. Rival targeting still requires vision. Commands, post states,
  bot seats and combat credit must agree after restore, replay or rejoin.
- `src/field-mastery.js` resolves Windstep recovery, bonus shield and
  thread on actual spell contacts. The travelling ribbon stores its own
  contact history in the serialized spell effect. No cross-cast credit.
  `src/mastery-aim.js` and `src/mastery-hud.js` show visible opportunities
  and results. For a guest the dodge cue estimates input delay from the
  queued command windows and peer round trip. Relay peers measure the
  turnaround of orders already acknowledged. This estimate stays local.
- `src/conquest-kits.js` adapts the roster for this field alone. The spell
  bar maps display keys to persistent simulation slots. `src/army-orders.js`
  shares selection and acceptance rules. Keep legacy rally decoding separate
  from new `armyRally` and `callPost` actions. `src/field-orders.js` validates
  the buyer and post, times refunds, and records wave members and damage.
- `src/outposts.js` validates each build against the current owning side,
  secure ring and refit timer. The site holds the building and owner seat.
  Reinforcements and healing totals are included in the Conquest snapshot
  and hash. `src/conquest-tactics.js` reads public objectives and visible
  threats. `src/lane-conquest.js` steers paired attacks on a post without
  changing exact movement targets elsewhere.
- `src/field-aim.js` resolves the preview and click. `src/field-casting.js`
  rechecks buffered input. `src/hero-pad.js` translates a standard controller
  into regular commands. `src/hero-route.js` queues local intent and submits
  each order when ready. A march planned during respawn belongs to the
  local HUD and is discarded when the hero or seat changes. It submits
  a normal hero order on revival. Only issued inputs travel to peers or a replay.
  `src/cast-approach.js` resolves an accepted short walk to an enemy or
  visible point on every peer. The walk budget, target and expiry live
  in the hero's spell state. A fixed point never follows an enemy.
- `src/field-magic.js` and `src/field-audio.js` use visible events and live
  spell state to play effects. `src/field-audio-worker.js` prepares samples
  for public picks, then exits. The first strike can still sound if the worker
  is unavailable. Keep render clocks and scene objects out of snapshots
  and hashes. `src/field-report.js` compares team contributions
  at game end. Keep captures, rival hero damage, ally healing and new
  shielding in the simulation for save, replay and reconnect.
- Briarford generates its own bridge, cliffs and trees. The Hall, practice,
  Conquest and replays load no siege kit. Iron Rain loads its terrain GLBs
  alongside the rest of its kit. `src/replay-captain.js`
  indexes only the chosen seat's cast commands. It maps the display
  position to the saved slot and never executes a new command.
- `src/briarford-art.js` batches scenery. `src/conquest-hud.js` projects the
  current objectives. `src/conquest-deck.js` exposes army and camp orders.
  `src/conquest-results.js` renders the final report. `src/conquest-career.js`
  stores five recent outcomes and totals by hero locally. The eight-second
  damage recap in `src/conquest-recap.js` omits locations and attacker IDs.
  `src/post-history.js` projects observed public waves in the results. Neither
  history is saved, transmitted, or read by the simulation. Watch, spectators
  and seed practice are excluded. No persistent gear or world rewards apply.
- `src/player-comfort.js` supplies local chat controls. Chat travels separately
  from simulation commands. The host assigns author seats. Ally calls use the
  simulation and only teammates see their markers. The invite rematch uses
  a fresh ready barrier. Public database rooms end with the match.

Run `node scripts/conquest-play-browser.mjs` for a complete match with fixed
steps between UI actions. `node scripts/conquest-outposts-browser.mjs`
checks a camp, its scout, a Spring, both camera shortcuts, a planned return
and replay. `node scripts/conquest-targeting-browser.mjs` covers a crowded
rival health strip with the pointer free and captured. Set `QA_OUTPUT` to collect screenshots and replay
data. Use `node scripts/conquest-party-browser.mjs` for four peers and
`node scripts/coop-e2e.mjs --conquest --transport-only` for guest rejoin.
These use a local server by default. Set `CHROME_PATH` for a system Chromium.

Run `node scripts/hero-launch-browser.mjs` for loading, retry and scenery,
`node scripts/hero-hall-browser.mjs` for the roster and mode switch,
`node scripts/hero-films-browser.mjs` for on-demand playback,
`node scripts/hero-teams-browser.mjs` for seat assignments and
`node scripts/menu-pad-browser.mjs` for controller navigation.
`node scripts/conquest-aim-browser.mjs` covers mouse and touch placement.
`node scripts/hero-pad-browser.mjs` checks standard controller casts.
`node scripts/hero-invite-browser.mjs` tests independent picks and Ready.
`node scripts/hero-watch-browser.mjs` checks replay spell links and seeking.

For paired openings use `node scripts/conquest-openings.mjs --all`.
`node scripts/conquest-pushes.mjs sniper normal 123456 --verify` runs four
matched policies, replays each game from its inputs and independently
continues a 90-second JSON save. Add `--rivals` to cycle alternate opponents
using the adaptive policy. These are comparisons of scripted orders. A
cutoff is inconclusive.

`scripts/conquest-opponents-browser.mjs` checks private sides, rejoin and
Watch from East. Its default check stages the ending. Pass `--endurance`
to play Opponents with a guest reload, then Together in the same room.
Both browsers must agree on the winning side and every recorded input.
Set `ENDURANCE_OUTPUT` to a local folder to retain the verified replays.
`scripts/conquest-decisions-browser.mjs` stages gold and
ownership to exercise midgame choices. `scripts/solo-route-browser.mjs`
stages outcomes to test saved progress. `scripts/solo-trials-check.mjs`
plays through four complete Trials with real orders and a restored
checkpoint between rooms.

### Scenario compatibility

The title keeps Overworld as a disabled, separate destination. Custom Games
browses standalone maps and real rooms. The catalog in
`src/custom-map-catalog.js` supplies the map order, availability and published
match rules to the browser. The simulation remains the authority on launch and
match rules. Plot and founding picks use `src/battlefield-picking.js`. The room
protocol, replay format gate and lockstep salt use the battle release version
in `src/battle-versions.js`. Saved battles use their own schema version.

The Long Siege uses `src/castle-long-siege.js` for scouts, mixed troop
support and Regent combat. `src/siege-doctrines.js` owns seeded offers and
host orders. `src/siege-briefing.js` renders them without advancing time.
The simulation stores accepted orders in the command log and includes
the schedule and choices in snapshots and lockstep hashes. Battle 65 covers
Conquest movement, attack timing, projectile travel, spell combinations
and computer tactics. Peers and shared replays must match. Daily remains
at 47 and the save schema stays at 21.

New standalone solo Trials opt into `soloTrial` at launch. This flag
selects room-specific waves and heart health, persists in saves and replays,
and is hashed. Unmarked saves and network Trials retain the original rules.
The named scenario destinations submit normal attack orders on activation.

New flagship battles record `castleBotsV2` in the snapshot and state hash.
When a player shares a resumed battle, `castleRules` preserves the earlier
simulation rules. Release 58 predates field orders and release 59 predates
computer commanders. New recordings omit the override.
Old saves retain their previous rules. `src/castle-computer.js` runs on
the existing computer turn and issues normal commands. Each peer computes
the same orders from the roster and simulation state, so replays only need
human input. `src/castle-invasion.js` adds staggered runner patrols using
terrain routes from living fronts to individual Keeps. The route cache is
disposable. No commander slot or diplomacy state belongs to the invasion.
Test local setup with `node scripts/castle-bots-browser.mjs` and invite
rosters with `node scripts/siege-bot-roster-browser.mjs`.

Bot match guidance in `src/first-run.js` reads the local commander's
foundation, queued work and first squad. The guide uses existing build
and stance orders. Construction messages carry the paying seat for local
display. The HUD samples `src/castle-battle-alerts.js` with battlefield
awareness and checks visibility again when centering the camera.
`src/bot-siege-results.js` summarizes the final teams and surviving bases.
Local rematches copy the starting lineup and use a fresh match seed.
The room, spectator, replay and reward guards still apply.

Run `node scripts/bot-opening-browser.mjs`,
`node scripts/castle-battle-alerts-browser.mjs` and
`node scripts/bot-siege-rematch-browser.mjs` for desktop and touch checks.

Exercise the HUD and restart path with `scripts/siege-orders-browser.mjs`
and `scripts/long-siege-rematch-browser.mjs`. Run
`node scripts/compare-siege-replay.mjs recording.json chromium firefox`
with a local shared replay to compare each second of simulation against
Node and the final state against the recorded hash. The check uses local
modules and requires the selected Playwright browsers.

For a presentation release, exercise opening the title, selecting a map,
changing hero or difficulty, starting a match, using hero and build controls,
and returning to Custom Games. Cover both phone and desktop. Use
`scripts/custom-navigation-journey.mjs` for the browser, `scripts/coop-e2e.mjs`
for room and reconnect, and `scripts/playability-production-pad-check.mjs` for
phone construction. For the Iron Rain flagship,
`scripts/castle-coop-four-arrivals.mjs` verifies four distinct heroes and
post-refresh orders through the current menu. Use Cinder Wastes to compare the same gameplay camera
during preparation, a hive advisory and a busy fight on High and Low graphics.
