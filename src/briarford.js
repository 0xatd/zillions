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
  john: [2, 'Champion', 'Survive a lethal hit and turn the fight around.'],
  alexander: [0, 'Sharpshooter', 'Keep your distance to hit harder.'],
  scott: [2, 'Vanguard', 'Get close and stun a group with your hammer.'],
  danny: [0, 'Skirmisher', 'Strike from afar and slip out of reach.'],
};
export function battleRole(key) {
  const [tile, role, advice] = roles[key] || roles.turtle;
  return { tile, role, advice, position: (tile % 2 ? '100%' : '0%') + ' ' + (tile > 1 ? '100%' : '0%') };
}

// Human seats retain their network index. Vacancies become bots only at launch.
export function fieldTeam(humans, difficulty) {
  const reserve = ['sniper', 'draco', 'tiger', 'turtle'];
  const used = new Set(humans.map(h => h.k));
  return reserve.map((key, i) => {
    const hero = humans[i];
    const team = i < 2 ? 0 : 1;
    if (hero) return { k: hero.k, team, ...(i ? {human: true} : {}) };
    const partner = used.has(key) ? reserve.find(k => !used.has(k)) : key;
    used.add(partner);
    return { k: partner, team, computer: difficulty || 'normal' };
  });
}


// Keep ability keys, ranks and cooldowns intact for saves and command playback.
const names = {
  'Microdrone Field': 'Thorn Rain', 'Rail Lance': 'Hawkeye',
  'Concussive Shells': 'Stagger', 'Longglass': 'Far Sight',
  'Relay Field': 'War Banner', 'Relief Column': 'Vanguard',
  'Relay Step': 'Waystone', 'Extended Supply': 'Provision',
  'Gravity Hammer': 'Earthfall', 'Fracture Rounds': 'Split Shot',
  'Compression Well': 'Vortex', 'Phase Brake': 'Stasis',
  'Kickback Charge': 'Vault', 'Last Call': 'Reprieve',
};
export function bannerHero(hero) {
  const rename = a => a && names[a.name] ? { ...a, name: names[a.name] } : a;
  return { ...hero, ability: rename(hero.ability), abilities: hero.abilities?.map(rename) };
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
