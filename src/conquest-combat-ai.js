import { abilityCooldown, heroAbility, heroAbilityUnlocked } from './hero-abilities.js';
import { spellManaCost, spellTarget, spellRank, tauntTarget } from './hero-spells.js';
import { recallBlock } from './wing-recall.js';
import { duskFallBonus } from './captain-spells.js';
import { unitBuffMod } from './combat-buffs.js';
import { coveredByBastion } from './field-mastery.js';
import { atHomeKeep } from './conquest.js';
import { unitSeat } from './castle-rival-combat.js';

const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);

// In the old first-choice order a veteran could spend all nine points
// before reaching the branch shared by the signature and finisher.
export function chooseLaneUpgrade(game, hero, difficulty) {
  if (!hero.skillPoints || hero.dead) return null;
  const available = game.heroUpgradeChoices(hero).filter(c => c.rank < c.max && hero.level >= (c.requiredLevel || 1));
  if (available.length < 2) return available[0] || null;
  // Three-active kits save their finisher in slot 2. Four-active kits
  // save it in slot 3. Normal develops each branch before specializing.
  const finish = hero.def.abilities[3].passive ? 'ult' : 'passive2';
  const priority = hero.def.legacyUpgrades
    ? ['ult', 'passive2', 'passive1', 'aura']
    : [finish, 'aura', 'passive1', finish === 'ult' ? 'passive2' : 'ult'];
  return available.sort((a, b) => {
    if (difficulty !== 'brutal' && a.rank !== b.rank) return a.rank - b.rank;
    if (difficulty === 'casual') return 0;
    return priority.indexOf(a.key) - priority.indexOf(b.key);
  })[0];
}

// Brutal reads the same ranked damage and rounded shield that a player
// sees on a visible captain. A dodge or late heal can still save the target.
function canFinish(hero, foe) {
  const ability = heroAbility(hero.def, 2), rank = spellRank(hero, 2);
  const bonus = ability.missing ? duskFallBonus(foe, ability.missing, ability.limit[rank]) : 0;
  return foe.hp + Math.ceil(foe.shieldHp || 0) <= ability.damage[rank] + bonus;
}

// Decide from local sight. Resolve the same targets, cooldowns and mana
// costs as the player and submit at most one spell on this decision tick.
export function castInLane(game, hero, difficulty, allies, nearby, order, escape = null) {
  if (tauntTarget(game, hero)) return;
  const foe = nearby.find(u => u.hero);
  const target = difficulty === 'casual' ? nearby[0] : foe || nearby[0];
  const cast = (slot, point) => {
    const ab = heroAbility(hero.def, slot);
    if (!ab || !(ab.spell || ab.cast) || ab.passive || !heroAbilityUnlocked(hero, slot) || abilityCooldown(hero, slot)
        || (hero.spells?.mana ?? hero.def.mana ?? 0) < spellManaCost(hero, slot)
        || hero.spells?.charges?.[slot]?.count === 0) return false;
    if (ab.channel && (hero.mx || hero.mz || hero.dodgeT > 0)) return false;
    const input = { t: 'cast', slot, x: point.x, z: point.z };
    if (ab.target === 'enemy') input.id = point.id;
    if (ab.spell && !spellTarget(game, hero, ab, input)) return false;
    if ((ab.spell === 'wave' || ab.spell === 'fan') && distance(hero, point) < .01) return false;
    order(input);
    return true;
  };

  const brutal = difficulty === 'brutal';
  const support = brutal || (difficulty !== 'casual' && hero.level >= 2);
  // Decide to run before choosing a direction for a stride. A dash
  // leaves its own feather behind. Returning to it under pursuit can
  // otherwise undo the entire escape on the next decision.
  if (escape && target) {
    const feather = hero.spells?.effects.find(e => e.kind === 'feather');
    if (support && feather && distance(feather, escape) < distance(hero, escape)
      && !recallBlock(game, hero, heroAbility(hero.def, 1), feather) && cast(1, hero)) return;
    const leap = hero.def.abilities.findIndex(ab => ab.spell === 'stride');
    if ((leap === 0 || (leap > 0 && support)) && cast(leap, escape)) return;
  }
  if (hero.key === 'vesper') {
    // A wounded partner may have escaped pursuit. Healing still works when
    // there is no visible enemy to use as an aim point.
    const hurt = allies.filter(u => u.hero && !(u.weaveT > 0) && u.hp < u.maxHp * .8 && distance(hero, u) <= 11)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id - b.id);
    const ally = hurt[0];
    // Aim between two allies when both fit. Keep a margin for their
    // movement before impact. A lone ally can share a Stitch with a foe.
    const center = (slot, second) => second && distance(ally, second) < heroAbility(hero.def, slot).radius * 1.75
      ? { x:(ally.x + second.x) / 2, z:(ally.z + second.z) / 2 } : ally;
    if (support && ally && (hurt.length > 1 || ally.hp < ally.maxHp * .45) && cast(2, center(2, hurt[1]))) return;
    if (ally && cast(0, center(0, hurt[1] || target))) return;
    const line = hurt.find(u => u !== hero) || target;
    if (support && line && cast(1, line)) return;
    if (target) cast(0, target);
    return;
  }
  if (hero.key === 'draco') {
    const seat = unitSeat(game, hero), side = game.castleRelations.sides[seat];
    // A relay is a channel. Commit to it before asking the normal retreat
    // logic to walk home, and use the same open tile under the towers.
    if (support && target && hero.hp < hero.maxHp * .3) {
      const home = game.hqFor(seat);
      if (home) {
        const cover = { x:home.cx + (side ? -5 : 5), z:home.cz };
        if (distance(hero, cover) > 10 && cast(2, cover)) return;
      }
    }
    const wounded = allies.filter(u => u.hp < u.maxHp * .8 && !(u.weaveT > 0)
      && (u.hero || target) && distance(hero, u) < 11)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id - b.id)[0];
    if (wounded && cast(0, wounded)) return;
    if (!target) {
      if (!support || hero.hp < hero.maxHp * .6) return;
      // An ally in the ring supplies sight. A hidden scout or a flag alone
      // cannot summon Draco through the fog.
      const post = game.conquest.sites.find(p => p.owner === side && distance(hero, p) > 12
        && allies.some(u => u.hero && u !== hero && !(u.weaveT > 0)
          && u.hp < u.maxHp * .7 && distance(u, p) <= p.radius));
      if (post) cast(2, post);
      return;
    }
    if (support && (foe || nearby.length >= 3) && cast(1, hero)) return;
    if (distance(hero, target) < 6) cast(0, hero);
    return;
  }
  if (!target) {
    // An instant pulse can catch a running ally. A lingering mist needs a
    // stationary one. Both can save their mana at a friendly Keep.
    if (!support || (hero.key !== 'aaron' && hero.key !== 'john')) return;
    const pulse = hero.key === 'aaron', heal = heroAbility(hero.def, 1);
    const wounded = allies.filter(u => u.hero && !(u.weaveT > 0) && u.hp < u.maxHp * .6
      && (pulse || !u.moving) && distance(hero, u) <= (pulse ? heal.radius : heal.range)
      && !atHomeKeep(game, u, unitSeat(game, u)))
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id - b.id)[0];
    if (wounded) cast(1, pulse ? hero : wounded);
    return;
  }
  const reach = distance(hero, target);
  const close = nearby[0], nearest = distance(hero, close);
  if (hero.key === 'rowan') {
    const seeds = hero.spells?.effects.filter(e => e.kind === 'seed' && !e.delay) || [];
    const trapped = seeds.some(seed => nearby.some(u => distance(u, seed) <= seed.radius));
    if (support && (trapped || nearest <= heroAbility(hero.def, 1).radius) && cast(1, hero)) return;
    if (support && (foe || nearby.length >= 3) && seeds.length && cast(2, target)) return;
    cast(0, target);
  } else if (hero.key === 'iska') {
    const chilled = nearby.find(u => hero.spells?.chill?.[u.id] > game.time);
    if (support && chilled && cast(1, chilled)) return;
    if (support && (foe || nearby.length >= 3) && cast(2, target)) return;
    cast(0, target);
  } else if (hero.key === 'corvin') {
    // Land a basic attack between stepping in and returning. An early
    // retreat at low health is more valuable than waiting for the strike.
    const anchor = hero.spells?.effects.find(e => e.kind === 'feather');
    if (support && foe && reach <= 4
        && (brutal ? canFinish(hero, foe) : foe.hp < foe.maxHp * .48) && cast(2, foe)) return;
    if (escape) return;
    if (support && anchor && (hero.hp < hero.maxHp * .4 ||
        (!hero.spells.quillT && nearest < heroAbility(hero.def, 1).radius)) && cast(1, hero)) return;
    if (hero.hp > hero.maxHp * .3 && reach < 7.5 && cast(0, target)) return;
    if (support && !anchor && nearest <= 2.6) cast(1, hero);
  } else if (hero.key === 'torren') {
    if (support && nearest <= 4 && (foe || nearby.length > 1) && cast(1, hero)) return;
    if (support && foe && reach <= 4 && !unitBuffMod(foe, 'stun') && cast(2, hero)) return;
    if (!escape && nearest < 7) cast(0, reach < 7 ? target : close);
  } else if (hero.key === 'kesh') {
    if (support && nearest <= 3.1 && (hero.spells?.heat >= 3 || hero.hp < hero.maxHp * .45)
        && cast(1, hero)) return;
    if (support && nearest <= 3.6 && (foe || nearby.length >= 2) && cast(2, hero)) return;
    if (nearest <= heroAbility(hero.def, 0).range) cast(0, reach <= 5.4 ? target : close);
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
    if (!escape && support && nearest < 3.5 && nearest > .05) {
      const back = -heroAbility(hero.def, 1).range / nearest;
      if (cast(1, { x:hero.x + (close.x - hero.x) * back, z:hero.z + (close.z - hero.z) * back })) return;
    }
    const rain = hero.spells?.effects.some(e => e.key === 'shrapnel' && distance(e, target) < e.radius);
    // After stepping out, catch the pursuer in rain before committing to
    // the channel. A fleeing ranger must still be able to reach his Keep.
    const counter = !escape && support && foe && heroAbilityUnlocked(hero,2) && !abilityCooldown(hero,2);
    if (counter && (abilityCooldown(hero,1) || reach < 8) && foe.hp > 150) {
      const mana = hero.spells.mana - spellManaCost(hero,2);
      if (!rain && mana >= spellManaCost(hero,0) && cast(0,foe)) return;
      // Create space when the pursuer enters the patch, but keep them
      // in sight and in the ten-tile skirmish on the next decision.
      if (rain && reach > .05 && reach < 8 && mana >= spellManaCost(hero,1)) {
        const away = (9-reach) / reach;
        if (cast(1,{x:hero.x + (hero.x-foe.x)*away, z:hero.z + (hero.z-foe.z)*away})) return;
      }
    }
    if (support && foe && !escape && (!hero.moving || (counter && rain)) && cast(2, foe)) return;
    if (!rain) cast(0, target);
  } else if (hero.key === 'turtle') {
    // Cover the endangered partner first, then spend Iron Circle on the
    // next decision if both captains are still in the fight.
    if (support && !escape && heroAbilityUnlocked(hero,2) && !abilityCooldown(hero,2)) {
      const partner = allies.find(u => u !== hero && u.hero && !u.dead && !(u.weaveT > 0));
      const ward = heroAbility(hero.def,2), rush = heroAbility(hero.def,1);
      if (partner && coveredByBastion(hero,partner) && distance(hero,partner) <= ward.radius
        && cast(2,hero)) return;
      if (partner && hero.hp > hero.maxHp * .4 && distance(hero,partner) <= rush.range + rush.radius - .5
        && nearby.some(u => distance(u,partner) < ward.radius && (u.hero || partner.hp < partner.maxHp * .8))
        && cast(1,partner)) return;
    }
    if (nearest < hero.def.ability.radius && cast(0, hero)) return;
    if (support && (foe || nearby.length > 2) && nearest < 4.8 && cast(2, hero)) return;
    if (!escape && support && foe && reach > 2 && reach <= 6 && hero.hp > hero.maxHp * .5) cast(1, foe);
  } else if (hero.key === 'scott') {
    if (nearest <= hero.def.ability.radius && cast(0, hero)) return;
    if (!escape && support && reach > 2 && reach < 7 && hero.hp > hero.maxHp * .4 && cast(1, target)) return;
    if (support && (foe || nearby.length > 2)) cast(2, target);
  } else if (hero.key === 'john') {
    if (nearest <= hero.def.ability.radius && cast(0, hero)) return;
    const wounded = allies.find(u=>u.hero && !(u.weaveT > 0) && u.hp < u.maxHp * .75 && distance(u,hero) <= 8);
    if (wounded && support && cast(1, wounded)) return;
    if (support && (foe || nearby.length > 2)) cast(2, target);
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
    if (support && foe && cast(2,foe)) return;
    // Invisible heroes cannot claim. Save stealth for a contested post
    // or an escape, so a lone guard cannot stall a clear capture.
    if (foe && (hero.hp < hero.maxHp * .45 || reach < 4)) cast(0, hero);
  } else if (hero.key === 'lina') {
    if (foe && support && (brutal ? canFinish(hero, foe) : foe.hp < 360) && cast(2,foe)) return;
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
      const weak = allies.find(u => u.hero && !(u.weaveT > 0) && u.hp < u.maxHp * .65 && distance(hero,u) < 9);
      if (weak && cast(2,weak)) return;
      if (!marked && cast(1,target)) return;
      if (!marked && hero.spells?.effects.some(e => e.kind === 'tide' && e.remaining > 0)) return;
    }
    // Preserve a pulse already in progress so Faultline can detonate
    // its mark. A switch to another target never waits for that pulse.
    if (support && hero.key === 'tynor' && !marked
        && (hero.attack?.id === target.id || hero.attackShots?.some(shot => shot.id === target.id))) return;
    if (support && hero.key === 'tynor' && (marked || nearby.length > 2) && cast(2,target)) return;
    if (support && hero.key === 'tynor' && (marked || foe) && cast(1,target)) return;
    cast(0,target);
  } else if (hero.key === 'alexander') {
    const ahead = (close.x - hero.x) * Math.sin(hero.facing) + (close.z - hero.z) * Math.cos(hero.facing);
    if (support && nearest < 5 && ahead > 1e-6 && !(hero.dodgeT > 0)
        && !unitBuffMod(hero, 'root') && cast(1,hero)) return;
    if (support && foe && reach > 5 && !hero.moving && cast(3,foe)) return;
    if (cast(0,target)) return;
    if (support && reach > 5) cast(2,hero);
  }
}
