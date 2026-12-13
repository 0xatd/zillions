// A short walk to land a spell on a visible opponent or a fixed patch
// of ground. A ground order never picks up or follows a unit. Peers
// compute movement and release from the same pre-move positions.
import { abilityCooldown, heroAbility, heroAbilityUnlocked } from './hero-abilities.js';
import { combatTarget, spellManaCost, spellState, spellTarget, tauntTarget, visibleCastPoint } from './hero-spells.js';
import { unitBuffMod } from './combat-buffs.js';
import { cancelHeroAttack } from './hero-attacks.js';

const LIMIT = 3.5;
// On diagonals, subtracting the segments can leave the budget a few
// trillionths shorter than the last step. Put the endpoint just inside
// the radius at the limit. spellTarget still requires exact cast range.
const WALK_EPSILON = 1e-10;
const length = (x,z) => Math.sqrt(x*x + z*z);

// Dashes, aimed bearings and relay orders have their own precise
// targeting contracts. A failed escape must never start a walk.
const fields = new Set(['blast','pulse','seed','shock','tide','ward','zone']);

export function fieldApproach(ability) {
  return ability?.target === 'point' && fields.has(ability.spell)
    && !ability.requiresFooting && !ability.friendlyRelay && !ability.channel;
}

export function approachPoint(game, hero, ability, point, remaining = LIMIT) {
  if (!game.conquest || !point || !ability?.spell || !ability.range
    || hero.mx || hero.mz || hero.spells?.effects?.some(e=>e.channel && e.delay>0)
    || hero.dodgeT > 0 || unitBuffMod(hero,'root')) return null;
  if (ability.target === 'enemy') {
    if (point.weaveT > 0) return null;
  } else if (!fieldApproach(ability) || point.id != null ||
    !Number.isFinite(point.x) || !Number.isFinite(point.z) || point.x < 0 || point.z < 0
    || point.x >= game.map.size || point.z >= game.map.size) return null;
  const dx=point.x-hero.x, dz=point.z-hero.z, d=length(dx,dz);
  const gap=d-ability.range;
  if (gap<=0 || remaining<=0 || gap>remaining+WALK_EPSILON) return null;
  if (ability.target === 'point' && !visibleCastPoint(game, hero, point)) return null;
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

export function beginApproach(game,hero,slot,id,ground) {
  if (!game.conquest || !eligible(game,hero,slot)) return false;
  const ability=heroAbility(hero.def,slot);
  const target=id == null ? ground : combatTarget(game,hero,id);
  if ((ability?.target === 'enemy') !== (id != null)) return false;
  const dest=approachPoint(game,hero,ability,target);
  if (!dest) return false;
  cancelHeroAttack(hero);
  hero.raidSeat=hero.raidSite=hero.orderId=hero.focusId=hero.target=hero.targetNest=null;
  hero.orderKind='move';
  hero.orderX=dest.x;
  hero.orderZ=dest.z;
  // Lives beside the other spell state for snapshots, Watch and hashes.
  const input = id == null ? {x:ground.x,z:ground.z} : {id};
  spellState(hero).approach={slot,...input,left:LIMIT,until:game.steps+45};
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
  const point=id == null ? order : combatTarget(game,hero,id);
  if (id == null ? !fieldApproach(ability) || !visibleCastPoint(game,hero,point)
    : !point || point.weaveT>0 || ability?.target!=='enemy') return stopApproach(hero);
  const input = id == null ? {x:order.x,z:order.z} : {id};
  if (spellTarget(game,hero,ability,input)) {
    stopApproach(hero);
    hero.facing=Math.atan2(point.x-hero.x,point.z-hero.z);
    game.castAbility(seat,slot,input);
    return;
  }
  const dest=approachPoint(game,hero,ability,point,left);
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
