const GROUND = Object.freeze({ ground: true, air: false });
const AIR = Object.freeze({ ground: true, air: true });

export function combinedArmsFor(levelId, mode) {
  if (mode !== 'campaign' && mode !== 'survival') return null;
  if (levelId === 2 || levelId === 4) return GROUND;
  if (levelId === 3 || levelId === 5) return AIR;
  return null;
}

export const MOTOR_POOL = {
  name: 'Motor Pool', icon: '⚙️',
  tiers: [
    {
      branch: true,
      options: {
        recon: {
          name: 'Scout Motor Pool', cost: 24, hp: 470, every: 27,
          roster: [{ key: 'scout_jeep', count: 1 }],
          blurb: 'Musters scout jeeps that uncover the front. Screen them from Runners with rifles.',
        },
        armor: {
          name: 'Armor Motor Pool', cost: 36, hp: 550, every: 38,
          roster: [{ key: 'siege_tank', count: 1 }],
          blurb: 'Musters siege tanks that punch through Breaker armor. Escort them against Burrowers.',
        },
      },
    },
    {
      lines: {
        recon: {
          name: 'Recon Command', cost: 52, hp: 690, every: 24,
          roster: [{ key: 'scout_jeep', count: 1, upgrade: 'sensors' }],
          blurb: 'New jeeps carry long-range sensors that warn allies about nearby Burrowers.',
        },
        armor: {
          name: 'Armor Foundry', cost: 66, hp: 820, every: 33,
          roster: [{ key: 'siege_tank', count: 1, upgrade: 'breach' }],
          blurb: 'New tanks carry stronger shells for cracking armor and exposed hive defenses.',
        },
      },
    },
  ],
  desc: 'Choose a vehicle line. Newly produced vehicles take the current upgrade and follow the army stance.',
};

export const AIRFIELD = {
  name: 'Airfield', icon: '✦',
  tiers: [
    {
      name: 'Air Defense Pad', cost: 22, hp: 390, every: 24,
      roster: [{ key: 'anti_air', count: 2 }],
      blurb: 'Musters two anti-air troops. They intercept Flying Broods and carry light weapons for ground defense.',
    },
    {
      name: 'Gunship Airfield', cost: 68, hp: 620, every: 29,
      roster: [{ key: 'anti_air', count: 2, upgrade: 'intercept' }, { key: 'gunship', count: 1 }],
      blurb: 'Adds a gunship and gives newly mustered anti-air troops better interceptors. Clear spore launchers before pushing the fleet.',
    },
    {
      name: 'Strike Command', cost: 110, hp: 880, every: 27, sortie: true,
      roster: [{ key: 'anti_air', count: 2, upgrade: 'intercept' }, { key: 'gunship', count: 1, upgrade: 'gunpod' }],
      blurb: 'Upgrades new gunships. Under Push Lanes, dispatches a strike plane against a scouted target near your ground advance.',
    },
  ],
  desc: 'Musters air-defense troops and aircraft. Upgrade this site to launch automatic sorties under Push Lanes.',
};

export const COMBINED_ARMS_UNITS = {
  scout_jeep: {
    key: 'scout_jeep', name: 'Scout Jeep', icon: '◈',
    hp: 155, dmg: 9, range: 7.5, rof: 1.5, speed: 6.1, noise: 8, color: 0x90ab77,
    vision: 21, vehicle: true, muzzleHeight: 0.8,
    desc: 'Fast recon vehicle. Wide vision exposes approaches. Runners can swarm a jeep without an infantry screen.',
  },
  siege_tank: {
    key: 'siege_tank', name: 'Siege Tank', icon: '▰',
    hp: 380, dmg: 60, range: 10, rof: 0.48, speed: 2.6, noise: 21, color: 0x54788a,
    armor: 0.22, splash: 1.7, vehicle: true, muzzleHeight: 1,
    desc: 'Slow armored support. Prioritizes Breakers and hits tight groups. Vulnerable to Burrowers at close range.',
  },
  anti_air: {
    key: 'anti_air', name: 'Anti-Air Trooper', icon: '↟',
    hp: 82, dmg: 19, range: 9.8, rof: 1.18, speed: 3.4, noise: 12, color: 0x789a9f,
    antiAir: true, groundDamage: 0.42, muzzleHeight: 0.96,
    desc: 'Intercepts hostile flyers. Its light secondary weapon struggles against ground swarms.',
  },
  gunship: {
    key: 'gunship', name: 'Gunship', icon: '◆',
    hp: 210, dmg: 22, range: 9, rof: 1.7, speed: 5.4, noise: 17, color: 0x65829b,
    air: true, airHeight: 3.2, muzzleHeight: 4.05,
    desc: 'Flies over obstacles and hunts ground armor. Vulnerable to Flying Broods and Spore Launchers.',
  },
  strike_plane: {
    key: 'strike_plane', name: 'Strike Plane', icon: '➤',
    hp: 135, dmg: 85, range: 0, rof: 0, speed: 19, noise: 20, color: 0x8292a6,
    air: true, airHeight: 5, muzzleHeight: 5.6, splash: 4.2,
    desc: 'Makes one autonomous strike near your Push Lanes advance. Spore Launchers and enemy flyers can intercept it.',
  },
};

const UNIT_UPGRADES = {
  scout_jeep: { sensors: { vision: 26, detectRadius: 11.5 } },
  siege_tank: { breach: { dmg: 75, splash: 1.95, armor: 0.26 } },
  anti_air: { intercept: { range: 11.2, rof: 1.38 } },
  gunship: { gunpod: { dmg: 27, splash: 1.15 } },
};

export function upgradeAlliedDef(base, key) {
  const overrides = Object.hasOwn(UNIT_UPGRADES, base.key)
    ? UNIT_UPGRADES[base.key][key]
    : null;
  return overrides && Object.hasOwn(UNIT_UPGRADES[base.key], key) ? { ...base, ...overrides } : base;
}

const MATCHUPS = {
  soldier: { runner: 1.28, breaker: 0.70 },
  sniper: { spitter: 1.40, caller: 1.40, runner: 0.77 },
  scout_jeep: { runner: 0.72 },
  siege_tank: { breaker: 1.42, burrower: 0.70, spore: 1.25 },
  anti_air: { brood: 1.4 },
  gunship: { breaker: 1.38, spore: 0.65 },
};

export function alliedMatchup(unitKey, enemyType) {
  return Object.hasOwn(MATCHUPS, unitKey) && Object.hasOwn(MATCHUPS[unitKey], enemyType)
    ? MATCHUPS[unitKey][enemyType]
    : 1;
}

export function plotMusterRoster(kind, tier) {
  return tier?.roster || (kind?.unit && tier?.count ? [{ key: kind.unit, count: tier.count }] : []);
}

export function canShootEnemy(unit, enemy) {
  return !enemy.def.air || (unit.hero ? !(unit.weapon || unit.def).melee : !!unit.def.antiAir);
}

export function troopDamageMultiplier(unit, enemy) {
  const ground = enemy.def.air ? 1 : (unit.def.groundDamage || 1);
  return ground * alliedMatchup(unit.key, enemy.type);
}
