// Rooms, replays, and lockstep hashes describe the same simulation release.
// 54: clearing yards moved out and a Field Kiln pays while the yard is held.
// Protocol 53 is the stair and Keep-respawn release.
// 55: construction and upgrades are crew jobs. The timer runs only while a
// builder is on the plot, and automatic work stays inside approved ground.
// 56: Balanced crews mix camps and towers into the Custom Games opening.
// Critical repairs finish without cycling between ruins. Attack-move stops
// in range to fire at visible hives.
// 57: stabilize enemy destinations and projectile timing across engines.
// 58: Survival crews skip unproductive buildings and large armies draw
// heavier reinforcements after the last hive falls.
// 59: Long Siege scouts, combined arms, doctrines and Regent strikes.
// 60: independent castle commanders, squad raids and invasion sorties.
// 61: Conquest, targeted rival attacks, takedowns, assists and paired scout starts.
// 62: Briarford field skills, timed Keep attacks, field orders and separate
// army rallies and calls. Older clients lack the new command and seat rules.
// 63: six new heroes and their active effects, charges and combat commands.
// 64: Briarford outposts, pursuit and paired approaches, field AI and revival.
// 65: Conquest movement, attack timing and paired spell effects.
export const BATTLE_VERSION = 65;

// 47: crew jobs and approved ground change the Daily Siege simulation.
// A replay from 46 does not reproduce this simulation.
export const DAILY_SIM_VERSION = 47;

// Saved battles have a separate schema and migration path.
// 21: named clearing yards moved away from every fortress. Versions 12–20 still
// load, but they must be resumed on the clearing layout they were played.
export const BATTLE_SNAPSHOT_VERSION = 21;
