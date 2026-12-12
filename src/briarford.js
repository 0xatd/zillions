import { conquestRoster } from './conquest.js';

export const SIDE_NAMES = ['West', 'East'];

// Shared presentation data for the opening, command strip and battle report.
// These titles describe the existing kits. Stable hero keys still travel on the wire.
const roles = {
  sniper: [0, 'Ranger', 'Slow a group, then pick off a rival from behind your line.'],
  draco: [3, 'Marshal', 'Summon help for a weak flank and travel to a friendly foothold.'],
  tiger: [1, 'Rift mage', 'Pull enemies together and strike the whole group.'],
  aaron: [3, 'Warden', 'Mend your allies and call guardians into the fight.'],
  tynor: [0, 'Hunter', 'Mark a target and burst it down before it escapes.'],
  nightshed: [1, 'Oracle', 'Mark your prey and reposition to break their line.'],
  lina: [1, 'Pyromancer', 'Catch a group in flame and finish a single rival.'],
  sven: [2, 'Knight', 'Stun the front line and cleave nearby enemies.'],
  axe: [2, 'Berserker', 'Draw the enemy in and finish wounded targets.'],
  turtle: [2, 'Sentinel', 'Stand between your allies and an enemy rush.'],
  john: [2, 'Champion', 'Catch a crowd in your brew to stagger and slow them.'],
  alexander: [0, 'Sharpshooter', 'Keep your distance to hit harder.'],
  scott: [2, 'Vanguard', 'Get close and stun a group with your hammer.'],
  danny: [0, 'Skirmisher', 'Cut through rivals unseen. End the Weave to capture.'],
};
export function battleRole(key) {
  const [tile, role, advice] = roles[key] || roles.turtle;
  return { tile, role, advice, position: (tile % 2 ? '100%' : '0%') + ' ' + (tile > 1 ? '100%' : '0%') };
}

// Human seats retain their network index. Vacancies become bots only at launch.
export function fieldTeam(humans, difficulty) {
  return conquestRoster(humans, null, difficulty);
}

// Keep ability keys, ranks and cooldowns intact for saves and command playback.
const captains = { lina:'Mira', sven:'Aldren', axe:'Brann' };
export function bannerName(hero) { return captains[hero.key] || hero.name; }
const names = {
  'Dragon Slave': 'Wildfire', 'Light Strike Array': 'Sun Seal',
  'Laguna Blade': 'Skyfire', 'Fiery Soul': 'Embers',
  "Berserker's Call": 'Challenge', 'Battle Hunger': 'Blood Oath',
  'Culling Blade': 'Final Toll', 'Counter Helix': 'Reversal',
  'Storm Hammer': 'Thunderclap', 'Warcry': 'Stand Fast',
  "God's Strength": 'Lionheart', 'Great Cleave': 'Broad Sweep',
  'Scatter Core': 'Heavy Swing', 'Deadeye Optics': 'Keen Eye',
  'Microdrone Field': 'Thorn Rain', 'Rail Lance': 'Hawkeye',
  'Concussive Shells': 'Stagger', 'Longglass': 'Far Sight',
  'Relay Field': 'War Banner', 'Relief Column': 'Vanguard',
  'Relay Step': 'Waystone', 'Extended Supply': 'Provision',
  'Gravity Hammer': 'Earthfall', 'Fracture Rounds': 'Split Shot',
  'Compression Well': 'Vortex', 'Phase Brake': 'Stasis',
  'Kickback Charge': 'Vault', 'Last Call': 'Reprieve',
};
const fieldText = {
  'Gravity Hammer': 'Smash the ground around you. The blow stuns rivals and hits guards especially hard.',
  'Scatter Core': 'Increase attack power and speed.',
  'Deadeye Optics': 'Increase attack power and range.',
  'Kickback Charge': 'Leap back and blast the area in front of you to regain your range.',
  'Relief Column': 'Call scouts to visible open ground. Defend holds them there. Push sends them down the lane.',
  'Fracture Rounds': 'Hits mark enemies for 6, 8 or 10 seconds. Change distance before using Faultline for a stronger burst.',
  'The Weave': 'Slip from sight and cut through enemies. You cannot capture a post while hidden.',
  'Last Stand': 'Raise your armor and reflect attacks. Nearby guards and soldiers turn to face you.',
  'Last Call': 'Burst a keg into the crowd. Enemies standing in the puddle stagger and slow.',
};
export function bannerHero(hero) {
  const rename = a => a && (names[a.name] || fieldText[a.name])
    ? { ...a, name: names[a.name] || a.name, desc: fieldText[a.name] || a.desc } : a;
  return { ...hero, name: bannerName(hero), tagline: battleRole(hero.key).advice,
    ability: rename(hero.ability), abilities: hero.abilities?.map(rename), passives: hero.passives?.map(rename) };
}

// Join order and WebRTC handshake order can differ. Only reorder before the
// start barrier. On reconnect the existing index is the authority for commands.
export function seatConquestGuests(host) {
  const room = host.lobby?.game?._players;
  const reserved = host._shareLobby?.seats;
  if (host.peers.length < 2 || (!reserved && !room)) return;
  const order = host.peers.map((peer, i) => {
    const seat = reserved
      ? reserved.find(r => r.id === peer.shareId)?.position
      : room.find(r => r.user_id === host.peerUserIds[i])?.seat;
    return { seat: seat || 99, i };
  }).sort((a,b) => a.seat-b.seat);
  for (const key of ['peers','peerUserIds','guestHeroes','guestNames','guestCmdQueues']) {
    const snapshot = host[key].slice();
    order.forEach(({i}, index) => { host[key][index] = snapshot[i]; });
  }
}

export function conquestZoom(width, height) {
  // A ranged duel should fit across a portrait display. Extra vertical
  // space on tall phones can carry the minimap and touch controls.
  return Math.max(37, Math.min(74, 32 * height / width));
}
