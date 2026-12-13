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

export function fieldKit(hero) {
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
    const aura = { ...hero.aura, name:'Woodland Blessing', regen:2,
      desc:'Nearby allies recover 2 health per second.' };
    return { ...hero, aura, dmg:34, range:11 };
  }
  const second = extraSkills[hero.key];
  if (second) return { ...hero, legacyUpgrades: true, abilities: [hero.ability, second] };
  // Keep simulation slot IDs stable. Rykus displays slot 1 on E, Nightshed
  // displays slot 2 on R. These substitutions only apply inside Briarford.
  if (hero.key === 'sniper' || hero.key === 'nightshed') {
    const abilities = hero.abilities.slice();
    if (hero.key === 'sniper') {
      abilities[1] = windstep;
      abilities[2] = { ...abilities[2], rankLevels: [4, 6, 8] };
    } else abilities[2] = soulbloom;
    return { ...hero, abilities };
  }
  return hero;
}

// Mouse, touch and the command receiver share the same landing calculation.
// Input beyond reach selects the direction. Never cross a wall or cut a
// blocked diagonal. A failed landing spends neither mana nor cooldown.
export function strideTarget(game, hero, ability, input) {
  if ((!game.conquest && !ability.pathStrike) || hero.dodgeT > 0 || !Number.isFinite(input.x) || !Number.isFinite(input.z)
    || input.x < 0 || input.z < 0 || input.x >= game.map.size || input.z >= game.map.size) return null;
  const dx = input.x - hero.x, dz = input.z - hero.z;
  const distance = Math.sqrt(dx * dx + dz * dz);
  if (distance < .6) return null;
  const factor = Math.min(1, ability.range / distance);
  const x = simulationCoordinate(hero.x + factor * dx);
  const z = simulationCoordinate(hero.z + factor * dz);
  if (!game.clearStride(hero, x, z)) return null;
  return { x, z };
}

export function moveBySpell(game, hero, ability, effect) {
  const { x, z } = effect;
  hero.facing = Math.atan2(x - hero.x, z - hero.z);
  hero.x = x;
  hero.z = z;
  hero.raidSeat = hero.raidSite = hero.focusId = hero.target = hero.targetNest = null;
  hero.orderKind = hero.orderId = hero.orderX = hero.orderZ = null;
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
