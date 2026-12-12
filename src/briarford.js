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
  return { role, advice, position: (tile % 2 ? '100%' : '0%') + ' ' + (tile > 1 ? '100%' : '0%') };
}

// Human seats retain their network index. Vacancies become bots only at launch.
export function fieldTeam(humans, difficulty) {
  const reserve = ['sniper', 'draco', 'tiger', 'turtle'];
  return reserve.map((key, i) => {
    const hero = humans[i];
    const team = i < 2 ? 0 : 1;
    if (hero) return { k: hero.k, team, ...(i ? {human: true} : {}) };
    const partner = i === 1 && humans[0].k === key ? 'tiger' : key;
    return { k: partner, team, computer: difficulty || 'normal' };
  });
}

