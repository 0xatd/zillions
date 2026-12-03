// Rooms, replays, and lockstep hashes describe the same simulation release.
// 54: clearing yards moved out and a Field Kiln pays while the yard is held.
// Protocol 53 is the stair and Keep-respawn release.
export const BATTLE_VERSION = 54;

// 46: yard positions and kiln income change the Daily Siege simulation.
// A replay from 45 does not reproduce this simulation.
export const DAILY_SIM_VERSION = 46;

// Saved battles have a separate schema and migration path.
export const BATTLE_SNAPSHOT_VERSION = 20;
