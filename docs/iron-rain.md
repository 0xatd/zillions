# Iron Rain — scenario-style rules

Alex approved these rules on 2026-11-27 and chose the Iron Rain name, inspired by planetary invasion in Red Rising. This is the shared build/defend/conquer style for the existing standalone defense maps, not a universal requirement for every custom game. Start with the existing maps. Recreating the supplied Custom Castle Defense map is a later task, informed by Alex's narrated playthrough and map tour.

## Computer commanders and invasion forces

On the flagship map, the invasion sends waves independently of the four
commander slots. After preparation, surviving fronts also send small patrols
toward each Keep. A patrol can be intercepted before it gets there. Destroying
the last front ends these patrols. In Team battle the last side standing wins
even if some fronts remain.

New multiplayer gates start open so a crew building walls cannot strand
the army. Only the owner can close the gate. A closed gate blocks both
sides and stays closed after a reload.

Computer commanders claim their own sites, spend their own gold, train
troops, cast abilities and fall back under pressure. They can reinforce
endangered allies. Difficulty changes how many troops they gather, how
soon they retreat and how far they travel to help. Bots keep their starting
teams. Defend together makes all commanders allies.

## The Long Siege

These additions apply to new Custom Games on the flagship map (1000003),
solo or cooperative. They exclude Battle or Ally and older saves.

- The first Keep starts the orders clock. Pick one of three upgrades now,
  another at four minutes or two broken fronts, and a final one at nine
  minutes or five fronts, whichever comes first at each stage. The host
  chooses for the team. Permanent choices wait for you.
- Six relief offers arrive in a seeded order. Choose one reward within
  25 seconds or let it pass. A pending permanent choice returns afterward.
- Scouts set out on claim. The regular preparation window still runs.
  In solo play, bring a hero and two different camp troop types to the
  same stronghold for 35% extra troop damage against it. Casual and Normal
  solo fronts start with 10% less health. Brutal adds a brute to musters.
- Dodge the Regent's marked strike or stun it during the windup for
  three seconds of 50% extra damage. Its windup drops from two seconds
  to one and a half when enraged.
- Solo Rematch keeps the hero and difficulty and rolls a new seed. The
  results screen offers the next difficulty after a Casual or Normal win.

## Shared rules

1. **Defend the economy.** Living, upgradeable buildings produce income. Resource ground requires ownership plus a living Forward Camp. Taking the flag alone does not pay periodic income. Losing the camp removes both building income and the ground's yield. One-time capture rewards and combat bounty remain.
2. **Prepare before reinforcement pressure.** Later maps pause enemy muster timers and threat escalation for 45/30/20 seconds after founding on Casual/Normal/Brutal. Rotmire adds 20 seconds for the opening sortie. Existing field enemies still exist; attacking a base can provoke defenders. Greenfall retains its safe opening choice with no passive income until the first building finishes, then a 15/10/7-second first-muster countdown. Marching time is additional. This is not a global invulnerability window.
3. **Choose what to fund.** Economy, troop camps, defenses, upgrades and repairs share the budget. Existing camps automatically replenish squads; no new troop-buying interface was added. Hero abilities and army orders remain available.
4. **Fight through terrain and fortifications.** Existing walls block movement; friendly troops use gates. Preserve actual traversable routes and army exits. No decorative wall replacement or terrain rewrite.
5. **Destroy reinforcement sources.** Living bases muster their troops at the base, not arbitrary captured flags. Razing a base stops its production and does not apply the legacy conquest threat increase. Existing troops remain. The last living base releases its commander when attacked. No new final army appears from destroyed bases.
6. **Push out to win.** Defend the Keep, destroy all active enemy bases, and defeat the commander. The Keep's destruction remains a loss. Killing the commander early does not substitute for destroying every base. Commander abilities can still summon units while the commander lives.

## What varies per map

Terrain, entrances, resource positions/yields, starting budget, enemy positions/compositions and map-specific tuning. Existing level IDs, seeds and authored geography are retained.

- **Greenfall** points out the first wave's source and prompts the player to use a tower, the Defend order, and a hero ability.
- **Rotmire** marks the nearest reachable quarry and ore by walking distance during preparation. A quarry camp is tougher and fits a shorter trip. Ore pays twice the resource yield.
- **Cinder Wastes** opens with simultaneous musters from its west and east hives. Its southern hives join later. Each hive waits eight extra seconds between repeat musters so the fort has time to recover.

The minimap rings the next live sources and draws likely approaches along walkable lanes. The HUD countdown shows time to muster. Marching time depends on the route.

## Boundaries and compatibility

The five original missions are **Campaign** maps. They remain independently playable in Custom Games, with the same IDs, saves, progression boundaries, and simulation rules. **Iron Rain** is the browser category for Custom Castle Defense and explicitly designated similar maps only. Shared input and guest recovery apply across maps: Greenfall supports touch orders, but standing on a free Greenfall flag does not automatically found a Keep. Use its Claim action. Commander-specific treasuries, diplomacy and the timed occupation rule belong to the flagship variants, not existing Campaign missions. Existing use of shared defense rules does not opt a map into that category. Do not launch a terrain study or enable the world to populate it. Survival, Daily, Labyrinth and runs carrying expedition armies are not opted into these rules. No overworld expansion, progression migration, premium art claim, or exact reference-map parity claim.

Snapshot version 17 stores paid construction orders, preparation, and commander deployment. Versions 12–16 remain loadable; previously reserved construction gold is returned instead of lost. The versioned room protocol rejects stale peers before joining. Commander-release state and preparation participate in lockstep hashing. Protocol 37 also hashes independent commander keeps, occupation, alliances and wall-deck positions, and it rejects the removed build-mode `choose` command before lockstep. A protocol-36 room cannot join. An existing revival-timer underflow exposed by the new playthrough was clamped to zero to preserve reload equality.

## Verification

- `tests/iron-rain.test.mjs`: preparation/difficulty, restoration, income construction/upgrade/destruction, dead-source muster prevention, commander source and victory, mode isolation, hash coverage and revival timer.
- `scripts/castle-core-journey.mjs`: real menu/map/setup clicks, laptop/phone/landscape captures; founding is a disclosed simulation fixture.
- `scripts/core-defense-playtest.mjs`: command-only play, no gold/health/win mutations.
- Existing full check, terrain/exit/playthrough tests, local production build and local two-browser multiplayer gate remain required.

Evidence: `/home/atd/.openclaw/workspace/outputs/zillions-iron-rain-20261127/`. Results and known limits belong in the review report, not normal player UI.

### Construction controls

For construction-enabled defense maps, combat and movement remain available
while a plot order runs. Select a plot, inspect the cost, and confirm. Pay
once at the start. New structures are inactive until finished; an upgrading
structure continues its previous output. Cancel before completion for a full
refund. A doctrine applies only on completion. No-building scenarios such as
Labyrinth do not gain plots or construction.

### Ruined perimeter — per-site acceptance
At gameplay zoom before construction, visible broken wall sections must trace the former perimeter. After claiming the site, the player clicks/taps a specific ruin to repair it in place; adjacent unrepaired sections stay broken. Prove this through normal input, then show Defense-mode troops standing on the restored section and firing. Decorative rubble or placing a new wall over it does not pass.

Review every site with a matched gameplay-camera pair: first discovery during normal opening scouting (before claim, normal fog/HUD), then the same footprint fully built out, with economy, repaired perimeter, gates, towers and stationed defenders. Label staged captures; they do not substitute for a playable progression.
