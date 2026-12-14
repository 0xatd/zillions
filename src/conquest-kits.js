// These additions belong to a single match. The underlying hero definitions
// and campaign upgrade keys remain unchanged for all other game modes.
import { spellSource } from './spell-events.js';
import { simulationCoordinate } from './simulation-coordinate.js';
import { applyUnitBuff } from './combat-buffs.js';

const stride = {
  spell: 'stride', target: 'point', requiresFooting: true,
  rankLevels: [2], range: 5.5, mana: 0,
};

const extraSkills = {
  scott: {
    ...stride, key: 'stonebound', name: 'Stonebound', icon: '◆', color: 0xf5ad66,
    cd: 15, radius: 2.4, damage: 32, stun: .45,
    desc: 'Leap along a clear path. Your landing stuns nearby enemies briefly. Follow with Earthfall.',
  },
  turtle: {
    ...stride, key: 'bastion', name: 'Bastion', icon: '⬟', color: 0x82deff,
    cd: 16, radius: 3.5, duration: 3, armor: .22,
    desc: 'Rush to open ground. You and allies near the landing gain 22% armor for 3 seconds.',
  },
  john: {
    key: 'hearthmist', name: 'Hearthmist', icon: '✚', color: 0x9cf399,
    spell: 'ward', target: 'point', range: 8, cd: 17, rankLevels: [2],
    radius: 3.2, duration: 4, heal: 20, mana: 0,
    desc: 'Pour a healing mist that restores 20 health per second to allies inside for 4 seconds.',
  },
  danny: {
    key: 'nightthorn', name: 'Nightthorn', icon: '☾', color: 0xde9eff,
    spell: 'curse', target: 'enemy', range: 13, cd: 14, rankLevels: [2],
    duration: 4, damage: 19, slow: .72, mana: 0,
    desc: 'Reveal yourself to slow a foe and deal 19 damage per second for 4 seconds. The curse ends if they score a kill.',
  },
};

const windstep = {
  ...stride, key: 'windstep', name: 'Windstep', icon: '↣', color: 0xa7efb4,
  cd: [16, 13, 10], mana: 45, rankLevels: [2, 3, 5], radius: 2.2, slow: .62, duration: 2.4,
  desc: 'Slip to open ground, leaving thorns at your starting point that slow enemies for 2.4 seconds. Aim farther to travel the full range.',
};

const soulbloom = {
  key: 'soulbloom', name: 'Soulbloom', icon: '✤', color: 0x70f5bb,
  spell: 'ward', target: 'point', cd: [28, 24, 20], mana: [90, 100, 110],
  range: 10, radius: 3.8, delay: .3, duration: 4, slow: .78,
  damage: [9, 14, 20], heal: [9, 12, 15], essenceHeal: 6,
  desc: 'Heal allies while slowing and draining enemies for 4 seconds. Spend up to 3 essence for 6 extra healing per second each.',
};

// A veteran's old action, upgrades and permanent profile keep their meaning.
// The veterans' old signature and their new finisher share one upgrade.
// Use final amounts on the field so the campaign damage multiplier cannot
// turn an upgraded Earthfall into a single-hit defeat for a fresh captain.
const signatures = {
  scott: {
    dmg: [140, 180, 225, 275], guardDmg: [350, 450, 560, 690], stun: [.8, 1, 1.15, 1.3],
  },
  danny: {
    dmg: [50, 95, 145, 205], dur: [3, 3.5, 4, 4.5],
  },
  turtle: {
    dur: [3, 3.5, 4, 4.5], armor: [.3, .4, .5, .6], thorns: [.25, .35, .45, .55],
  },
  john: {
    dmg: [75, 120, 175, 240], dur: [4, 5, 6, 7], slow: [.4, .45, .5, .55],
  },
};

// The field borrows the existing ultimate and second passive upgrade ranks
// for the two additional actions. The slot mapping only changes in Conquest.
const veteranKits = {
  scott: [
    {
      key: 'aftershock', name: 'Aftershock', icon: '◎', spell: 'shock', target: 'point',
      range: 10, radius: 4.4, core: 2.5, delay: .25, echoDelay: .7,
      damage: [75, 102, 135, 175], cd: [38, 34, 30, 26], slow: .56, color: 0xffb876,
      desc: 'Crack the ground at a point. A wider ring strikes just after the center. Aim the edge of the first strike at enemies to catch them twice.',
    },
    {
      key: 'fault_charge', name: 'Fault Charge', icon: '◭', passive: true,
      duration: 4, range: 7, bonus: [24, 33, 45, 60],
      desc: 'Earthfall and Stonebound prime your next shot for 4 seconds. Shards burst through the target into enemies behind it.',
    },
  ],
  danny: [
    {
      key: 'briar_snare', name: 'Briar Snare', icon: '❧', spell: 'snare', target: 'enemy',
      range: 13, radius: 3.2, delay: .12, projectileSpeed: 25, duration: 1.45,
      damage: [137, 181, 236, 298], cd: [35, 31, 27, 23], color: 0xdb93f7,
      desc: 'Break cover and pin a visible enemy in place. If Nightthorn is still on them, the snare spreads to nearby enemies for half damage.',
    },
    {
      key: 'ambush', name: 'Ambush', icon: '➶', passive: true,
      duration: 4, bonus: [36, 50, 68, 90], slow: .57,
      desc: 'Leaving the Weave primes your next shot for 4 seconds. It deals extra damage and slows the target.',
    },
  ],
  turtle: [
    {
      key: 'iron_circle', name: 'Iron Circle', icon: '◉', spell: 'pulse', target: 'self',
      radius: 4.8, duration: 6, interval: 1, shield: [45, 62, 83, 108],
      damage: [12, 17, 23, 30], slow: .59, cd: [41, 36, 31, 26], color: 0x89dfff,
      desc: 'Carry a ward for 6 seconds. Pulses slow and hurt enemies. Allies gain a shield on entry. Your partner gains 35 extra shield under your Bastion.',
    },
    {
      key: 'shell_guard', name: 'Shell Guard', icon: '⬟', passive: true,
      radius: 5.5, armor: [.15, .2, .25, .3], duration: 3, interval: 10,
      desc: 'Every 10 seconds, protect the weakest nearby ally below half health with 3 seconds of armor. Captains take priority.',
    },
  ],
  john: [
    {
      key: 'barrel_roll', name: 'Barrel Roll', icon: '◍', spell: 'wave', target: 'point',
      range: 11, radius: 1.65, speed: 13, landAtAim: true, endRadius: 3.5,
      damage: [102, 146, 195, 250], stun: .75, endHeal: [63, 84, 112, 145], cd: [36, 32, 28, 24], color: 0xffb963,
      desc: 'Roll a keg to the chosen point. It staggers and damages enemies on the way, then breaks open to heal nearby allies.',
    },
    {
      key: 'second_wind', name: 'Second Wind', icon: '♨', passive: true,
      capacity: 3, heal: [28, 39, 53, 70],
      desc: 'Every third basic hit restores health. The brew heals twice as much while you stand in your own Reprieve puddle.',
    },
  ],
};

const fieldAuras = {
  scott: { desc:'Slow nearby guards and rival soldiers.' },
  danny: { name:'Briar Siphon', desc:'Drain guards and rival soldiers to heal from up to three enemies. Pauses during the Weave.' },
  turtle: { desc:'Give nearby allies extra armor.' },
  john: { desc:'Help nearby allies land more critical hits.' },
};

function veteranKit(hero, second) {
  const [finisher, trait] = veteranKits[hero.key];
  const ability = { ...hero.ability, ...signatures[hero.key], rankLevels: [1, 2, 4, 6] };
  const ultimate = { ...finisher, mana: 0, rankLevels: [4, 6, 8, 10] };
  return {
    ...hero, legacyUpgrades: true, ability, trait, aura: { ...hero.aura, ...fieldAuras[hero.key] },
    abilities: [ability, second, ultimate, trait], abilitySlots: [0, 1, 3, 2],
  };
}

function serpentKit(hero) {
  const [fang, tide, , passive] = hero.abilities;
  const venom = {
    ...fang, name: 'Venom Fang', color: 0xbbf891, damage: [48, 73, 104], fractureBonus: [65, 88, 116],
    desc: 'Send venom down a line. Burst your marks for extra damage. Spend up to 3 essence for 9 more damage each.',
  };
  delete venom.crossBandBonus;
  const pool = {
    key: tide.key, name: 'Coil Tide', icon: '≈', spell: 'tide', target: 'point',
    cd: [12, 11, 10], mana: 59, speed: 8, range: 10, radius: 2.45, duration: 3,
    damage: [41, 63, 89], slow: .59, color: 0x85e9ad,
    desc: 'Roll a slowing pool to a point. It stays for 3 seconds. The first touch marks and hurts each foe, giving up to 3 essence per cast.',
  };
  const trait = {
    ...passive, name: 'Viper Kiss', icon: '◇',
    desc: 'Basic hits and Coil Tide leave venom marks for Venom Fang. Nearby enemy deaths grant essence, up to 6.',
  };
  return { ...hero, venom: true, ability: venom, abilities: [venom, pool, soulbloom, trait] };
}

// Original field captains used the campaign's all-ready lineups. Give them
// the same milestones as the other captains without reassigning any hotkey,
// saved upgrade or simulation slot. Apply these after the field substitutions.
const fourActives = new Set(['alexander', 'tiger', 'aaron']);
const threeActives = new Set(['lina', 'axe', 'sven', 'tynor', 'nightshed', 'draco']);
export function fieldKit(base) {
  const hero = fieldAbilities(base);
  if (!fourActives.has(hero.key) && !threeActives.has(hero.key)) return hero;
  const levels = fourActives.has(hero.key)
    ? [[1, 2, 4], [1, 3, 5], [2, 4, 6], [4, 6, 8]]
    : [[1, 2, 4], [2, 3, 5], [4, 6, 8], [1, 3, 5]];
  const abilities = hero.abilities.map((ability, slot) => ({ ...ability, rankLevels: levels[slot] }));
  // A full mana bar can cover one complete sequence even at top ranks.
  // Preserve opening costs and the campaign versions of both finishers.
  if (hero.key === 'tiger') {
    abilities[0].mana = [75, 77, 82];
    abilities[3].mana = [160, 175, 190];
  }
  if (hero.key === 'lina') abilities[2].mana = [150, 250, 350];
  // These captains spend every upgrade point on a named combat spell.
  // The same saved keys also run campaign perks outside this field.
  if (fourActives.has(hero.key)) return {
    ...hero, ability: abilities[0], abilities, passives: [], aura: { ...hero.aura, fixed: true },
  };
  // Every level-four finisher is on the fourth key. Preserve the saved
  // slot for cooldowns, upgrades and recorded commands.
  return { ...hero, ability: abilities[0], abilities, abilitySlots:[0, 1, 3, 2] };
}

function fieldAbilities(hero) {
  // A campaign aura covers a small squad. On this field it can cover
  // two commanders' troops and every wave leaving the same post.
  // Troop damage starts at 1× and selects the strongest nearby multiplier.
  // The original definition stores the bonus fraction, which never beats 1.
  if (hero.key === 'tiger') {
    return { ...hero, aura: { ...hero.aura, dmgMult:1.12,
      desc:'Nearby allied troops deal 12% more damage.' } };
  }
  if (hero.key === 'aaron') {
    const ability = { ...hero.abilities[0], hp:[140,195,260], dmg:[15,22,29], dur:[10,12,14], cd:19,
      desc:'Call a sentinel for 10, 12 or 14 seconds. It replaces any spirits still fighting.' };
    const aura = { ...hero.aura, regen:2, haste:.08,
      desc:'Nearby allies recover 2 health per second and attack 8% faster.' };
    return { ...hero, aura, ability, abilities:[ability, ...hero.abilities.slice(1)] };
  }
  if (hero.key === 'alexander') {
    const aura = { ...hero.aura, name:'Woodland Blessing', icon:'🍃', regen:2,
      desc:'Nearby allies recover 2 health per second.' };
    return { ...hero, aura, dmg:34, range:11 };
  }
  const second = extraSkills[hero.key];
  if (second) return veteranKit(hero, second);
  // Keep simulation slot IDs stable. Rykus displays slot 1 on E, Nightshed
  // displays slot 2 on R. These substitutions only apply inside Briarford.
  if (hero.key === 'nightshed') return serpentKit(hero);
  if (hero.key === 'sniper') {
    const abilities = hero.abilities.slice();
    abilities[1] = windstep;
    abilities[2] = { ...abilities[2], rankLevels: [4, 6, 8] };
    return { ...hero, ability: abilities[0], abilities };
  }
  return hero;
}

// Mouse, touch and the command receiver share the same landing calculation.
// Input beyond reach selects the direction. Never cross a wall or cut a
// blocked diagonal. A failed landing spends neither mana nor cooldown.
export const STRIDE_MINIMUM = .6;
export function strideEnd(game, hero, ability, input) {
  if (!Number.isFinite(input.x) || !Number.isFinite(input.z)
    || input.x < 0 || input.z < 0 || input.x >= game.map.size || input.z >= game.map.size) return null;
  const dx = input.x - hero.x, dz = input.z - hero.z;
  const distance = Math.sqrt(dx * dx + dz * dz);
  if (distance < STRIDE_MINIMUM) return null;
  const factor = Math.min(1, ability.range / distance);
  const x = simulationCoordinate(hero.x + factor * dx);
  const z = simulationCoordinate(hero.z + factor * dz);
  return { x, z };
}

export function strideTarget(game, hero, ability, input) {
  if ((!game.conquest && !ability.pathStrike) || hero.dodgeT > 0) return null;
  const end = strideEnd(game, hero, ability, input);
  return end && game.clearStride(hero, end.x, end.z) ? end : null;
}

// A dash through a fight on the way to a post can continue that march.
// A retreat, sideways dodge or dash past the post must not pull the hero
// back toward danger. Never keep a pursuit or a siege across a stride.
function continuesAttack(hero, ability, x, z) {
  if (!ability.pathStrike || hero.orderKind !== 'attack' || hero.orderId != null || hero.raidSeat != null
    || !Number.isFinite(hero.orderX) || !Number.isFinite(hero.orderZ)) return false;
  const dx = x - hero.x, dz = z - hero.z;
  const tx = hero.orderX - hero.x, tz = hero.orderZ - hero.z;
  const dot = dx * tx + dz * tz, length2 = dx * dx + dz * dz;
  // Within 60 degrees of the route and the goal still lies ahead.
  return dot > length2 && dot * dot >= .25 * length2 * (tx * tx + tz * tz);
}

// When two centers coincide an attack has no direction vector. Retain
// the caster's last bearing on the same grid as a released projectile.
export function fieldFacing(hero) {
  return {
    dx: simulationCoordinate(Math.sin(hero.facing || 0)),
    dz: simulationCoordinate(Math.cos(hero.facing || 0)),
  };
}

// Measure from the primary target. A second soldier stacked on it
// then projects to exactly zero, even when engines differ in the last
// bit of the caster's position. The three edges include their boundary.
export function insideSweep(unit, target, dx, dz, depth, halfWidth, widening) {
  const epsilon = 1e-10;
  const x = unit.x - target.x, z = unit.z - target.z;
  const along = x * dx + z * dz;
  const across = Math.abs(x * dz - z * dx);
  return along >= -epsilon && along <= depth + epsilon
    && across <= halfWidth + along * widening + epsilon;
}

export function moveBySpell(game, hero, ability, effect) {
  const { x, z } = effect;
  const march = game.conquest && continuesAttack(hero, ability, x, z);
  hero.facing = Math.atan2(x - hero.x, z - hero.z);
  hero.x = x;
  hero.z = z;
  hero.raidSeat = hero.raidSite = hero.focusId = hero.target = hero.targetNest = null;
  if (!march) hero.orderKind = hero.orderId = hero.orderX = hero.orderZ = null;
  hero.moving = false;
  hero.retargetT = 0;
  game.emit({ type: 'stride', key: ability.key, ...spellSource(hero, effect), fx: effect.sx, fz: effect.sz,
    x, z, radius: ability.radius, color: ability.color });
}

export function takeStride(game, hero, ability, effect) {
  moveBySpell(game, hero, ability, effect);
  const { x, z } = effect;
  if (ability.pathStrike) return { ...effect, kind: 'rush' };
  if (ability.key === 'bastion') {
    for (const unit of game.units) {
      if (!unit.dead && game.alliedUnits(hero, unit)
        && (unit.x - x) ** 2 + (unit.z - z) ** 2 <= ability.radius ** 2) {
        applyUnitBuff(unit, 'bastion', hero.id, ability.duration, { armor: ability.armor });
      }
    }
    return null;
  }
  if (ability.key === 'stonebound') return { ...effect, kind: 'blast' };
  return { ...effect, kind: 'ward', x: effect.sx, z: effect.sz };
}
