import { fieldKit } from './conquest-kits.js';
import { conquestRoster } from './conquest.js';

export const SIDE_NAMES = ['West', 'East'];

// Shared presentation data for the opening, command strip and battle report.
// These titles describe the existing kits. Stable hero keys still travel on the wire.
const roles = {
  sniper: [0, 'Ranger', 'Aim Thorn Rain, then slip out of reach with Windstep at level 2.'],
  draco: [3, 'Marshal', 'Summon help for a weak flank and travel to a friendly foothold.'],
  tiger: [1, 'Rift mage', 'Pull enemies together and strike the whole group.'],
  aaron: [3, 'Warden', 'Mend your allies and call guardians into the fight.'],
  tynor: [0, 'Hunter', 'Mark a target and burst it down before it escapes.'],
  nightshed: [1, 'Oracle', 'Mark enemies with Coil Tide. Burst the marks with Venom Fang or heal with Soulbloom.'],
  lina: [1, 'Pyromancer', 'Catch a group in flame and finish a single rival.'],
  sven: [2, 'Knight', 'Stun the front line and cleave nearby enemies.'],
  axe: [2, 'Berserker', 'Draw the enemy in and finish wounded targets.'],
  turtle: [2, 'Sentinel', 'Rush to an ally and protect the group with Bastion.'],
  john: [2, 'Champion', 'Stagger the enemy with your brew and heal your allies with mist.'],
  alexander: [0, 'Sharpshooter', 'Keep your distance to hit harder.'],
  scott: [2, 'Vanguard', 'Leap into a crowd and stun it with Earthfall.'],
  rowan: [1, 'Thorn dryad', 'Plant a seed under the fight. Attack to grow it, then trigger Wild Bloom.'],
  iska: [1, 'Frost witch', 'Chill rivals with your attacks. Land Ice Break to freeze them.'],
  corvin: [0, 'Raven duelist', 'Dash through a rival and return to your feather with Wing Recall.'],
  torren: [2, 'Ram knight', 'Charge through the front line, then protect allies with Iron Fleece.'],
  vesper: [3, 'Moth weaver', 'Attack to spin silver thread. Line up a heal through both teams.'],
  kesh: [2, 'Brawler', 'Build heat in close combat and spend it with Kiln Heart to stay alive.'],
  danny: [0, 'Shadow thief', 'Slip through rivals unseen. Cast Nightthorn to reveal yourself and capture.'],
};
// The first fourteen portraits in the 4×4 atlas belong to the captains.
const portraits = [
  'sniper', 'alexander', 'danny', 'tynor',
  'tiger', 'lina', 'nightshed', 'draco',
  'aaron', 'john', 'scott', 'turtle',
  'sven', 'axe',
];
export const wilds = ['rowan','iska','corvin','torren','vesper','kesh'];

export function battleRole(key) {
  const [tile, role, advice] = roles[key] || roles.turtle;
  const second = wilds.includes(key);
  const atlas = second ? 'wilds' : 'captains';
  const width = second ? 3 : 4, height = second ? 2 : 4;
  const index = (second ? wilds : portraits).indexOf(Object.hasOwn(roles,key) ? key : 'turtle');
  const position = (index % width) * 100 / (width - 1) + '% ' + Math.floor(index / width) * 100 / (height - 1) + '%';
  return { tile, role, advice, atlas, position };
}

export function paintCaptain(face, key) {
  const art = key && battleRole(key);
  face.style.backgroundPosition = art ? art.position : '';
  if (art) face.dataset.atlas = art.atlas;
  else delete face.dataset.atlas;
}

// Normal rooms fill in joining order. A private opposing pair keeps the
// same four field seats, with one equally skilled reserve on each side.
export function fieldTeam(humans, difficulty, opponents = false) {
  if (!opponents) return conquestRoster(humans, null, difficulty);
  const team = conquestRoster([humans[0], null, humans[1]], null, difficulty);
  team[1].computer = team[3].computer;
  return team;
}

// Transport indices stay dense and never include computer partners. Map
// them through the frozen lineup, including after snapshot restoration.
export function guestPlayer(index, field) {
  if (!field) return index + 1;
  let peer = 0;
  return field.findIndex((entry, i) => i > 0 && entry.human && peer++ === index);
}

// Keep ability keys, ranks and cooldowns intact for saves and command playback.
// The legacy modes and Briarford share command keys. Resolve names only
// when the title, room, battle or report has chosen the fantasy roster.
const captains = {
  sniper:'Fen', alexander:'Osric', tynor:'Lorn', turtle:'Pell',
  scott:'Cairn', danny:'Nix', tiger:'Zarek', nightshed:'Sivra',
  draco:'Halvar', aaron:'Eamon', john:'Hobb', lina:'Mira',
  sven:'Aldren', axe:'Brann',
};
export function bannerName(hero) { return captains[hero.key] || hero.name; }
// A public hero recommendation opens the menu. Build from the origin so
// a player in a private room never shares an invite code or login fragment.
export function captainUrl(origin, hero) {
  const url = new URL('/',origin);
  url.searchParams.set('hero',bannerName(hero).toLowerCase());
  return url.href;
}

export function linkedCaptain(search, roster) {
  const params = new URLSearchParams(search);
  if (params.has('coop') || params.has('replay') || params.has('custom')) return null;
  const name = params.get('hero')?.toLowerCase();
  if (!name) return null;
  return roster.find(([,hero]) => bannerName(hero).toLowerCase() === name)?.[0] ?? null;
}

const names = {
  'Dragon Slave': 'Wildfire', 'Light Strike Array': 'Sun Seal',
  'Laguna Blade': 'Skyfire', 'Fiery Soul': 'Embers',
  "Berserker's Call": 'Challenge', 'Battle Hunger': 'Blood Oath',
  'Culling Blade': 'Final Toll', 'Counter Helix': 'Reversal',
  'Storm Hammer': 'Thunderclap', 'Warcry': 'Stand Fast',
  "God's Strength": 'Lionheart', 'Great Cleave': 'Broad Sweep',
  'Ghost Motor': 'Ghost Step', 'Reactive Plating': 'Layered Shell',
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
  'Ghost Motor': 'Move and attack faster.',
  'Scatter Core': 'Increase attack power and speed.',
  'Deadeye Optics': 'Increase attack power and range.',
  'Kickback Charge': 'Leap back and blast the area in front of you to regain your range.',
  'Extended Supply': 'Vanguard scouts stay in the field for an extra 3, 5 or 8 seconds.',
  'Relay Step': 'Channel to visible open ground nearby or by a friendly Keep or post. Movement, roots and stuns interrupt Waystone.',
  'Relief Column': 'Call scouts to visible open ground. Defend holds them there. Push sends them down the lane.',
  'Faultline': 'Send a wave through marked enemies. Cross a range line at 4 or 7 before casting for extra damage. Aim for double rings.',
  'Fracture Rounds': 'Hits mark enemies for 6, 8 or 10 seconds. Change distance before using Faultline for a stronger burst.',
  'The Weave': 'Slip through enemies with attack-move, cutting each once. You cannot capture a post while hidden.',
  'Silk Stream': 'Mend allies and wound enemies along a line. Healing someone else and damaging a foe with one ribbon spins 2 threads, up to 3.',
  'Rail Lance': 'Stand still for 2 seconds to fire. Damage a target inside your own Thorn Rain to refresh Windstep.',
  'Last Stand': 'Raise your armor and reflect attacks. Nearby guards and soldiers turn to face you.',
  'Last Call': 'Burst a keg into the crowd. Enemies standing in the puddle stagger and slow.',
};
export function bannerHero(hero) {
  const rename = a => a && (names[a.name] || fieldText[a.name])
    ? { ...a, name: names[a.name] || a.name, desc: fieldText[a.name] || a.desc } : a;
  // The spell cards, Keep and tooltips all use mana in Conquest.
  return fieldKit({ ...hero, name: bannerName(hero), resource: hero.mana ? 'MP' : undefined,
    tagline: battleRole(hero.key).advice,
    ability: rename(hero.ability), abilities: hero.abilities?.map(rename), passives: hero.passives?.map(rename) });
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
