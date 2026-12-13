import { combatTarget, fractureBand } from './hero-spells.js';

// Call only after sight has been checked. A mark can still be valid
// when it is too far away or too short-lived for this particular wave.
export function reachableMark(hero, target, ability, time) {
  const original = hero.spells?.fractureBands?.[target.id];
  const remaining = hero.spells?.fractures?.[target.id] - time;
  if (!(remaining > 0) || original == null || !ability?.crossBandBonus) return null;
  const travel = Math.hypot(hero.x-target.x, hero.z-target.z) - ability.radius;
  if (travel > ability.range || travel >= ability.speed * remaining) return null;
  return { target, crossed:original !== fractureBand(hero, target) };
}

// The original mark distance persists through refreshes. Use only the
// caster's own live marks and the same vision test as a fresh order.
export function faultlineMarks(game, hero, ability) {
  const marks = hero.spells?.fractures;
  if (!marks || hero.key !== 'tynor' || !ability.crossBandBonus
      || !game?.conquest || hero.dead || game.over) return [];
  const result = [];
  for (const id in marks) {
    const target = combatTarget(game, hero, Number(id));
    if (!target) continue;
    const mark = reachableMark(hero, target, ability, game.time);
    if (mark) result.push(mark);
  }
  return result;
}
