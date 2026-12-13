import { attackHaste } from './combat-buffs.js';
import { rivalContact, strikeRival } from './castle-rival-combat.js';

export function pushLaneDuel(game, unit, dt, frame = null) {
  const seat = unit.ownerSeat;
  const range = unit.def.range;
  // Fight the front line before tearing down a tower or the Keep.
  if (frame ? frame.contacts.get(unit) : rivalContact(game, seat, unit.x, unit.z, range)) {
    unit.moving = false;
    return;
  }
  const rival = game.conquest ? (seat < 2 ? 2 : 0) : 1 - seat;
  const tower = game.conquest
    ? game.buildings.filter(b => b.alive && b.kind === 'tower' && !game.alliedUnits(unit, b))
      .sort((a, b) => Math.hypot(a.cx - unit.x, a.cz - unit.z) - Math.hypot(b.cx - unit.x, b.cz - unit.z))[0]
    : game.buildings.find(b => b.alive && b.ownerSeat === rival && b.kind === 'tower');
  const target = tower || game.hqFor(rival);
  if (!target) return;
  const dx = target.cx - unit.x, dz = target.cz - unit.z;
  const distance = Math.hypot(dx, dz);
  if (distance <= range + target.size * .5) {
    unit.moving = false;
    if (unit.cooldown <= 0) {
      unit.cooldown = 1 / (unit.def.rof * (game.conquest ? attackHaste(unit) : 1));
      strikeRival(game, unit, target, unit.def.dmg * (unit.auraDmg || 1), frame?.hits);
    }
  } else {
    unit.facing = Math.atan2(dx, dz);
    unit.moving = game._moveActor(unit, dx / distance, dz / distance,
      unit.def.speed, dt, target.cx, target.cz);
  }
}
