// The timed muster replaces part of the regular horde with this hive's
// specialty. Threat surges keep the base roster and never skip the warning.
const rotmire = [
  { at: 72, every: 42, specialist: 'runner', support: ['runner', 'walker'], warning: 'Mire runners', response: 'Keep rifle squads between scouts and the approaching pack.' },
  { at: 106, every: 48, specialist: 'spitter', support: ['walker', 'caller'], warning: 'Acid patrol', response: 'Use snipers to reach the spitters and callers behind the screen.' },
];
const barrow = [
  { at: 48, every: 34, specialist: 'burrower', support: ['runner', 'runner'], warning: 'Burrow ambush', response: 'Screen your armor with infantry and scout sensors.' },
  { at: 72, every: 40, specialist: 'breaker', support: ['spitter', 'caller'], warning: 'Armored push', response: 'Use siege tanks against the breaker and snipers against its support.' },
];
const cinder = [
  { at: 120, every: 40, specialist: 'brood', support: ['runner', 'walker'], warning: 'Flying brood', response: 'Muster anti-air squads to protect the front.' },
  { at: 150, every: 44, specialist: 'spore', support: ['spitter', 'walker'], warning: 'Spore battery', response: 'Clear spore launchers with a ground force before committing aircraft.' },
];

const blackVale = [
  { at: 68, every: 43, specialist: 'breaker', support: ['walker', 'spitter'], warning: 'Armored push', response: 'Use siege tanks and cover them with rifles.' },
  { at: 101, every: 40, specialist: 'burrower', support: ['runner', 'runner'], warning: 'Burrow ambush', response: 'Escort your tanks with rifle squads and upgrade a scout to detect the ambush.' },
  { at: 134, every: 41, specialist: 'brood', support: ['runner', 'walker'], warning: 'Flying brood', response: 'Build an Airfield to muster anti-air squads before advancing.' },
  { at: 168, every: 49, specialist: 'spore', support: ['walker', 'spitter'], warning: 'Spore battery', response: 'Send a ground force to silence the launchers before committing aircraft.' },
  { at: 202, every: 46, specialist: 'caller', support: ['walker', 'walker'], warning: 'Frenzied pack', response: 'Muster snipers to pick off callers behind the pack.' },
];

const ROSTERS = { 2: rotmire, 3: cinder, 4: barrow, 5: blackVale };

export function hiveRoster(levelId, mode, nestId, launchTime = Infinity, readyAt = 0) {
  if (mode !== 'campaign' && mode !== 'survival') return null;
  if (!Object.hasOwn(ROSTERS, levelId)) return null;
  const roster = ROSTERS[levelId];
  const front = roster[nestId % roster.length];
  return launchTime + 1e-6 >= Math.max(front.at, readyAt) ? front : null;
}
