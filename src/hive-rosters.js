// The timed muster replaces part of the regular horde with this hive's
// specialty. Threat surges keep the base roster and never skip the warning.
const barrow = [
  { at: 48, every: 34, specialist: 'burrower', support: ['runner', 'runner'], warning: 'Burrow ambush', response: 'Screen your armor with infantry and scout sensors.' },
  { at: 72, every: 40, specialist: 'breaker', support: ['spitter', 'caller'], warning: 'Armored push', response: 'Use siege tanks against the breaker and snipers against its support.' },
];
const cinder = [
  { at: 120, every: 40, specialist: 'brood', support: ['runner', 'walker'], warning: 'Flying brood', response: 'Muster anti-air squads to protect the front.' },
  { at: 150, every: 44, specialist: 'spore', support: ['spitter', 'walker'], warning: 'Spore battery', response: 'Clear spore launchers with a ground force before committing aircraft.' },
];

export function hiveRoster(levelId, mode, nestId, launchTime = Infinity, readyAt = 0) {
  if (mode !== 'campaign' && mode !== 'survival') return null;
  const roster = levelId === 4 ? barrow : levelId === 3 ? cinder : null;
  if (!roster) return null;
  const front = roster[nestId % roster.length];
  return launchTime + 1e-6 >= Math.max(front.at, readyAt) ? front : null;
}
