import { abilityCooldown, heroAbility, heroAbilityUnlocked } from './hero-abilities.js';
import { spellManaCost, spellTarget, spellRank, tauntTarget } from './hero-spells.js';
import { unitBuffMod } from './combat-buffs.js';

const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);

// Decide from local sight. Resolve the same targets, cooldowns and mana
// costs as the player and submit at most one spell on this decision tick.
export function castInLane(game, hero, difficulty, allies, nearby, order) {
  if (tauntTarget(game, hero)) return;
  const foe = nearby.find(u => u.hero);
  const target = difficulty === 'casual' ? nearby[0] : foe || nearby[0];
  if (!target) return;
  const reach = distance(hero,target);
  const close = nearby[0];
  const nearest = distance(hero, close);
  const cast = (slot, point) => {
    const ab = heroAbility(hero.def, slot);
    if (!ab || !(ab.spell || ab.cast) || ab.passive || !heroAbilityUnlocked(hero, slot) || abilityCooldown(hero, slot)
        || (hero.spells?.mana ?? hero.def.mana ?? 0) < spellManaCost(hero, slot)
        || hero.spells?.charges?.[slot]?.count === 0) return false;
    const input = { t: 'cast', slot, x: point.x, z: point.z };
    if (ab.target === 'enemy') input.id = point.id;
    if (ab.spell && !spellTarget(game, hero, ab, input)) return false;
    if (ab.spell === 'wave' && distance(hero, point) < .01) return false;
    order(input);
    return true;
  };

  const brutal = difficulty === 'brutal';
  const support = brutal || (difficulty !== 'casual' && hero.level >= 2);
  if (hero.key === 'draco') {
    const wounded = allies.filter(u => u.hp < u.maxHp * .8 && distance(hero, u) < 11)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (wounded && cast(0, wounded)) return;
    if (support && (foe || nearby.length >= 3) && cast(1, hero)) return;
    if (distance(hero, target) < 6) cast(0, hero);
  } else if (hero.key === 'tiger') {
    const group = nearby.filter(u => distance(target, u) < 3).length;
    // Against heroes, Brutal follows a stun with a delayed burst. Save
    // enough mana to use it instead of emptying the pool on lane troops.
    const exposed = foe && (group >= 2 || !foe.moving || unitBuffMod(foe, 'stun') || foe.hp < 160);
    if (brutal && exposed && cast(3, foe)) return;
    if (brutal && !foe && hero.spells?.mana < spellManaCost(hero, 3) + spellManaCost(hero, 1)) return;
    if (support && (foe || group >= 2) && cast(1, target)) return;
    if (brutal && group >= 2 && cast(2, target)) return;
    cast(0, target);
  } else if (hero.key === 'sniper') {
    if (support && foe && !hero.moving && cast(2, foe)) return;
    // Keep a charge for the next fight instead of overlapping identical zones.
    if (!hero.spells?.effects.some(e => e.kind === 'zone' && distance(e, target) < e.radius)) cast(0, target);
  } else if (hero.key === 'turtle') {
    if (nearest < hero.def.ability.radius && cast(0, hero)) return;
    if (support && foe && reach > 2 && reach <= 6 && hero.hp > hero.maxHp * .5) cast(1, foe);
  } else if (hero.key === 'scott') {
    if (nearest <= hero.def.ability.radius && cast(0, hero)) return;
    if (support && reach > 2 && reach < 7 && hero.hp > hero.maxHp * .4) cast(1, target);
  } else if (hero.key === 'john') {
    if (nearest <= hero.def.ability.radius && cast(0, hero)) return;
    const wounded = allies.find(u=>u.hero && u.hp < u.maxHp * .75 && distance(u,hero) <= 8);
    if (wounded && support) cast(1, wounded);
  } else if (hero.key === 'aaron') {
    const hurt = allies.filter(u=>u.hero && u.hp < u.maxHp * .8 && distance(hero,u) < 6.5);
    const spirits = allies.filter(u=>u.ownerHeroId === hero.id);
    if (support && foe && hurt.length && spirits.length < 2 && cast(3,hero)) return;
    if (support && hurt.length && cast(1,hero)) return;
    if (!spirits.length && cast(0,hero)) return;
    if (support && nearby.length > 1) cast(2, target);
  } else if (hero.key === 'danny') {
    if (hero.weaveT > 1) return;
    if (support && foe && cast(1,foe)) return;
    // Invisible heroes cannot claim. Save stealth for a contested post
    // or an escape, so a lone guard cannot stall a clear capture.
    if (foe && (hero.hp < hero.maxHp * .45 || reach < 4)) cast(0, hero);
  } else if (hero.key === 'lina') {
    if (foe && support && foe.hp < 360 && cast(2,foe)) return;
    if (support && (foe || nearby.length > 2) && cast(1, target)) return;
    cast(0,target);
  } else if (hero.key === 'sven') {
    if (reach < 4 && support && foe && cast(2,hero)) return;
    if (cast(0,target)) return;
    if (support && nearest < 6) cast(1,hero);
  } else if (hero.key === 'axe') {
    if (support && foe && distance(hero,foe) < 2
      && foe.hp <= heroAbility(hero.def,2).damage[spellRank(hero,2)] && cast(2,foe)) return;
    if (nearest < 3.15 && cast(0,hero)) return;
    if (support) cast(1,target);
  } else if (hero.key === 'tynor' || hero.key === 'nightshed') {
    const marked = hero.spells?.fractures?.[target.id] > game.time;
    if (support && hero.key === 'nightshed') {
      const weak = allies.find(u => u.hero && u.hp < u.maxHp * .65 && distance(hero,u) < 9);
      if (weak && cast(2,weak)) return;
    }
    if (support && hero.key === 'tynor' && (marked || nearby.length > 2) && cast(2,target)) return;
    if (support && (marked || foe) && cast(1,target)) return;
    cast(0,target);
  } else if (hero.key === 'alexander') {
    if (support && nearest < 5 && cast(1,hero)) return;
    if (support && foe && reach > 5 && !hero.moving && cast(3,foe)) return;
    if (cast(0,target)) return;
    if (support && reach > 5) cast(2,hero);
  }
}
