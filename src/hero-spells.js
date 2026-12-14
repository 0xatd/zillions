import {
  areaCue, captainAttackDamage, captainAttackImpact, captainHit, healCircle, prepareCaptainSpell,
  recordGuardHit, resolveKilnHeart, slam, tickCaptainEffect, tickCaptainTraits, touchesPath,
} from './captain-spells.js';
import { slowGuard } from './conquest-control.js';
import { recoverWindstep, silkContact } from './field-mastery.js';
import { scatterShards, veteranAttack } from './veteran-spells.js';
import { emitCast, emitSpellHit, healTarget, spellSource } from './spell-events.js';
import { fieldFacing, insideSweep, strideTarget, takeStride } from './conquest-kits.js';
import { simulationCoordinate } from './simulation-coordinate.js';
import { applyUnitBuff, FIELD_TIME_EPSILON, tickCombatTimer, unitBuffMod } from './combat-buffs.js';
import { rivalCanEngage, unitSeat } from './castle-rival-combat.js';
// Deterministic multi-slot spell runtime. Pending casts are plain data and
// belong to the hero snapshot, never to renderer timers or DOM callbacks.
import {abilityValue as value, dodgeProtected, heroAbility, heroAbilityUnlocked, abilityRequiredLevel, abilityCooldown, setAbilityCooldown} from './hero-abilities.js';
import {fogVisionSources, HERO_VISION_RADIUS, visibleInFog} from './fog-of-war.js';
// Announce these fields only on activation. Later zone cues keep
// showing the field, including after a guest rebuild.
const FIELD_OPENINGS = new Set([
  'shrapnel', 'dread_well', 'compression_well', 'soulbloom', 'still_ward', 'hearthmist',
]);
const d2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
export function fractureBand(origin, target) {
  const distance = d2(origin, target);
  return distance < 16 ? 0 : distance < 49 ? 1 : 2;
}
export const SPELL_UPGRADE_KEYS = ['aura','passive1','ult','passive2'];
export function spellRank(h, slot = 0) {
  // Veterans improve Q and R together. Their W has a fixed strength and
  // the second legacy passive also improves the visible field trait.
  const veteran = h.def.legacyUpgrades;
  if (veteran && slot === 1) return 0;
  const key = veteran && slot === 0 ? 'ult' : SPELL_UPGRADE_KEYS[slot];
  let rank = Math.min(veteran ? 3 : 2, Math.max(0, h.upgrades?.[key] || 0));
  const ability = heroAbility(h.def, slot);
  while (rank > 0 && (h.level || 1) < abilityRequiredLevel(ability, rank)) rank--;
  return rank;
}
export function spellCooldownBase(h,slot=0) { return value(heroAbility(h.def,slot)?.cd,spellRank(h,slot)); }
export function spellManaCost(h, slot) {
  const ab = heroAbility(h.def, slot);
  const cost = value(ab?.mana, spellRank(h, slot));
  return ab?.threadDiscount ? Math.max(0, cost - ab.threadDiscount * (h.spells?.thread || 0)) : cost;
}
export function spellState(h) {
  return h.spells ||= {mana:h.def.mana||0,effects:[],soul:0,soulT:0,charges:{},aimT:0,aimRange:0,helixHits:0,helixCd:0,cullArmor:0};
}
export function collectEssence(game, hero, enemy) {
  const capacity = hero.def.essenceCapacity;
  if (!capacity || hero.dead || d2(hero, enemy) > 9 ** 2) return;
  const state = spellState(hero);
  if ((state.essence || 0) >= capacity) return;
  state.essence = (state.essence || 0) + 1;
  game.emit({ type: 'nightshedEssence', heroId: hero.id, x: enemy.x, z: enemy.z, count: state.essence });
}

export function isRivalSpellTarget(game, hero, target) {
  if (!game.castleRelations) return false;
  return rivalCanEngage(game, unitSeat(game, hero), hero, target);
}

export function spellOpponents(game, hero) {
  if (!game.castleRelations) return game.zombies;
  return [...game.zombies, ...game.units.filter(unit => isRivalSpellTarget(game, hero, unit))];
}

// Use the ordinary timed buff snapshot. A taunt overrides movement and
// targeting temporarily. It never rewrites the player's queued destination.
export function tauntRivals(game, caster, radius, duration, heroes = false) {
  if (!game.conquest) return;
  for (const unit of game.units) {
    if (unit.dead || dodgeProtected(unit) || (unit.hero && !heroes) || d2(caster, unit) > radius ** 2
      || !isRivalSpellTarget(game, caster, unit)) continue;
    applyUnitBuff(unit, 'taunt', caster.id, duration, { taunt: caster.id });
    if (unit.hero) unit.attack = null;
  }
}

export function tauntTarget(game, unit) {
  if (!game.conquest || !unit.spellBuffs) return null;
  const id = unitBuffMod(unit, 'taunt');
  return id ? game.heroes.find(hero => hero.id === id && !hero.dead) : null;
}

function spellVision(game, hero) {
  if (!game.castleRelations) return fogVisionSources(game);
  const allied = unit => game.alliedUnits(hero, unit);
  return fogVisionSources({ units: game.units.filter(allied), buildings: game.buildings.filter(allied) });
}

// A ground order contains only a fixed point. Do not search for an
// actor near that point or depend on the camera following the caster.
export function visibleCastPoint(game, hero, point) {
  return d2(hero,point) < HERO_VISION_RADIUS ** 2
    || visibleInFog(spellVision(game,hero),point.x,point.z);
}

// Commands and pursuit use the issuing side's sight, never the viewer of
// this particular client. Most checks are inside the hero's own vision.
export function combatTarget(game, actor, id) {
  if (!actor || !Number.isSafeInteger(id)) return null;
  let target = game.zombies.find(z => z.id === id);
  if (!target && game.castleRelations) {
    target = game.units.find(u => u.id === id);
    if (!target || !isRivalSpellTarget(game, actor, target)) return null;
  }
  if (!target || target.dead || target.hp <= 0) return null;
  if (!game.castleRelations || (actor.hero && !actor.dead && d2(actor, target) < HERO_VISION_RADIUS ** 2)) return target;
  return visibleInFog(spellVision(game, actor), target.x, target.z) ? target : null;
}

export function applyRivalSpellControl(unit, caster, stun, slow, field = false) {
  if (stun) {
    const remaining = field && unit.spellBuffs?.['rival_stun:' + caster.id]?.t;
    applyUnitBuff(unit, 'rival_stun', caster.id, Math.max(stun, remaining || 0), { stun: 1 });
  }
  if (slow) {
    // Different strengths expire independently within the same slow group.
    const source = field ? caster.id + ':' + slow : caster.id;
    applyUnitBuff(unit, 'rival_slow', source, .6, { speed: slow - 1 });
  }
}

function validRelayGround(g, h, x, z, localRange = Infinity) {
  if (!g._safeTile(x, z)) return false;
  const allied = actor => !g.alliedUnits || g.alliedUnits(h, actor);
  const point = { x, z };
  if (d2(h, point) > localRange ** 2 + .01) {
    const base = g.buildings.some(building => building.alive && allied(building)
      && (building.kind === 'hq' || building.kind === 'outpost')
      && d2(point, { x: building.cx, z: building.cz }) <= 8 ** 2);
    const post = g.conquest?.sites.some(site => site.owner === g.castleRelations.sides[unitSeat(g, h)]
      && d2(point, site) <= site.radius ** 2);
    if (!base && !post) return false;
  }
  const sight = fogVisionSources({
    units: g.units.filter(allied),
    buildings: g.buildings.filter(allied),
  });
  return visibleInFog(sight, x, z);
}

export function spellTarget(g,h,ab,input={}) {
  if ((ab.spell === 'stride' || ab.spell === 'redeploy') && unitBuffMod(h, 'root')) return null;
  if (ab.spell === 'stride') return strideTarget(g, h, ab, input);
  if(ab.target==='self')return {x:h.x,z:h.z};
  const range=ab.range||12;
  if(ab.target==='enemy') {
    const id=input.id??h.focusId??h.target?.id;
    const enemy=spellOpponents(g,h).find(z=>z.id===id&&!z.dead&&z.hp>0);
    const vision=spellVision(g,h);
    return enemy&&d2(h,enemy)<=range**2&&vision.some(v=>d2(v,enemy)<v.radius**2)?enemy:null;
  }
  const x=input.x??h.x+Math.sin(h.facing)*range;
  const z=input.z??h.z+Math.cos(h.facing)*range;
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<0||z<0||x>=g.map.size||z>=g.map.size)return null;
  // Waving beyond the circle selects a direction. The HUD, keyboard,
  // touch and the command receiver must agree on the reachable endpoint.
  if (ab.spell === 'fan' || (g.conquest && ab.spell === 'wave')) {
    const dx = x - h.x, dz = z - h.z;
    const distance = Math.sqrt(dx * dx + dz * dz);
    if (distance < .001) return null;
    if (distance > range) {
      return {
        x: simulationCoordinate(h.x + dx * (range / distance)),
        z: simulationCoordinate(h.z + dz * (range / distance)),
      };
    }
  }
  if(!ab.friendlyRelay && d2(h,{x,z})>range**2+.01)return null;
  if (ab.requiresFooting && (!Number.isFinite(input.x) || !Number.isFinite(input.z) || !validRelayGround(g, h, x, z, ab.friendlyRelay ? range : Infinity))) return null;
  return {x,z};
}
function hit(g,h,e,z,impacts) {
  if(z.dead||z.hp<=0)return;
  if (impacts && z.hero) {
    impacts.push({ caster: h, effect: e, target: z });
    return;
  }
  const rival = isRivalSpellTarget(g, h, z);
  if (g.conquest && rival && dodgeProtected(z)) {
    if (e.damage > 0 && !['zone','ward','curse'].includes(e.kind)) {
      g.emit({ type:'evade', dodgeId:z.id, x:z.x, z:z.z });
    }
    return;
  }
  // Keep randomness in actual impact order, after any simultaneous healing.
  // Evading one damage tick cannot dispel an existing field or curse.
  const ongoing = e.kind === 'zone' || e.kind === 'ward' || e.kind === 'curse';
  const evadeChecked = g.conquest && rival && !ongoing && e.damage > 0;
  if (evadeChecked && g._passiveEvade(z)) return;
  if (e.kind === 'tide') earnTideMark(g, h, e, z);
  if (h.def.trait) {
    e = captainHit(g, h, e, z);
    if (e.root) {
      e.hit.push(z.id);
      if (rival) applyUnitBuff(z, 'thorn_root', h.id, e.root, { root: 1 });
    }
  }
  if (rival) applyRivalSpellControl(z, h, e.stun, e.slow, g.conquest);
  else {
    if(e.stun)z.stunT=Math.max(z.stunT||0,e.stun);
    if (g.conquest && e.slow) slowGuard(z, e.slow);
    else if(e.slow){z.slowT=Math.max(z.slowT||0,.6);z.slowMul=Math.min(z.slowMul??1,e.slow);}
  }
  if (!e.damage) return;
  const fractures = h.spells?.fractures;
  const fractured = e.fractureBonus && (fractures?.[z.id] || 0) > g.time;
  const band = h.spells?.fractureBands?.[z.id];
  let crossedBand = false;
  if (fractured && !h.def.venom && band != null) {
    // Old waves resolve against the impact point. New field waves use
    // what the player could see when they committed to that direction.
    const castBand = e.castBands ? e.castBands[z.id] : fractureBand({ x:e.sx, z:e.sz }, z);
    crossedBand = castBand != null && castBand !== band;
  }
  if (fractured) {
    delete fractures[z.id];
    if (h.spells.fractureBands) delete h.spells.fractureBands[z.id];
    g.emit({ type: 'fractureburst', fromId: h.id, targetId: z.id, x: z.x, z: z.z, crossedBand, venom: !!h.def.venom });
  }
  const damage = e.damage + (fractured ? e.fractureBonus : 0) + (crossedBand ? e.crossBandBonus || 0 : 0);
  const before = z.hp;
  if (rival) g._damageUnit(z, damage, null, h, { spell: true, pure: !!e.pure, evadeChecked });
  else g.damageZombie(z, damage, h.x, h.z, e.types || null, null, !!e.pure, h);
  if (g.conquest && z.hp < before) {
    if (e.key === 'assassinate') recoverWindstep(g,h,e,z);
    if (e.key === 'silk_stream') silkContact(g,h,e,'wound');
  }
  const crit = !!crossedBand || !!e.crit || !!(fractured && h.def.venom);
  const resetStep = e.key === 'dusk_fall' && z.dead;
  const resetCull = e.kind === 'cull' && z.id === e.targetId && z.dead && (z.boss || (g.conquest && z.hero));
  emitSpellHit(g, h, e, z, before, crit, resetStep || resetCull);
  if (resetStep) setAbilityCooldown(h, 0, 0);
  if (resetCull) {
    setAbilityCooldown(h, e.slot, 0);
    const s = spellState(h);
    s.cullArmor = (s.cullArmor || 0) + .015;
  }
  if (h.def.fierySoul) {
    const state = spellState(h), stacks = state.soul;
    state.soul = Math.min(7, stacks + 1);
    state.soulT = 16;
    if (g.conquest && state.soul > stacks) {
      g.emit({ type:'soul', ...spellSource(h,heroAbility(h.def,3),3), x:h.x, z:h.z, soul:state.soul });
    }
  }
}
export function castSpell(g,h,slot,input={}) {
  const ab=heroAbility(h.def,slot);
  if(!ab?.spell||!heroAbilityUnlocked(h,slot)||h.dead||abilityCooldown(h,slot)>0)return false;
  if (g.conquest && ab.channel && (h.mx || h.mz || h.dodgeT > 0)) return false;
  const s=spellState(h),rank=spellRank(h,slot),mana=spellManaCost(h,slot);
  if(s.mana<mana)return false;
  let charge=null;
  if(ab.charges){
    s.charges ||= {};charge=s.charges[slot] ||= {count:ab.charges,t:0};
    if(charge.count<=0)return false;
  }
  const target=spellTarget(g,h,ab,input);
  if(!target)return false;
  const daily = g.mode === 'daily';
  // Preserve validated ground coordinates supplied by a command. Other
  // effects can take their target from a moving unit or the hero itself.
  const exactTarget = daily || ab.requiresFooting
    || (ab.target === 'point' && Number.isFinite(input.x) && Number.isFinite(input.z));
  const effect={kind:ab.spell,slot,
    x:simulationCoordinate(target.x,exactTarget),z:simulationCoordinate(target.z,exactTarget),
    sx:simulationCoordinate(h.x,daily),sz:simulationCoordinate(h.z,daily),
    targetId:ab.target==='enemy'?target.id:null,delay:ab.delay||0,channel:!!ab.channel,
    damage:value(ab.damage,rank),stun:value(ab.stun,rank),radius:ab.radius||0,
    slow:ab.slow||0,heal:value(ab.heal,rank),types:ab.types||null,pure:!!ab.pure,
    t:ab.duration||0,hit:[],kills:target.killCount||0,key:ab.key,color:ab.color||0};
  if (ab.count) effect.count = value(ab.count, rank);
  if (ab.spell === 'reinforce') effect.t += value(h.def.reliefExtension, spellRank(h, 3));
  if (ab.fractureBonus) {
    effect.fractureBonus = value(ab.fractureBonus, rank);
    effect.crossBandBonus = value(ab.crossBandBonus, rank);
    if (g.conquest && effect.crossBandBonus) {
      // A pulse in flight can still mark before the wave arrives. Save
      // only a visible target's distance band, never its coordinates.
      const ids = new Set(Object.keys(s.fractures || {}).map(Number));
      for (const shot of h.attackShots || []) if (shot.fractureBand != null) ids.add(shot.id);
      effect.castBands = {};
      for (const id of ids) {
        const visible = combatTarget(g, h, id);
        if (visible) effect.castBands[id] = fractureBand(h, visible);
      }
    }
  }
  if (ab.friendlyRelay) effect.relayRange = ab.range;
  if(ab.projectileSpeed) {
    const dx = effect.x - effect.sx, dz = effect.z - effect.sz;
    effect.delay += Math.sqrt(dx * dx + dz * dz) / ab.projectileSpeed;
  }
  if (ab.spell === 'taunt') {
    effect.targets = g.zombies.filter(z => !z.dead && d2(h, z) <= ab.radius ** 2).map(z => z.id);
    tauntRivals(g, h, ab.radius, ab.duration, true);
  }
  if (ab.spell === 'tide') {
    const dx = effect.x - effect.sx, dz = effect.z - effect.sz;
    const length = Math.sqrt(dx * dx + dz * dz);
    Object.assign(effect, {
      endX: effect.x, endZ: effect.z, x: effect.sx, z: effect.sz,
      dx: dx / (length || 1), dz: dz / (length || 1), remaining: length, speed: ab.speed, earned: 0,
    });
  }
  if(ab.spell==='wave' || ab.spell==='fan') {
    const dx = effect.x - effect.sx, dz = effect.z - effect.sz;
    const distance = daily ? Math.hypot(dx, dz) : Math.sqrt(dx * dx + dz * dz);
    if(distance<.001)return false;
    effect.dx=dx/distance;effect.dz=dz/distance;
    if (ab.spell === 'wave') {
      effect.x=effect.sx;effect.z=effect.sz;effect.speed=ab.speed;
      effect.remaining = ab.landAtAim ? Math.min(ab.range, distance) : ab.range;
    }
  }
  if (h.def.trait) prepareCaptainSpell(g, h, ab, effect, rank, spellRank(h, 3));
  if ((ab.essenceDamage || ab.essenceHeal) && s.essence > 0) {
    const spent = Math.min(s.essence, 3);
    s.essence -= spent;
    if (ab.essenceDamage) effect.damage += spent * ab.essenceDamage;
    if (ab.essenceHeal) effect.heal += spent * ab.essenceHeal;
    effect.essenceSpent = spent;
  }
  if ((ab.channel && g.conquest) || (ab.key === 'assassinate' && (h.orderKind === 'move' || h.orderKind === 'attack'))) {
    h.orderX = h.orderZ = h.orderId = h.orderKind = h.raidSeat = h.raidSite = h.focusId = null;
    h.moving = false;
  }
  s.mana-=mana;
  if(charge){charge.count--;if(!charge.t)charge.t=ab.recharge;}
  if(ab.spell==='taunt'){h.fortifyT=ab.duration;h.fortifyArmor=ab.armor;h.fortifyThorns=0;for(const z of g.zombies)if(effect.targets.includes(z.id)){z.targetU=h;z.retarget=.3;z.state=2;z.windup=null;}}
  if(ab.spell==='buff'){
    const mods=Object.fromEntries(Object.entries(ab.mods).map(([key,v])=>[key,value(v,rank)]));
    for(const ally of g.units)if((!g.alliedUnits||g.alliedUnits(h,ally))&&!ally.dead&&(ab.selfOnly?ally.id===h.id:d2(h,ally)<=ab.radius**2))applyUnitBuff(ally,ab.key,h.id,ab.duration,mods);
  }
  if (ab.spell === 'aim') {
    s.aimT = ab.duration;
    s.aimRange = value(ab.rangeBonus, rank);
    s.aimRate = value(ab.attackSpeed, rank);
  }
  setAbilityCooldown(h,slot,value(ab.cd,rank)*Math.max(.15,1-h.mods.cdr));
  if (ab.spell === 'stride') {
    // Crossing the field interrupts a channel even when the player lands
    // stationary. Released basic projectiles remain on their original clock.
    s.effects = s.effects.filter(e => !e.channel);
    const landing = takeStride(g, h, ab, effect);
    if (landing) s.effects.push(landing);
  } else if (g.conquest && ab.spell === 'curse' && dodgeProtected(target)) {
    g.emit({ type:'evade', x:target.x, z:target.z });
  } else if (ab.spell !== 'aim' && ab.spell !== 'buff') s.effects.push(effect);
  if ((ab.key === 'phase_brake' || ab.key === 'compression_well') && !h.def.venom) {
    g.emit({ type: 'fractureset', x: target.x, z: target.z, radius: ab.radius, duration: ab.delay, color: ab.color });
  }
  emitCast(g, h, ab, slot, target, effect);
  return true;
}
function markFracture(g, h, target, origin) {
  const state = spellState(h), fractures = state.fractures ||= {};
  const isNew = (fractures[target.id] || 0) <= g.time;
  if (isNew && !h.def.venom) (state.fractureBands ||= {})[target.id] = origin.band ?? fractureBand(origin, target);
  fractures[target.id] = g.time + value(h.def.fractureDuration, spellRank(h, 3));
  if (isNew) g.emit({ type: 'fracturemark', fromId: h.id, targetId: target.id, x: target.x, z: target.z,
    venom: !!h.def.venom });
}

function earnTideMark(g, h, e, target) {
  markFracture(g, h, target, e);
  if (h.dead || e.earned >= 3 || (h.spells.essence || 0) >= h.def.essenceCapacity) return;
  e.earned++;
  h.spells.essence = (h.spells.essence || 0) + 1;
  g.emit({ type: 'nightshedEssence', ...spellSource(h, e), x: target.x, z: target.z, count: h.spells.essence });
}

function slowTarget(g, h, target, slow) {
  if (isRivalSpellTarget(g, h, target)) applyRivalSpellControl(target, h, 0, slow, g.conquest);
  else if (g.conquest) slowGuard(target, slow);
  else {
    target.slowMul = Math.min(target.slowT > 0 ? target.slowMul : 1, slow);
    target.slowT = Math.max(target.slowT || 0, .6);
  }
}

// The leading pool moves at a fixed speed and stays at the chosen point.
// Contact renews the slow, but each enemy can only donate essence, take
// damage and receive a mark once per pool.
function updateCoilTide(g, h, e, dt, opponents, impacts) {
  const x = e.x, z = e.z;
  const travel = Math.min(e.remaining, e.speed * dt);
  e.remaining -= travel;
  e.x = e.remaining > 0 ? e.x + travel * e.dx : e.endX;
  e.z = e.remaining > 0 ? e.z + travel * e.dz : e.endZ;
  if (!e.remaining) e.t -= Math.max(0, dt - travel / e.speed);
  for (const target of opponents) {
    if (target.dead || target.hp <= 0 || dodgeProtected(target)
        || !touchesPath(target, x, z, e.dx, e.dz, travel, e.radius)) continue;
    if (e.hit.includes(target.id)) {
      slowTarget(g, h, target, e.slow);
      continue;
    }
    e.hit.push(target.id);
    hit(g, h, e, target, impacts);
  }
  g.emit({ type:'brewzone', ...spellSource(h, e), x:e.x, z:e.z, r:e.radius, color:e.color });
  return e.t > 1e-8;
}

function healNearby(game, hero, effect, amount) {
  const recipients = game.conquest ? [] : null;
  for (const ally of game.units) {
    if (ally.dead || ally.hp <= 0 || d2(effect, ally) > effect.radius ** 2
        || (game.alliedUnits && !game.alliedUnits(hero, ally))) continue;
    healTarget(game, hero, ally, amount, recipients);
  }
  return recipients;
}

// Resolve the tick's existing effects against all captains before applying
// their hits. A simultaneous stun cannot cancel an already due channel,
// and a kill earned this tick cannot erase an incoming curse tick. Healing
// lands before this volley. Ground units keep their normal hit timing.
export function updateConquestSpells(g, dt) {
  const impacts = [];
  for (const hero of g.heroes) updateSpells(g, hero, dt, impacts);
  for (const { caster, effect, target } of impacts) hit(g, caster, effect, target);
}

export function updateSpells(g,h,dt,impacts=null) {
  if(!h.def.mana&&!h.spells&&!h.def.trait)return;
  const s=spellState(h);
  if(!h.dead)s.mana=Math.min(h.def.mana||0,s.mana+(h.def.manaRegen||0)*dt);
  if (h.def.trait) tickCaptainTraits(g, h, dt, h.key === 'turtle' ? spellRank(h, 3) : 0);
  const epsilon = g.conquest ? FIELD_TIME_EPSILON : 0;
  s.helixCd = tickCombatTimer(s.helixCd || 0, dt, g.conquest);
  s.aimT = tickCombatTimer(s.aimT || 0, dt, g.conquest);
  for(const [slot,charge] of Object.entries(s.charges||{})){
    const ab=heroAbility(h.def,Number(slot));if(!ab?.charges||charge.count>=ab.charges)continue;
    charge.t-=dt;
    while(charge.t<=epsilon&&charge.count<ab.charges){charge.count++;charge.t+=ab.recharge;}
    if(charge.count===ab.charges)charge.t=0;
  }
  s.soulT = tickCombatTimer(s.soulT, dt, g.conquest);
  if (!s.soulT) s.soul = 0;
  if (s.fractures) {
    for (const id of Object.keys(s.fractures)) if (s.fractures[id] <= g.time + epsilon) {
      delete s.fractures[id];
      if (s.fractureBands) delete s.fractureBands[id];
    }
  }
  const keep=[],zoneHits=new Map();
  const opponents = s.effects.length ? spellOpponents(g, h) : [];
  for(const e of s.effects) {
    if (e.kind === 'redeploy' && (h.stunT > 0 || unitBuffMod(h, 'root'))) continue;
    if (e.channel && (h.dead || h.mx || h.mz || h.moving || h.orderKind === 'move' || h.dodgeT > 0 || (g.castleRelations && unitBuffMod(h, 'stun')) || tauntTarget(g, h))) continue;
    // An instant strike can land exactly on the boundary. A lingering
    // field opens there too, but its first damage accrues on the next step.
    let activeDt = dt;
    if (e.delay > 0) {
      const delay = e.delay;
      e.delay = tickCombatTimer(delay, dt, g.conquest);
      activeDt = tickCombatTimer(dt, delay, g.conquest);
      if (g.conquest ? e.delay > 0 : !activeDt) {
        keep.push(e);
        continue;
      }
    }
    if (g.conquest && !e.opened && FIELD_OPENINGS.has(e.key)) {
      // At 30 Hz, the first active slice can be too small to change the remaining duration.
      e.opened = true;
      g.emit({ type:'groundstrike', ...spellSource(h, e), x:e.x, z:e.z, radius:e.radius, color:e.color,
        ...(e.key === 'soulbloom' ? { essenceSpent:e.essenceSpent || 0 } : {}) });
    }
    if(e.kind==='taunt') {
      if(h.dead)continue;
      e.t-=activeDt;
      if(e.t>epsilon){for(const z of g.zombies)if(!z.dead&&e.targets.includes(z.id)){z.targetU=h;z.retarget=Math.max(z.retarget||0,.3);z.state=2;}keep.push(e);}
      else if (e.damage) slam(g, h, e, opponents, (target, strike) => hit(g, h, strike, target, impacts));
    } else if(e.kind==='curse') {
      const z=opponents.find(z=>z.id===e.targetId&&!z.dead);
      if(!z||(z.killCount||0)!==e.kills)continue;
      const duration=Math.min(activeDt,e.t);e.t-=duration;hit(g,h,{...e,damage:e.damage*duration},z,impacts);
      if(e.t>epsilon&&!z.dead)keep.push(e);
    } else if (e.kind === 'tide') {
      if (updateCoilTide(g, h, e, activeDt, opponents, impacts)) keep.push(e);
    } else if(e.kind==='wave') {
      const travel=Math.min(e.remaining,e.speed*activeDt),ax=e.x,az=e.z;
      e.x+=e.dx*travel;e.z+=e.dz*travel;e.remaining-=travel;
      for(const z of opponents) {
        if(z.dead||e.hit.includes(z.id))continue;
        if (touchesPath(z, ax, az, e.dx, e.dz, travel, e.radius)) {
          e.hit.push(z.id);
          hit(g,h,e,z,impacts);
        }
      }
      const recipients = g.conquest && e.heal ? [] : null;
      if (e.heal) for (const ally of g.units) {
        if (ally.dead || ally.hp <= 0 || e.hit.includes(ally.id) || !g.alliedUnits(h, ally)) continue;
        if (!touchesPath(ally, ax, az, e.dx, e.dz, travel, e.radius)) continue;
        e.hit.push(ally.id);
        const before = ally.hp;
        healTarget(g, h, ally, e.heal, recipients);
        if (g.conquest && e.key === 'silk_stream' && ally !== h && ally.hp > before) {
          silkContact(g,h,e,'mend');
        }
      }
      if (e.key !== 'faultline') g.emit({ type:'brewzone', ...spellSource(h,e), x:e.x, z:e.z, r:e.radius,
        color:e.color||0xffb347, ...(recipients?.length ? { recipients } : {}) });
      if(e.remaining>epsilon)keep.push(e);
      else if (e.endHeal) healCircle(g, h, { ...e, heal: e.endHeal, radius: e.endRadius });
    } else if(e.kind==='mend') {
      const recipients = healNearby(g, h, e, e.heal);
      g.emit({ type:'mend', ...spellSource(h,e), x:e.x, z:e.z, radius:e.radius, color:e.color||0xb7f0c8,
        ...(recipients?.length ? { recipients } : {}) });
    } else if (e.kind === 'reinforce' || e.kind === 'redeploy') {
      if (h.dead || !validRelayGround(g, h, e.x, e.z, e.relayRange)) continue;
      if (e.kind === 'reinforce') {
        g._deployRelaySquad(h, e);
        g.emit({ type: 'summon', ...spellSource(h, e), x: e.x, z: e.z, count: e.count });
      } else {
        g.emit({ type: 'mend', ...spellSource(h, e), arrival: false, x: h.x, z: h.z, radius: e.radius, color: e.color });
        h.x = e.x;
        h.z = e.z;
        h.raidSeat = null;
        h.orderX = h.orderZ = h.orderId = h.orderKind = null;
        h.focusId = null;
        h.target = h.targetNest = null;
        h.moving = false;
        g.emit({ type: 'mend', ...spellSource(h, e), arrival: true, x: h.x, z: h.z, radius: e.radius, color: e.color });
      }
    } else if(e.kind==='ward') {
      const duration=Math.min(activeDt,e.t);e.t-=duration;
      for(const z of opponents)if(!z.dead&&d2(e,z)<=e.radius**2){
        if (g.conquest && dodgeProtected(z)) continue;
        if (e.slow && isRivalSpellTarget(g, h, z)) applyRivalSpellControl(z, h, 0, e.slow, g.conquest);
        else if (g.conquest && e.slow) slowGuard(z, e.slow);
        else if(e.slow){z.slowT=Math.max(z.slowT||0,.6);z.slowMul=Math.min(z.slowMul??1,e.slow);}
        if(e.damage)hit(g,h,{...e,damage:e.damage*duration,stun:0},z,impacts);
      }
      const recipients = e.heal && healNearby(g, h, e, e.heal * duration);
      if(e.t>epsilon)keep.push(e);
      g.emit({ type:'brewzone', ...spellSource(h,e), x:e.x, z:e.z, r:e.radius, color:e.color||0x8fd6ff,
        ...(recipients?.length ? { recipients } : {}) });
    } else if(e.kind==='zone') {
      const duration=Math.min(activeDt,e.t);e.t-=duration;
      for(const z of opponents)if(!z.dead&&d2(e,z)<=e.radius**2){
        const damage=e.damage*duration,prior=zoneHits.get(z.id);
        if(!prior||prior.effect.damage<damage)zoneHits.set(z.id,{target:z,effect:{...e,damage}});
      }
      if(e.t>epsilon)keep.push(e);
      g.emit({type:'brewzone',...spellSource(h,e),x:e.x,z:e.z,r:e.radius,color:e.color||0xffb347});
    } else if(e.kind==='blast') {
      if (e.key === 'kiln_heart') resolveKilnHeart(h, e);
      if (e.heal) healCircle(g, h, e);
      for(const z of opponents)if(d2(e,z)<=e.radius**2)hit(g,h,e,z,impacts);
      areaCue(g, h, e);
    } else if(e.kind==='bolt'||e.kind==='cull') {
      const z=opponents.find(z=>z.id===e.targetId&&!z.dead);
      if(z){
        if(e.radius){for(const other of opponents)if(d2(z,other)<=e.radius**2)hit(g,h,e,other,impacts);}else hit(g,h,e,z,impacts);
        g.emit({ type:'shot', ...spellSource(h,e), kind:'hero', fromId:h.id, fx:h.x, fz:h.z,
          tx:z.x, tz:z.z, fy:1, targetAirHeight:z.def?.airHeight, ...(g.conquest ? { targetId:z.id } : {}) });
      }
    } else if (tickCaptainEffect(g, h, e, activeDt, opponents,
      (target, strike) => hit(g, h, strike, target, impacts))) {
      keep.push(e);
    }
  }
  for(const {effect,target} of zoneHits.values())hit(g,h,effect,target,impacts);
  s.effects=keep;
}
export function spellRangeBonus(h) {
  return (h.def.abilities || []).reduce((bonus, ability, slot) =>
    bonus + (ability?.attackRangeBonus && heroAbilityUnlocked(h, slot) ? value(ability.attackRangeBonus, spellRank(h, slot)) : 0), activeAim(h) ? h.spells.aimRange || 0 : 0);
}

function activeAim(h) {
  return h.spells?.aimT > 0 && h.def.abilities?.some(ability => ability.spell === 'aim');
}

export function spellAttackSpeed(h) {
  const soul=h.def.fierySoul?1+(h.spells?.soul||0)*value(h.def.fierySoul.attackSpeed,spellRank(h,3)):1;
  return soul * (activeAim(h) ? 1 + (h.spells.aimRate || 0) : 1);
}
export function spellMoveSpeed(h) {
  const soul = h.def.fierySoul ? 1 + (h.spells?.soul || 0) * value(h.def.fierySoul.moveSpeed, spellRank(h, 3)) : 1;
  return soul * (activeAim(h) ? .35 : 1);
}

// Resolve randomness and damage at release, but never mutate the target here.
export function rollSpellAttack(g,h,target,damage) {
  if (h.def.distanceDamage) {
    // The projectile stores damage until impact. Give its range bonus
    // the same precision as its origin, even for a moving defender.
    const distance = Math.sqrt(d2(h,target));
    damage *= 1 + (g.conquest ? simulationCoordinate(distance) : distance) * h.def.distanceDamage;
  }
  let onHit=null;
  if (h.def.trait) {
    spellState(h);
    const rank = spellRank(h, 3);
    damage += captainAttackDamage(h, rank);
    if (h.def.legacyUpgrades) {
      onHit = veteranAttack(h, rank);
      damage += onHit?.bonus || 0;
    }
    if (h.key === 'iska') onHit = { slow: value(h.def.trait.slow, rank) };
  }
  if(h.def.headshot&&heroAbilityUnlocked(h,3)&&g.rng()<h.def.headshot.chance) {
    damage+=value(h.def.headshot.damage,spellRank(h,3));
    onHit={stun:value(h.def.headshot.stun,spellRank(h,3))};
  }
  return {damage,onHit};
}

export function applySpellAttackImpact(g,target,onHit,fx,fz,caster = null) {
  if(!onHit || target.dead || target.hp<=0)return;
  if (caster && isRivalSpellTarget(g, caster, target)) applyRivalSpellControl(target, caster, onHit.stun, onHit.slow, g.conquest);
  else {
    target.stunT=Math.max(target.stunT||0,onHit.stun||0);
    if (g.conquest && onHit.slow) slowGuard(target, onHit.slow);
    else if (onHit.slow) {
      target.slowMul = Math.min(target.slowT > 0 ? target.slowMul : 1, onHit.slow);
      target.slowT = Math.max(target.slowT || 0, .6);
    }
  }
  if(!target.boss&&onHit.knockback){
    const d=Math.hypot(target.x-fx,target.z-fz)||1;
    const x=target.x+(target.x-fx)/d*onHit.knockback,z=target.z+(target.z-fz)/d*onHit.knockback;
    if(g.map.isWalkable(x|0,z|0)&&g.occ[(z|0)*g.map.size+(x|0)]===0){target.x=x;target.z=z;}
  }
}

// Instant-hit callers retain the same contract; projectiles use the two phases.
export function spellAttack(g,h,target,damage) {
  const result=rollSpellAttack(g,h,target,damage);
  applySpellAttackImpact(g,target,result.onHit,h.x,h.z);
  return result.damage;
}

export function spellOnAttackTaken(g,h,attacker) {
  if(!h.hero||!attacker||h.dead)return;
  if (h.key === 'torren') recordGuardHit(g, h);
  if (!h.def.counterHelix) return;
  const s=spellState(h),ab=h.def.counterHelix,rank=spellRank(h,3);
  s.helixHits=(s.helixHits||0)+1;
  if(s.helixHits<value(ab.attacks,rank)||s.helixCd>0)return;
  s.helixHits=0;s.helixCd=ab.cd;
  const damage = value(ab.damage, rank);
  // Only the first confirmed hit shows the spin. Captain damage can be
  // deferred until the end of this volley, so share one cue across it.
  const cue = g.conquest ? { type:'groundstrike', ...spellSource(h, heroAbility(h.def, 3), 3),
    x:h.x, z:h.z, radius:ab.radius, color:0xecae61 } : null;
  const options = { spell:true, pure:true, cue };
  for (const z of g.conquest ? spellOpponents(g, h) : g.zombies) {
    if (z.dead || d2(h, z) > ab.radius ** 2) continue;
    if (g.conquest && isRivalSpellTarget(g, h, z)) g._counterHit(z, damage, h, options);
    else {
      const before = z.hp;
      g.damageZombie(z, damage, h.x, h.z, null, null, true, h);
      if (options.cue && z.hp < before) {
        g.emit(options.cue);
        options.cue = null;
      }
    }
  }
  emitCast(g, h, { ...heroAbility(h.def, 3), radius: ab.radius }, 3);
}

export function spellAfterAttack(g,h,target,damage, origin = h, onHit = null) {
  if (onHit?.shards) {
    scatterShards(g, h, target, origin, onHit, spellOpponents(g, h),
      (unit, effect) => hit(g, h, effect, unit));
  }
  if (h.def.trait) {
    spellState(h);
    captainAttackImpact(g, h, target, spellRank(h, 3));
  }
  if (h.def.fractureDuration && !target.dead && target.hp > 0) markFracture(g, h, target, origin);
  const cleave=h.def.cleave;if(!cleave)return;
  const distance = Math.sqrt(d2(h, target));
  if (distance < .001 && !g.conquest) return;
  const { dx, dz } = distance < .001 ? fieldFacing(h)
    : { dx:(target.x - h.x) / distance, dz:(target.z - h.z) / distance };
  const splash = damage * value(cleave.share, spellRank(h, 3));
  let struck = false;
  for (const z of g.conquest ? spellOpponents(g, h) : g.zombies) {
    if(z.dead||z.id===target.id)continue;
    if (g.conquest) {
      const widening = cleave.width / (distance + cleave.distance);
      if (!insideSweep(z, target, dx, dz, cleave.distance, distance * widening, widening)) continue;
    } else {
      const along=(z.x-h.x)*dx+(z.z-h.z)*dz,across=Math.abs((z.x-h.x)*dz-(z.z-h.z)*dx);
      if (along < distance || along > distance + cleave.distance || across > cleave.width * along / (distance + cleave.distance)) continue;
    }
    const before = z.hp;
    if (g.conquest && isRivalSpellTarget(g, h, z)) g._damageUnit(z, splash, null, h, { spell: true });
    else g.damageZombie(z, splash, h.x, h.z, { kinetic: 1 }, null, false, h);
    if (!struck && g.conquest && z.hp < before) {
      struck = true;
      g.emit({ type:'groundstrike', ...spellSource(h, heroAbility(h.def, 3), 3),
        x:target.x, z:target.z, fx:origin.x, fz:origin.z, dx, dz, radius:cleave.width, color:0xa1ddff });
    }
  }
}
