# Colony builder orders

In a fresh Custom Game the crew starts on Balanced and waits for approved
ground. Open **Builders** and choose **Approve ground**, or press **5**.
Tap or click a plot to add or remove it. Drag a box to approve several at
once. Select **Approve** again to finish marking ground.

Selecting the crew or a plot replaces army stances with Economy, Defense,
Troops, Workshop, Approve, and a construction action. Choose a focus to guide
automatic work. Open **Builders** and choose **Balanced**, or press **0**,
to compare all four categories again.

Automatic work stays inside approved ground. For a single job, select a
plot outside approval mode and choose Build or Upgrade on its card.
A builder walks over to do the work. The hero can keep fighting.

The planner compares approved options and stores a short reason on the crew
(`Upgrading House: pays back in 2 waves`, `Building Watchtower: covers the north
approach`). Economy uses gold payback, so an upgrade wins when it returns the
gold in fewer waves than a new building. Defense prefers the plot closest to
the next wave. Troops and the Workshop are the only other kinds the crew will
start. Outposts, the Hero Forge, the Motor Pool, and the Airfield stay
player-ordered. A critical repair inside the approved area outranks new work.
The crew spends only gold above its reserve.

In Custom Games, Balanced pairs each of the first two income buildings
(excluding the Keep) with a camp and a tower. It counts standing buildings
even if the player bought them manually. When the crew can afford safe,
approved sites, it fills missing camps first and towers next. Critical repairs
still take precedence. Switch to a specific focus to change that mix.

In co-op, the host directs the shared crew. In games with separate Keeps, each
commander directs their own crew. Story battles keep their paused opening crew.
A wall-kit hold starts with its own plots already approved so Maintain can
keep the walls up. Twin Outposts keeps its scripted opening and Labyrinth has
no crew.

## Orders

- Maintain repairs and rebuilds existing structures without buying upgrades.
- Develop balances income, camps and gate towers in existing holdings.
- Fortify constructs and upgrades walls, gate towers and the Keep.
- Prosper prioritises income improvements in existing holdings.
- Mobilize prioritises troop-production camps in existing holdings.
- Expand secures one reachable frontier fort or captured node before moving to
  another. Road-fort defenses come before other work. It does not capture nodes
  or place new plots; the hero and army must hold the ground.

An existing road fort means all its planned walls and gate defenders have been
built. A captured satellite becomes an existing holding after its first camp.
Crews can repair any safe site in the approved area. Severely damaged
structures and breaches outrank new work. In Custom Games, a crew finishes
a critical repair or rebuild before switching to another. A reachable,
critically damaged Keep can interrupt that work and receives priority until
repaired. Outside Maintain, crews leave trivial wear for later. Escort the
crew or push enemies back to make a threatened work site safe.

## Spending and choices

The default protected reserve is 10 gold, adjustable from 0 to 1000. Automatic
jobs require their full price above that reserve. The crew pays on arrival.
Pausing automation, changing its order, or retreating refunds unfinished
automatic work.

Open **Builders** and select the Workshop or Keep shortcut to see how many
builders the next purchase unlocks. Each Workshop tier adds one builder and
25% crew work speed, up to four builders. On maps without a Workshop, Keep
upgrades provide the same increase. The best standing eligible structure sets
workforce size.

In builder-led matches, an upgrade bought from a building card is paid when
ordered and waits for the crew to reach the building. The crew completes paid
upgrades in the order placed, including while automatic work is paused.
Upgrades wait safely in the queue during a retreat or recovery. Cancel from
the building card for a full refund, or clear the path for the crew. Group
upgrades use the same queue. Initial construction and repairs ordered from a
building card keep their standard timers.

Tower and wall specialisations default to Ask me. Set Long range / Anti-horde
and Armor / Shock to authorise future crew choices. Existing choices never
change. A queued specialisation is committed only when construction completes;
cancelling unfinished work does not consume that choice. With Ask me, the crew skips those upgrades and reports Choose a
specialisation if nothing else can be done. These preferences make a complete
builder-led mission possible without a hidden irreversible choice.

## Crew lifecycle

The crew follows a cardinal global route to a reachable work point outside a
new structure's footprint. It rechecks occupied route tiles and current target
state. Unsafe routes are skipped. It retreats toward the Keep when enemies
come close. An aggro melee enemy with no other living target can bite the crew at its
normal attack cooldown. The bite has the same visible attack event as combat;
stunned, idle and already-engaged enemies cannot inflict proximity damage.
If overwhelmed, it
recovers at the Keep after 25 seconds without a replacement fee or reward.
It cannot attack, scout territory, capture nodes or join army formations.

## State and validation

`src/builders.js` owns deterministic scoring, routing, crew state and refundable
construction escrow. `Game` integrates commands, founding, updates and
snapshots. The full crew state affects the lockstep hash, including its route,
job, policy, timers and escrow. Commands require host seat zero, an existing host
hero, a live siege and valid order/reserve/doctrine values. The host can manage
orders while their hero is down. No backend or account
economy is involved.

## Verification

`tests/builders.test.mjs` exercises real spending, movement, work completion,
reserve and authority guards, pause refunds, manual precedence, recovery,
strategy eligibility, existing holdings, pinned expansion, branch preferences,
minor-damage starvation, and snapshot/hash agreement.

`node scripts/playthrough-stuck-check.mjs 1 20 --builders --report` runs the hero
combat bot with the Custom Games opening, approves the town and orders
Balanced with explicit wall and tower preferences. It makes no manual
purchases. It checks that the crew completes paid work, that actors keep
moving and that restoring the battle reproduces the same simulation.
This verifies a complete mission, not subjective combat quality.

### Physical construction and blocked retreats

The crew participates in the same fresh-foundation and sealed-pocket ejection
as troops, including while paused. Ejection clears its old route so the next
job approach is recomputed from the new position. A blocked retreat does not
teleport the crew or repeatedly search every frame: it retries after the
normal two-second planning cooldown. `tests/builder-physics.test.mjs` covers
both cases with failing-before regressions.
