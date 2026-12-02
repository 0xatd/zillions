import { rivalContact, strikeRival } from './castle-rival-combat.js';

export function pushLaneDuel(game, unit, dt) {
  const seat = unit.ownerSeat;
  const range = unit.def.range;
  // Fight the front line before tearing down a tower or the Keep.
  if (rivalContact(game, seat, unit.x, unit.z, range)) {
    unit.moving = false;
    return;
  }
  const tower = game.buildings.find(building =>
    building.alive && building.ownerSeat === 1 - seat && building.kind === 'tower');
  const target = tower || game.hqFor(1 - seat);
  if (!target) return;
  const dx = target.cx - unit.x, dz = target.cz - unit.z;
  const distance = Math.hypot(dx, dz);
  if (distance <= range + target.size * .5) {
    unit.moving = false;
    if (unit.cooldown <= 0) {
      unit.cooldown = 1 / unit.def.rof;
      strikeRival(game, unit, target, unit.def.dmg * (unit.auraDmg || 1));
    }
  } else {
    unit.facing = Math.atan2(dx, dz);
    unit.moving = game._moveActor(unit, dx / distance, dz / distance,
      unit.def.speed, dt, target.cx, target.cz);
  }
}
