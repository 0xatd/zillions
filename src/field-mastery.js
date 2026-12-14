import { abilityCooldown, setAbilityCooldown } from './hero-abilities.js';
import { spellSource } from './spell-events.js';
import { grantShield } from './conquest-contributions.js';

// Only confirm a payoff after it changed the caster or a partner. No
// target positions in the cue. A blind hit must not reveal a hidden unit.
function confirm(game, hero, effect, gained) {
  game.emit({ type:'mastery', ...spellSource(hero,effect), x:hero.x, z:hero.z, gained });
}

export function inThornRain(hero, point) {
  return hero.spells.effects.some(field => field.key === 'shrapnel' && field.opened && field.t > 0
    && (field.x-point.x)**2 + (field.z-point.z)**2 <= field.radius**2);
}

export function recoverWindstep(game, hero, effect, target) {
  const remaining = abilityCooldown(hero,1);
  if (hero.dead || remaining <= 0 || !inThornRain(hero,target)) return;
  setAbilityCooldown(hero,1,0);
  confirm(game,hero,effect,remaining);
}

export function coveredByBastion(hero, ally) {
  return ally !== hero && ally.hero && ally.spellBuffs?.['bastion:'+hero.id]?.t > 0;
}

export const BASTION_BONUS = 35;

export function circleShield(game, hero, effect, ally) {
  const extra = game.conquest && coveredByBastion(hero,ally) ? BASTION_BONUS : 0;
  const normal = Math.max(ally.shieldHp || 0, effect.shield);
  grantShield(game,hero,ally,effect.shield + extra);
  // Credit only shield above what an ordinary circle would have given.
  if (ally.shieldHp > normal) confirm(game,hero,effect,ally.shieldHp - normal);
}

// A single wave can cross the two lines in either order. Keep its one
// outstanding contact with the travelling effect, so it survives a rejoin
// and cannot combine with a second wave. Spending thread after the pair
// completes must not let trailing contacts pay out again.
export function silkContact(game, hero, wave, kind) {
  if (hero.dead || wave.silk === 'paired' || wave.silk === kind) return;
  if (!wave.silk) {
    wave.silk = kind;
    return;
  }
  wave.silk = 'paired';
  const count = hero.spells.thread || 0;
  const gained = Math.min(2, hero.def.trait.capacity - count);
  if (gained <= 0) return;
  hero.spells.thread = count + gained;
  confirm(game,hero,wave,gained);
}
