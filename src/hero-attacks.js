import { simulationCoordinate } from './simulation-coordinate.js';
import { canShootEnemy } from './combined-arms.js';
import { castleCanAttackSeat } from './castle-relations.js';
import { unitSeat } from './castle-rival-combat.js';
// Hero-only attack clock. Squads retain their autonomous combat behavior.
import { rollSpellAttack, applySpellAttackImpact, spellAfterAttack } from './hero-spells.js';

const RYKUS_MUZZLE_ALERT_RADIUS = 8;
const RYKUS_IMPACT_ALERT_RADIUS = 4;
const isRykusRifle = (h, kind) => h.key === 'sniper' && kind === 'hero';
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function targetOf(g, h, attack) {
  if (attack.nest) return g.nests.find(n => n.id === attack.id && n.alive);
  if (attack.rival) {
    const seat = unitSeat(g, h);
    return g.units.find(unit => unit.id === attack.id && !unit.dead && unit.hp > 0
      && castleCanAttackSeat(g.castleRelations, seat, unitSeat(g, unit)));
  }
  return g.zombies.find(z => z.id === attack.id && !z.dead && z.hp > 0);
}
export function cancelHeroAttack(h) { h.attack = null; h.attackRecovery = 0; }

function impact(g, h, shot, target) {
  if (!target) return;
  const before = target.hp;
  if (shot.nest) g._damageNest(target, shot.damage);
  else if (shot.rival) {
    applySpellAttackImpact(g, target, shot.onHit, shot.fx, shot.fz, h);
    g._damageUnit(target, shot.damage, null, h);
    spellAfterAttack(g, h, target, shot.damage, { x: shot.fx, z: shot.fz });
  } else {
    applySpellAttackImpact(g, target, shot.onHit, shot.fx, shot.fz);
    g.damageZombie(target, shot.damage, shot.fx, shot.fz, shot.types, shot.mods);
    spellAfterAttack(g, h, target, shot.damage, { x: shot.fx, z: shot.fz });
    if (isRykusRifle(h, shot.kind) && target.hp < before) g.wakeZombies(target.x, target.z, RYKUS_IMPACT_ALERT_RADIUS);
    if (shot.splash) for (const z of g.zombies) {
      if (z !== target && !z.dead && !!z.def.air === !!target.def.air && distance(z, target) <= shot.splash)
        g.damageZombie(z, shot.damage * .55, shot.fx, shot.fz, shot.types, shot.mods);
    }
  }
  g.emit({ type: 'heroimpact', kind: shot.kind, fromId: h.id, heroKey: h.key, serial: shot.serial, targetId: shot.id,
    fx: shot.fx, fz: shot.fz, tx: target.x, tz: target.z,
    damage: Math.max(0, before - target.hp), crit: shot.crit, precision: !!shot.onHit && isRykusRifle(h, shot.kind), targetAirHeight: target.def?.airHeight, targetKind: shot.nest ? 'nest' : shot.rival ? 'rival' : undefined });
}

// Released shots survive movement, weapon swaps and the shooter's death.
export function tickHeroProjectiles(g, h, dt) {
  const pending = [];
  for (const shot of h.attackShots || []) {
    shot.t -= dt;
    if (shot.t <= 1e-8) impact(g, h, shot, targetOf(g, h, shot));
    else pending.push(shot);
  }
  h.attackShots = pending;
  h.attackRecovery = Math.max(0, (h.attackRecovery || 0) - dt);
}

export function updateHeroAttack(g, h, dt, rofMult, rivalTarget = null) {
  if (h.moving || h.mx || h.mz || h.orderKind === 'move' || h.orderKind === 'stop'
    || h.dodgeT > 0 || h.weaveT > 0 || h.stunT > 0
    || h.spells?.effects?.some(effect => effect.channel && effect.delay > 0)) {
    cancelHeroAttack(h); return;
  }
  const w = h.weapon || h.def;
  const kind = w.melee ? 'melee' : w.shotgun ? 'shotgun' : 'hero';
  const rykusRifle = isRykusRifle(h, kind);
  let target = rivalTarget || h.target || h.targetNest;
  let nest = !rivalTarget && !h.target && !!h.targetNest;
  let rival = !!rivalTarget;
  // A chosen target cannot silently turn into a nearer enemy while chasing.
  if (!rival && h.orderKind === 'attack' && h.orderId != null) {
    target = g.zombies.find(z => z.id === h.orderId && !z.dead && z.hp > 0);
    nest = false;
  }
  if (h.attack) {
    target = targetOf(g, h, h.attack);
    nest = h.attack.nest;
    rival = !!h.attack.rival;
  }
  const range = g.heroRange(h) + (nest ? 2.5 : 0);
  if (!target || target.dead || target.hp <= 0 || (!nest && !canShootEnemy(h, target)) || distance(h, target) > range) {
    h.attack = null; return;
  }
  h.facing = Math.atan2(target.x - h.x, target.z - h.z);
  if (!h.attack) {
    if (h.cooldown > 1e-8) return;
    const cycle = 1 / Math.max(.01, w.rof * rofMult);
    const signatureWindup = w.signature ? h.def.attackWindup : null;
    const windup = signatureWindup ?? (w.melee ? .28 : rykusRifle ? .24 : .18);
    const duration = Math.min(windup, cycle * .3);
    h.attack = { id: target.id, nest, ...(rival ? { rival: true } : {}), t: duration, duration, cycle };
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
  if (chance > 0 && g.rng() < chance) {
    damage *= (w.critMult || 1.75) + (h.mods.critMult || 0); crit = true;
  }
  const spell = nest ? {damage,onHit:null} : rollSpellAttack(g, h, target, damage);
  damage = spell.damage;
  const projectileSpeed = (w.signature && h.def.projectileSpeed) || 30;
  const flight = w.melee ? 0 : Math.max(.08, Math.min(.45, distance(h, target) / projectileSpeed));
  // Different engines can disagree on the last bit of Math.hypot. The
  // entire shot is hashed, so canonicalize flight time once at release.
  const daily = g.mode === 'daily';
  const duration = daily ? flight : Math.round(flight * 1e9) / 1e9;
  const serial = h.attackSerial = (h.attackSerial || 0) + 1;
  const shot = { serial, id: target.id, nest, ...(rival ? { rival: true } : {}), t: duration, damage, crit, kind, onHit: spell.onHit,
    fx: simulationCoordinate(h.x, daily), fz: simulationCoordinate(h.z, daily),
    types: w.types ? { ...w.types } : null,
    mods: { ...h.mods }, splash: w.splash || 0 };
  g.emit({ type: 'herorelease', kind, fromId: h.id, heroKey: h.key,
    fx: h.x, fz: h.z, tx: target.x, tz: target.z, fy: .9,
    ...(w.signature && h.def.projectileColor ? { color: h.def.projectileColor } : {}),
    serial, targetId: target.id, targetKind: nest ? 'nest' : rival ? 'rival' : 'enemy', targetAirHeight: target.def?.airHeight, duration });
  if (duration) (h.attackShots ||= []).push(shot);
  else impact(g, h, shot, target);
  if (w.noise > 0) g.wakeZombies(h.x, h.z, rykusRifle ? Math.min(w.noise, RYKUS_MUZZLE_ALERT_RADIUS) : w.noise);
}
