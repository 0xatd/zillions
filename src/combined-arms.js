const GROUND = Object.freeze({ ground: true, air: false });
const AIR = Object.freeze({ ground: true, air: true });

export function combinedArmsFor(levelId, mode) {
  if (mode !== 'campaign' && mode !== 'survival') return null;
  if (levelId === 4) return GROUND;
  if (levelId === 3) return AIR;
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

export const ALLIED_GROUND_UNITS = {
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
};

const UNIT_UPGRADES = {
  scout_jeep: { sensors: { vision: 26, detectRadius: 11.5 } },
  siege_tank: { breach: { dmg: 75, splash: 1.95, armor: 0.26 } },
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
  siege_tank: { breaker: 1.42, burrower: 0.70 },
};

export function alliedMatchup(unitKey, enemyType) {
  return Object.hasOwn(MATCHUPS, unitKey) && Object.hasOwn(MATCHUPS[unitKey], enemyType)
    ? MATCHUPS[unitKey][enemyType]
    : 1;
}

export function plotMusterRoster(kind, tier) {
  return tier?.roster || (kind?.unit && tier?.count ? [{ key: kind.unit, count: tier.count }] : []);
}
