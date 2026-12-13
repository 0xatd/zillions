// Additional Briarford spells for the veteran captains. The original four
// single-action campaign heroes carry no trait or extra state outside a match.
import { abilityValue as value, dodgeProtected } from './hero-abilities.js';
import { applyUnitBuff, tickCombatTimer } from './combat-buffs.js';
import { fieldFacing } from './conquest-kits.js';
import { grantShield } from './conquest-contributions.js';
import { healTarget, spellSource } from './spell-events.js';

const d2 = (a,b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;

function cue(game, hero, e, type, point, radius, recipients) {
  game.emit({
    type, ...spellSource(hero, e), x: point.x, z: point.z, radius, color: e.color,
    ...(type === 'shieldproc' ? { targetId: point.id } : {}),
    ...(e.soaked ? { soaked:true } : {}),
    ...(recipients?.length ? { recipients } : {}),
  });
}

export function primeAmbush(hero) {
  if (hero.def.trait?.key === 'ambush') hero.spells.ambushT = hero.def.trait.duration;
}

export function prepareVeteranSpell(hero, ability, effect, rank) {
  const state = hero.spells;
  switch (effect.key) {
    case 'stonebound':
      state.faultT = hero.def.trait.duration;
      break;
    case 'aftershock':
      effect.core = ability.core;
      effect.echoDelay = ability.echoDelay;
      break;
    case 'nightthorn':
    case 'briar_snare':
      if (hero.weaveT > 0) primeAmbush(hero);
      hero.stealth = false;
      hero.weaveT = 0;
      hero.weaveHits = null;
      break;
    case 'iron_circle':
      effect.shield = value(ability.shield, rank);
      break;
    case 'barrel_roll':
      effect.endHeal = value(ability.endHeal, rank);
      effect.endRadius = ability.endRadius;
      break;
  }
}

export function veteranAttack(hero, rank) {
  const state = hero.spells, { trait } = hero.def;
  if (state.faultT > 0) {
    state.faultT = 0;
    return { bonus: value(trait.bonus, rank), shards: trait.range, ...fieldFacing(hero) };
  }
  if (state.ambushT > 0) {
    state.ambushT = 0;
    return { bonus: value(trait.bonus, rank), slow: trait.slow };
  }
  return null;
}

// The shot carries the origin and bonus through every save. The target
// can move before impact. Shards then spread beyond its current position.
export function scatterShards(game, hero, target, origin, onHit, opponents, hit) {
  let dx = target.x - origin.x, dz = target.z - origin.z;
  const length = Math.sqrt(dx * dx + dz * dz);
  if (length < .001) ({ dx, dz } = onHit.dx == null ? fieldFacing(hero) : onHit);
  const scale = length < .001 ? 1 : length;
  const effect = { key: 'fault_charge', slot: 3, damage: onHit.bonus };
  for (const unit of opponents) {
    if (unit.dead || unit.id === target.id) continue;
    const x = unit.x - origin.x, z = unit.z - origin.z;
    const along = (x * dx + z * dz) / scale;
    const across = Math.abs(x * dz - z * dx) / scale;
    if (along >= length && along <= onHit.shards && across <= 1 + (along - length) * .5) hit(unit, effect);
  }
}

export function secondWind(game, hero, rank) {
  const state = hero.spells, { trait } = hero.def;
  state.brewHits = (state.brewHits || 0) + 1;
  if (state.brewHits < trait.capacity) return;
  state.brewHits = 0;
  const seat = game.heroes.indexOf(hero);
  const soaked = game.brews.some(e => e.ownerSeat === seat && e.t > 0 && d2(e, hero) <= e.r ** 2);
  const recipients = [];
  healTarget(game, hero, hero, value(trait.heal, rank) * (soaked ? 2 : 1), recipients);
  cue(game, hero, { ...trait, slot: 3, soaked }, 'mend', hero, 1.5, recipients);
}

export function tickVeteranTraits(game, hero, dt, rank) {
  const state = hero.spells, { trait } = hero.def;
  if (state.faultT) state.faultT = hero.dead ? 0 : tickCombatTimer(state.faultT, dt, true);
  if (state.ambushT) state.ambushT = hero.dead ? 0 : tickCombatTimer(state.ambushT, dt, true);
  if (hero.dead && state.brewHits) state.brewHits = 0;
  if (trait.key !== 'shell_guard') return;
  state.shellT = tickCombatTimer(state.shellT || 0, dt, true);
  if (hero.dead || state.shellT) return;
  let best;
  for (const ally of game.units) {
    if (ally.dead || ally.hp <= 0 || ally.hp >= ally.maxHp * .5 || d2(hero, ally) > trait.radius ** 2
      || !game.alliedUnits(hero, ally)) continue;
    if (!best || (ally.hero && !best.hero) ||
        (!!best.hero === !!ally.hero && ally.hp / ally.maxHp < best.hp / best.maxHp)) best = ally;
  }
  if (!best) return;
  applyUnitBuff(best, trait.key, hero.id, trait.duration, { armor: value(trait.armor, rank) });
  state.shellT = trait.interval;
  cue(game, hero, { ...trait, slot: 3 }, 'shieldproc', best, 1.6);
}

export function giveCircleShields(game, hero, effect) {
  for (const ally of game.units) {
    if (ally.dead || ally.hp <= 0 || effect.hit.includes(ally.id)
        || d2(effect, ally) > effect.radius ** 2 || !game.alliedUnits(hero, ally)) continue;
    effect.hit.push(ally.id);
    grantShield(game, hero, ally, effect.shield);
    cue(game, hero, effect, 'shieldproc', ally, 1.4);
  }
}

function shock(game, hero, e, dt, opponents, hit) {
  if (!e.echo) {
    const core = { ...e, radius: e.core };
    for (const unit of opponents) if (d2(e, unit) <= e.core ** 2) hit(unit, core);
    cue(game, hero, e, 'groundstrike', e, e.core);
    e.echo = true;
    e.delay = Math.max(0, e.echoDelay - dt);
    if (e.delay > 0) return true;
  }
  for (const unit of opponents) {
    const distance = d2(e, unit);
    if (distance >= (e.core * .7) ** 2 && distance <= e.radius ** 2) hit(unit, e);
  }
  cue(game, hero, e, 'groundstrike', e, e.radius);
  return false;
}

function snare(game, hero, e, dt, opponents, hit) {
  if (e.rootT == null) {
    const target = opponents.find(u => u.id === e.targetId && !u.dead);
    if (!target || dodgeProtected(target)) return false;
    const cursed = hero.spells.effects.some(other => other.key === 'nightthorn' && other.t > 0
      && other.targetId === target.id && other.kills === (target.killCount || 0));
    e.rootT = e.t;
    for (const unit of opponents) {
      if (unit.dead || dodgeProtected(unit) || (unit !== target && (!cursed || d2(unit, target) > e.radius ** 2))) continue;
      hit(unit, { ...e, root: e.rootT, damage: unit === target ? e.damage : e.damage / 2 });
    }
    cue(game, hero, e, 'groundstrike', target, cursed ? e.radius : .9);
  }
  e.rootT -= dt;
  return e.rootT > 1e-8;
}

export function tickVeteranEffect(game, hero, e, dt, opponents, hit) {
  if (e.kind === 'shock') return shock(game, hero, e, dt, opponents, hit);
  if (e.kind === 'snare') return snare(game, hero, e, dt, opponents, hit);
  return false;
}
