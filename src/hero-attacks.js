import { simulationCoordinate } from './simulation-coordinate.js';
import { canShootEnemy } from './combined-arms.js';
import { castleCanAttackSeat } from './castle-relations.js';
// Hero-only attack clock. Squads retain their autonomous combat behavior.
import { fractureBand, isRivalSpellTarget, rollSpellAttack, applySpellAttackImpact, spellAfterAttack } from './hero-spells.js';

const RYKUS_MUZZLE_ALERT_RADIUS = 8;
const RYKUS_IMPACT_ALERT_RADIUS = 4;
const isRykusRifle = (h, kind) => h.key === 'sniper' && kind === 'hero';
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function targetOf(g, h, attack) {
  if (attack.nest) return g.nests.find(n => n.id === attack.id && n.alive);
  // Keep the exact structure a shot left for, independent of later orders.
  // Both Keeps can fall on the same tick, so do not require the shooter's
  // Keep to still exist when a released projectile arrives.
  if (attack.building) return g.conquest && g.buildings.find(b =>
    b.id === attack.id && b.alive && b.hp > 0
    && castleCanAttackSeat(g.castleRelations, g.heroes.indexOf(h), b.ownerSeat));
  if (attack.rival) {
    return g.units.find(unit => unit.id === attack.id && !unit.dead && unit.hp > 0
      && isRivalSpellTarget(g, h, unit));
  }
  return g.zombies.find(z => z.id === attack.id && !z.dead && z.hp > 0);
}
export function cancelHeroAttack(h) { h.attack = null; h.attackRecovery = 0; }

function impact(g, h, shot, target, meleeBonus = null) {
  if (!target) return;
  const before = target.hp;
  const origin = { x:shot.fx, z:shot.fz, band:shot.fractureBand };
  let landed = true;
  if (shot.nest) g._damageNest(target, shot.damage);
  else if (shot.building) g._damageBuilding(target, shot.damage, h);
  else if (shot.rival) {
    // Historical castle attacks apply control before damage. On this field
    // a dodge or evade must also avoid marks, cleave and resource gain.
    if (!g.conquest) applySpellAttackImpact(g, target, shot.onHit, shot.fx, shot.fz, h);
    const contact = g._damageUnit(target, shot.damage, null, h);
    landed = !g.conquest || contact;
    if (landed) {
      if (g.conquest) applySpellAttackImpact(g, target, shot.onHit, shot.fx, shot.fz, h);
      spellAfterAttack(g, h, target, shot.damage, origin, shot.onHit);
    }
  } else {
    applySpellAttackImpact(g, target, shot.onHit, shot.fx, shot.fz);
    g.damageZombie(target, shot.damage, shot.fx, shot.fz, shot.types, shot.mods, false, h);
    spellAfterAttack(g, h, target, shot.damage, origin, shot.onHit);
    if (isRykusRifle(h, shot.kind) && target.hp < before) g.wakeZombies(target.x, target.z, RYKUS_IMPACT_ALERT_RADIUS);
    if (shot.splash) for (const z of g.zombies) {
      if (z !== target && !z.dead && !!z.def.air === !!target.def.air && distance(z, target) <= shot.splash)
        g.damageZombie(z, shot.damage * .55, shot.fx, shot.fz, shot.types, shot.mods, false, h);
    }
  }
  // A ranged bonus was already saved on the shot. A melee charge only
  // needs to survive the current simultaneous volley.
  const empowered = meleeBonus || (g.conquest && shot.onHit?.bonus && h.def.trait?.key);
  const boosted = empowered && landed && target.hp < before;
  // Overlapping shard targets need the firing direction from release.
  // The shooter might have turned by now, even after a saved flight.
  const shards = boosted && empowered === 'fault_charge' && shot.onHit?.dx != null;
  g.emit({ type: 'heroimpact', kind: shot.kind, fromId: h.id, heroKey: h.key, serial: shot.serial, targetId: shot.id,
    fx: shot.fx, fz: shot.fz, ...aimPoint(shot, target),
    damage: Math.max(0, before - (shot.building ? Math.max(0, target.hp) : target.hp)),
    ...(landed ? {} : { evaded:true }),
    ...(boosted ? { empowered } : {}),
    ...(shards ? { dx:shot.onHit.dx, dz:shot.onHit.dz } : {}),
    crit: landed && shot.crit, precision: landed && !!shot.onHit && isRykusRifle(h, shot.kind) });
}

function aimPoint(shot, target, defaultKind) {
  if (shot.building) return { tx: target.cx, tz: target.cz, targetKind: 'building', targetSize: target.size };
  return { tx: target.x, tz: target.z, targetAirHeight: target.def?.airHeight,
    targetKind: shot.nest ? 'nest' : shot.rival ? 'rival' : defaultKind };
}

// Released shots survive movement, weapon swaps and the shooter's death.
export function tickHeroProjectiles(g, h, dt, releaseStep = null) {
  const pending = [];
  for (const shot of h.attackShots || []) {
    // Conquest releases before its projectile pass in the same fixed tick.
    // The first full frame of travel begins on the following tick.
    if (releaseStep != null && shot.releaseStep === releaseStep) { pending.push(shot); continue; }
    shot.t -= dt;
    if (shot.t <= 1e-8) impact(g, h, shot, targetOf(g, h, shot));
    else pending.push(shot);
  }
  h.attackShots = pending;
  h.attackRecovery = Math.max(0, (h.attackRecovery || 0) - dt);
}

export function updateHeroAttack(g, h, dt, rofMult, rivalTarget = null, forced = false, hits = null) {
  // A deliberate pursuit can wind up through its closing step. Steering,
  // attack-move and forced movement still interrupt. The chosen target must
  // be visible and in real weapon range for every tick up to release.
  const pursuit = g.conquest && !forced && h.orderKind === 'attack' && h.orderId != null;
  if ((h.moving && !pursuit) || (!forced && (h.mx || h.mz || h.orderKind === 'move' || h.orderKind === 'stop'))
    || h.dodgeT > 0 || h.weaveT > 0 || h.stunT > 0
    || h.spells?.effects?.some(effect => effect.channel && effect.delay > 0)) {
    cancelHeroAttack(h); return;
  }
  const w = h.weapon || h.def;
  const kind = w.melee ? 'melee' : w.shotgun ? 'shotgun' : 'hero';
  const rykusRifle = isRykusRifle(h, kind);
  let target = rivalTarget || h.target || h.targetNest;
  let nest = !rivalTarget && !h.target && !!h.targetNest;
  const building = !!g.conquest && rivalTarget?.plotId != null;
  let rival = !!rivalTarget && !building;
  // A taunt, lost range or a change of raid target cancels the preparation,
  // without touching a shot already in flight or resetting its cooldown.
  if (h.attack && (building || h.attack.building) && h.attack.id !== rivalTarget?.id) cancelHeroAttack(h);
  // A chosen target cannot silently turn into a nearer enemy while chasing.
  if (!rivalTarget && h.orderKind === 'attack' && h.orderId != null) {
    target = g.zombies.find(z => z.id === h.orderId && !z.dead && z.hp > 0);
    nest = false;
  }
  if (h.attack) {
    target = targetOf(g, h, h.attack);
    nest = h.attack.nest;
    rival = !!h.attack.rival;
  }
  if (!target || target.dead || target.hp <= 0 || (!nest && !building && !canShootEnemy(h, target))) {
    h.attack = null; return;
  }
  const dx = (building ? target.cx : target.x) - h.x;
  const dz = (building ? target.cz : target.z) - h.z;
  const reach = g.heroRange(h) + (building ? target.size / 2 : nest ? 2.5 : 0);
  const length = Math.hypot(dx, dz);
  if (length > reach) { h.attack = null; return; }
  // Overlapping rivals have no useful bearing. Tiny engine differences
  // here would steer the next standing dodge as well as a cone attack.
  if (!g.conquest || length >= .001) h.facing = Math.atan2(dx, dz);
  if (!h.attack) {
    if (h.cooldown > 1e-8) return;
    const cycle = 1 / Math.max(.01, w.rof * rofMult);
    const signatureWindup = w.signature ? h.def.attackWindup : null;
    const windup = signatureWindup ?? (w.melee ? .28 : rykusRifle ? .24 : .18);
    const duration = Math.min(windup, cycle * .3);
    h.attack = { id: target.id, nest, ...(building ? { building: true } : rival ? { rival: true } : {}), t: duration, duration, cycle };
    return;
  }
  h.attack.t -= dt;
  if (h.attack.t > 1e-8) return;
  const attack = h.attack;
  h.attack = null;
  h.cooldown = Math.max(dt, attack.cycle - attack.duration);
  h.attackRecovery = Math.min(.24, h.cooldown);
  let damage = g.heroDmg(h), crit = false;
  const chance = (w.critChance || 0) + (h.mods.critChance || 0) + (h.auraCrit || 0);
  // Structures take the hero's current siege damage. No headshots, marks,
  // life steal or critical rolls against masonry.
  if (!building && chance > 0 && g.rng() < chance) {
    damage *= (w.critMult || 1.75) + (h.mods.critMult || 0); crit = true;
  }
  const spell = nest || building ? {damage,onHit:null} : rollSpellAttack(g, h, target, damage);
  const empowered = g.conquest && spell.damage > damage && h.def.trait?.key;
  damage = spell.damage;
  const projectileSpeed = (w.signature && h.def.projectileSpeed) || 30;
  const flight = w.melee ? 0 : Math.max(.08, Math.min(.45, length / projectileSpeed));
  // Different engines can disagree on the last bit of Math.hypot. The
  // entire shot is hashed, so canonicalize flight time once at release.
  const daily = g.mode === 'daily';
  const duration = daily ? flight : Math.round(flight * 1e9) / 1e9;
  const serial = h.attackSerial = (h.attackSerial || 0) + 1;
  const shot = { serial, id: target.id, nest,
    ...(building ? { building: true } : rival ? { rival: true } : {}),
    t: duration, ...(g.conquest && duration ? { duration, releaseStep:g.steps } : {}), damage, crit, kind, onHit: spell.onHit,
    fx: simulationCoordinate(h.x, daily), fz: simulationCoordinate(h.z, daily),
    types: w.types ? { ...w.types } : null,
    mods: { ...h.mods }, splash: w.splash || 0 };
  if (g.conquest && !nest && !building && h.key === 'tynor') shot.fractureBand = fractureBand(h, target);
  g.emit({ type: 'herorelease', kind, fromId: h.id, heroKey: h.key,
    fx: h.x, fz: h.z, ...aimPoint(shot, target, 'enemy'), fy: .9,
    ...(w.signature && h.def.projectileColor ? { color: h.def.projectileColor } : {}),
    serial, targetId: target.id, duration, ...(empowered ? { empowered } : {}) });
  if (duration) (h.attackShots ||= []).push(shot);
  else if (hits) hits.push(() => impact(g, h, shot, targetOf(g, h, shot), empowered));
  else impact(g, h, shot, target, empowered);
  if (!building && w.noise > 0) g.wakeZombies(h.x, h.z, rykusRifle ? Math.min(w.noise, RYKUS_MUZZLE_ALERT_RADIUS) : w.noise);
}
