// Captain-specific spell rules. All timers, resources and target IDs live
// in the existing hero.spells or unit.spellBuffs snapshots. A hit callback
// joins the same simultaneous volley as other spells in hero-spells.js.
import { abilityValue as value, dodgeProtected } from './hero-abilities.js';
import { applyUnitBuff, FIELD_TIME_EPSILON, tickCombatTimer } from './combat-buffs.js';
import { recallBlock } from './wing-recall.js';
import { moveBySpell } from './conquest-kits.js';
import { simulationCoordinate } from './simulation-coordinate.js';
import {
  giveCircleShields, prepareVeteranSpell, secondWind, tickVeteranEffect, tickVeteranTraits,
} from './veteran-spells.js';
import { healTarget, spellSource } from './spell-events.js';

const d2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const alive = u => !u.dead && u.hp > 0;
const inCircle = (e, u) => alive(u) && d2(e, u) <= e.radius ** 2;

export function areaCue(game, hero, effect, type = 'groundstrike', recipients) {
  const { x, z, radius } = effect;
  const color = effect.kind === 'blast' ? effect.color || 0xff7844 : effect.color;
  game.emit({
    type, ...spellSource(hero, effect), x, z, radius, color,
    ...(recipients?.length ? { recipients } : {}),
    ...(effect.key === 'caldera' ? { heat: hero.spells.heat || 0 } : {}),
    ...(effect.key === 'kiln_heart' ? { heat: effect.heat } : {}),
    ...(effect.key === 'moon_stitch' ? { thread: effect.thread } : {}),
    ...(effect.kind === 'guard' ? { counters: effect.counters } : {}),
    ...(effect.kind === 'pulse' && effect.pulses > 0 ? { pulse: effect.pulses, total: effect.total } : {}),
  });
}

function addResource(hero, key, count) {
  const state = hero.spells;
  state[key] = Math.min(hero.def.trait.capacity, (state[key] || 0) + count);
}

function grow(game, hero, seed) {
  const { trait } = hero.def;
  if (seed.delay > 0 || seed.t <= 0 || seed.growth >= trait.capacity) return;
  seed.growth++;
  seed.radius += trait.growth;
  // Mature patches already signal the final burst with a ground strike.
  if (seed.growth < trait.capacity) {
    game.emit({ type: 'seedgrowth', ...spellSource(hero, trait, 3),
      x: seed.x, z: seed.z, radius: seed.radius, growth: seed.growth });
  }
}

function markChill(game, hero, target, duration) {
  const chilled = hero.spells.chill ||= {};
  chilled[target.id] = game.time + duration;
}

// Resolve modifiers at release. Walking away with a shot in flight cannot
// give it a new rank, consume a second quill or draw on newly earned heat.
export function captainAttackDamage(hero, rank) {
  const { trait } = hero.def;
  const state = hero.spells;
  if (trait.key === 'sharp_quill' && state.quillT > 0) {
    state.quillT = 0;
    return value(trait.bonus, rank);
  }
  if (trait.key === 'hot_blood') return (state.heat || 0) * value(trait.bonus, rank);
  return 0;
}

export function captainAttackImpact(game, hero, target, rank) {
  if (!alive(hero)) return;
  const { trait } = hero.def;
  switch (trait.key) {
    case 'deep_roots':
      for (const seed of hero.spells.effects) {
        if (seed.kind === 'seed' && d2(seed, target) <= seed.radius ** 2) grow(game, hero, seed);
      }
      break;
    case 'winter_touch':
      if (alive(target)) markChill(game, hero, target, value(trait.duration, rank));
      break;
    case 'second_wind':
      secondWind(game, hero, rank);
      break;
    case 'silver_thread':
    case 'hot_blood': {
      const key = trait.key === 'silver_thread' ? 'thread' : 'heat';
      if (hero.spells[key] >= trait.capacity) break;
      addResource(hero, key, 1);
      game.emit({ type:key, ...spellSource(hero, trait, 3), x:hero.x, z:hero.z, [key]:hero.spells[key] });
      break;
    }
  }
}

export function recordGuardHit(game, hero) {
  for (const e of hero.spells?.effects || []) {
    if (e.kind !== 'guard' || e.counters >= e.capacity) continue;
    e.counters++;
    game.emit({ type:'fleececharge', ...spellSource(hero, e), x:hero.x, z:hero.z, counters:e.counters });
  }
}

export function tickCaptainTraits(game, hero, dt, rank) {
  if (hero.def.legacyUpgrades) return tickVeteranTraits(game, hero, dt, rank);
  const state = hero.spells;
  if (state.quillT) state.quillT = hero.dead ? 0 : tickCombatTimer(state.quillT, dt, true);
  if (state.chill) {
    for (const id of Object.keys(state.chill)) {
      if (state.chill[id] <= game.time + FIELD_TIME_EPSILON) delete state.chill[id];
    }
  }
  if (hero.dead) {
    if (state.heat) state.heat = 0;
    if (state.thread) state.thread = 0;
  }
}

// Use the same cap for a prospective finisher and the actual impact.
// The latter reads health again after any intervening healing or damage.
export function duskFallBonus(target, missing, limit) {
  return Math.min(limit, Math.max(0, target.maxHp - target.hp) * missing);
}

// Apply target-specific conditions at impact, after any simultaneous healing.
// Each Iska tracks only her own Chill, including when both sides pick her.
export function captainHit(game, hero, effect, target) {
  if (effect.key === 'dusk_fall') {
    const bonus = duskFallBonus(target, effect.missing, effect.limit);
    return { ...effect, damage: effect.damage + bonus, crit: bonus === effect.limit };
  }
  if (hero.key !== 'iska') return effect;
  const chilled = (hero.spells.chill?.[target.id] || 0) > game.time;
  if (effect.key === 'ice_break' && chilled) {
    delete hero.spells.chill[target.id];
    return { ...effect, damage: effect.damage + effect.bonus, stun: effect.freeze, crit: true };
  }
  if (effect.chill) {
    markChill(game, hero, target, effect.chill);
    if (effect.final && chilled) return { ...effect, stun: effect.freeze, crit: true };
  }
  return effect;
}

function recall(game, hero, ability, effect) {
  const state = hero.spells;
  const anchor = state.effects.find(e => e.kind === 'feather' && e.t > 0);
  // Keep the slash centered at departure, even if the return is blocked.
  effect.kind = 'blast';
  if (!anchor) return;
  state.effects = state.effects.filter(e => e !== anchor);
  if (recallBlock(game,hero,ability,anchor)) return;
  moveBySpell(game, hero, ability, { ...effect, x: anchor.x, z: anchor.z });
  state.quillT = hero.def.trait.duration;
}

// Called only after all target, cooldown and resource checks succeed.
export function prepareCaptainSpell(game, hero, ability, e, rank, traitRank) {
  const state = hero.spells, { trait } = hero.def;
  if (e.kind === 'pulse') {
    e.pulses = 0;
    e.interval = ability.interval;
    e.total = ability.duration / ability.interval;
  }
  if (hero.def.legacyUpgrades) return prepareVeteranSpell(hero, ability, e, rank);
  switch (e.key) {
    case 'thorn_seed':
      e.growth = 0;
      e.root = value(ability.root, rank);
      break;
    case 'wild_bloom':
      e.bonus = value(trait.bonus, traitRank);
      // Let a newly planted seed open first when both keys arrive together.
      for (const seed of state.effects) if (seed.kind === 'seed') e.delay = Math.max(e.delay, seed.delay);
      break;
    case 'ice_break':
      e.bonus = value(ability.bonus, rank);
      e.freeze = value(ability.freeze, rank);
      break;
    case 'whiteout':
    case 'rime_lance':
      e.chill = value(trait.duration, traitRank);
      if (ability.freeze) e.freeze = ability.freeze;
      break;
    case 'raven_step':
      state.effects = state.effects.filter(item => item.kind !== 'feather');
      state.effects.push({ kind: 'feather', key: e.key, slot: e.slot, x: e.sx, z: e.sz,
        radius: e.radius, t: e.t, color: e.color, delay: 0 });
      state.quillT = trait.duration;
      break;
    case 'wing_recall':
      recall(game, hero, ability, e);
      break;
    case 'dusk_fall':
      e.missing = ability.missing;
      e.limit = value(ability.limit, rank);
      break;
    case 'horn_rush':
      e.armor = value(trait.armor, traitRank);
      break;
    case 'iron_fleece':
      e.counters = 0;
      e.capacity = ability.capacity;
      e.bonus = value(ability.bonus, rank);
      for (const ally of game.units) {
        if (game.alliedUnits(hero, ally) && inCircle(e, ally)) {
          applyUnitBuff(ally, e.key, hero.id, e.t, { armor: value(ability.armor, rank) });
        }
      }
      break;
    case 'moon_stitch':
      e.thread = state.thread || 0;
      e.heal += e.thread * value(trait.bonus, traitRank);
      state.thread = 0;
      break;
    case 'moonwake':
      e.haste = ability.haste;
      break;
    case 'cinder_fan':
      e.range = ability.range;
      e.cosine = simulationCoordinate(Math.cos(ability.halfAngle * Math.PI / 180));
      break;
    case 'kiln_heart':
      e.heat = state.heat || 0;
      e.heatBonus = value(ability.bonus, rank);
      state.heat = 0;
      break;
  }
}

// Reserve existing heat on input, then include only the attacks and
// pulses that resolve before this burst in the same simulation step.
export function resolveKilnHeart(hero, effect) {
  if (effect.heatBonus == null) return; // Older queued bursts already include their bonus.
  effect.heat = Math.min(hero.def.trait.capacity, effect.heat + (hero.spells.heat || 0));
  const bonus = effect.heat * effect.heatBonus;
  effect.damage += bonus;
  effect.heal += bonus;
  hero.spells.heat = 0;
}

// The same capsule fits a dash and one tick of a moving ribbon.
export function touchesPath(unit, x, z, dx, dz, length, radius) {
  const along = Math.max(0, Math.min(length, (unit.x - x) * dx + (unit.z - z) * dz));
  return (unit.x - x - dx * along) ** 2 + (unit.z - z - dz * along) ** 2 <= radius ** 2;
}

export function healCircle(game, hero, effect) {
  const recipients = [];
  for (const ally of game.units) {
    if (!inCircle(effect, ally) || !game.alliedUnits(hero, ally)) continue;
    if (effect.key === 'kiln_heart' && ally !== hero) continue;
    healTarget(game, hero, ally, effect.heal, recipients);
    if (effect.haste) applyUnitBuff(ally, effect.key, hero.id, effect.interval, { speed: effect.haste });
  }
  areaCue(game, hero, effect, 'mend', recipients);
}

function follow(hero, effect) {
  effect.x = simulationCoordinate(hero.x);
  effect.z = simulationCoordinate(hero.z);
}

export function slam(game, hero, effect, opponents, hit) {
  follow(hero, effect);
  for (const target of opponents) if (inCircle(effect, target)) hit(target, effect);
  areaCue(game, hero, effect);
}

function rush(game, hero, e, opponents, hit) {
  const dx = e.x - e.sx, dz = e.z - e.sz, length = Math.sqrt(dx * dx + dz * dz);
  let count = 0;
  for (const target of opponents) {
    if (!alive(target) || !touchesPath(target, e.sx, e.sz, dx / length, dz / length, length, e.radius)) continue;
    if (!dodgeProtected(target)) count++;
    hit(target, e);
  }
  if (count && e.armor && alive(hero)) {
    const { trait } = hero.def;
    applyUnitBuff(hero, trait.key, hero.id, trait.duration, { armor: e.armor * Math.min(count, trait.capacity) });
  }
}

function fan(hero, e, opponents, hit) {
  let count = 0;
  for (const target of opponents) {
    const dx = target.x - e.sx, dz = target.z - e.sz;
    const distance = Math.sqrt(dx * dx + dz * dz);
    if (!alive(target) || distance > e.range || dx * e.dx + dz * e.dz < e.cosine * distance) continue;
    if (!dodgeProtected(target)) count++;
    hit(target, e);
  }
  if (count && alive(hero)) addResource(hero, 'heat', count);
}

function seed(game, hero, e, dt, opponents, hit) {
  if (e.rootT == null) {
    e.rootT = e.root;
    for (const target of opponents) if (inCircle(e, target)) hit(target, e);
    areaCue(game, hero, e);
  }
  if (!e.mature && e.growth >= hero.def.trait.capacity) {
    e.mature = true;
    const strike = { ...e, root: 0 };
    for (const target of opponents) if (inCircle(e, target)) hit(target, strike);
    areaCue(game, hero, e);
  }
  e.rootT = tickCombatTimer(e.rootT, dt, true);
  e.t -= dt;
}

function bloom(game, hero, e, opponents, hit) {
  const flowers = [e];
  for (const seed of hero.spells.effects) {
    if (seed.kind === 'seed' && seed.t > 0 && !seed.delay) {
      flowers.push({ ...e, x: seed.x, z: seed.z, radius: seed.radius, damage: e.damage + seed.growth * e.bonus });
    }
  }
  for (const flower of flowers) areaCue(game, hero, flower);
  for (const target of opponents) {
    let best;
    for (const flower of flowers) {
      if (inCircle(flower, target) && (!best || flower.damage > best.damage)) best = flower;
    }
    if (best) hit(target, best);
  }
}

function pulse(game, hero, e, dt, opponents, hit) {
  if (e.key === 'caldera' || e.key === 'iron_circle') follow(hero, e);
  e.t -= dt;
  // Pulse on arrival and each full interval thereafter. Cap the count
  // independently of floating point remainder on the very last tick.
  while (e.pulses < e.total && e.t <= (e.total - e.pulses) * e.interval + 1e-8) {
    e.pulses++;
    if (e.key === 'caldera') addResource(hero, 'heat', 1);
    if (e.key === 'heartwood') {
      for (const seed of hero.spells.effects) {
        if (seed.kind === 'seed' && d2(e, seed) <= e.radius ** 2) grow(game, hero, seed);
      }
    }
    if (e.shield) giveCircleShields(game, hero, e);
    if (e.heal) healCircle(game, hero, e);
    const strike = { ...e, final: e.pulses === e.total };
    for (const target of opponents) if (inCircle(e, target)) hit(target, strike);
    if (!e.heal) areaCue(game, hero, e);
  }
}

export function tickCaptainEffect(game, hero, e, dt, opponents, hit) {
  switch (e.kind) {
    case 'rush':
      rush(game, hero, e, opponents, hit);
      return false;
    case 'fan':
      fan(hero, e, opponents, hit);
      return false;
    case 'feather':
      e.t -= dt;
      return !hero.dead && e.t > 1e-8;
    case 'guard':
      if (hero.dead) return false;
      follow(hero, e);
      e.t -= dt;
      if (e.t > 1e-8) return true;
      e.damage += e.counters * e.bonus;
      slam(game, hero, e, opponents, hit);
      return false;
    case 'seed':
      seed(game, hero, e, dt, opponents, hit);
      return e.t > 1e-8;
    case 'bloom':
      bloom(game, hero, e, opponents, hit);
      return false;
    case 'pulse':
      if ((e.key === 'caldera' || e.key === 'iron_circle') && hero.dead) return false;
      pulse(game, hero, e, dt, opponents, hit);
      return e.t > 1e-8;
    default:
      return tickVeteranEffect(game, hero, e, dt, opponents, hit);
  }
}
