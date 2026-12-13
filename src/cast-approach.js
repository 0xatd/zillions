// An explicit, short walk to land a unit-targeted spell. No order on a
// hidden unit, no navigation around walls and no repeated pursuit. The
// command carries only the target id. Peers decide the path and release
// from the issuing side's vision in the same fixed-step simulation.
import { abilityCooldown, heroAbility, heroAbilityUnlocked } from './hero-abilities.js';
import { combatTarget, spellManaCost, spellState, spellTarget, tauntTarget } from './hero-spells.js';
import { unitBuffMod } from './combat-buffs.js';
import { cancelHeroAttack } from './hero-attacks.js';

const LIMIT = 3.5;
// On diagonals, subtracting the segments can leave the budget a few
// trillionths shorter than the last step. Put the endpoint just inside
// the radius at the limit. spellTarget still requires exact cast range.
const WALK_EPSILON = 1e-10;
const length = (x,z) => Math.sqrt(x*x + z*z);

export function approachPoint(game, hero, ability, unit, remaining = LIMIT) {
  if (!game.conquest || !unit || hero.mx || hero.mz || hero.spells?.effects?.some(e=>e.channel && e.delay>0)
    || ability?.target !== 'enemy' || !ability.spell || !ability.range
    || unit.weaveT > 0 || hero.dodgeT > 0 || unitBuffMod(hero,'root')) return null;
  const dx=unit.x-hero.x, dz=unit.z-hero.z, d=length(dx,dz);
  const gap=d-ability.range;
  if (gap<=0 || remaining<=0 || gap>remaining+WALK_EPSILON) return null;
  const part=Math.min(remaining+WALK_EPSILON,gap+.04)/d;
  const x=hero.x+dx*part, z=hero.z+dz*part;
  return game.clearStride(hero,x,z) ? {x,z} : null;
}

function eligible(game,hero,slot) {
  if (!hero || hero.dead || hero.hp<=0 || hero.dodgeT>0 || hero.mx || hero.mz
    || unitBuffMod(hero,'stun') || unitBuffMod(hero,'root') || tauntTarget(game,hero)
    || hero.spells?.effects?.some(e=>e.channel && e.delay>0)
    || !heroAbilityUnlocked(hero,slot) || abilityCooldown(hero,slot)>0
    || hero.spells?.charges?.[slot]?.count===0) return false;
  return (hero.spells?.mana ?? hero.def.mana ?? 0) >= spellManaCost(hero,slot);
}

export function beginApproach(game,hero,slot,id) {
  if (!game.conquest || !eligible(game,hero,slot)) return false;
  const ability=heroAbility(hero.def,slot);
  const foe=combatTarget(game,hero,id);
  const dest=approachPoint(game,hero,ability,foe);
  if (!dest) return false;
  cancelHeroAttack(hero);
  hero.raidSeat=hero.raidSite=hero.orderId=hero.focusId=hero.target=hero.targetNest=null;
  hero.orderKind='move';
  hero.orderX=dest.x;
  hero.orderZ=dest.z;
  // Lives beside the other spell state for snapshots, Watch and hashes.
  spellState(hero).approach={slot,id,left:LIMIT,until:game.steps+45};
  return true;
}

export function stopApproach(hero) {
  if (!hero?.spells?.approach) return;
  delete hero.spells.approach;
  if (hero.orderKind==='move') {
    hero.orderX=hero.orderZ=hero.orderKind=null;
    hero.moving=false;
  }
}

// All four seats decide on the same pre-move positions. A fleeing unit
// can force a miss. Never spend a resource or extend a skill's range.
export function checkApproach(game,hero,seat) {
  const order=hero.spells.approach;
  const { id,slot,left,until }=order;
  if (hero.orderKind!=='move' || !eligible(game,hero,slot) || game.steps>until) return stopApproach(hero);
  const ability=heroAbility(hero.def,slot);
  const foe=combatTarget(game,hero,id);
  if (!foe || foe.weaveT>0 || ability?.target!=='enemy') return stopApproach(hero);
  if (spellTarget(game,hero,ability,{id})) {
    stopApproach(hero);
    hero.facing=Math.atan2(foe.x-hero.x,foe.z-hero.z);
    game.castAbility(seat,slot,{id});
    return;
  }
  const dest=approachPoint(game,hero,ability,foe,left);
  if (!dest) return stopApproach(hero);
  hero.orderX=dest.x;
  hero.orderZ=dest.z;
}

export function stepApproach(game,hero,speed,dt) {
  const {x,z}=hero, dx=hero.orderX-x, dz=hero.orderZ-z;
  const d=length(dx,dz);
  if (d<1e-7 || !(dt>0)) return;
  hero.facing=Math.atan2(dx,dz);
  hero.moving=game._moveActor(hero,dx/d,dz/d,Math.min(speed,d/dt/Math.max(.01,1+unitBuffMod(hero,'speed'))),dt);
  if (!hero.moving) return stopApproach(hero);
  const order = hero.spells.approach;
  order.left = Math.max(0, order.left - length(hero.x-x,hero.z-z));
}
