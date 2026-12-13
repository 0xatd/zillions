// Selection markers and the authoritative command handler must agree on
// which troops the local commander can detach from the march.
export function acceptsUnitOrder(game, unit, player) {
  return !unit.dead && !unit.hero && unit.hp > 0 && unit.conquestPost == null
    && (!game.commanderBases || unit.ownerSeat === player) && !game._isReliefTroop(unit);
}

export function rallyAllowed(game, player, x, z) {
  return !!game?.heroes[player] && game.mode !== 'labyrinth' && game.phase === 'live'
    && !game.over && Number.isFinite(x) && Number.isFinite(z) && game._safeTile(x,z)
    && (!game.commanderBases || !!game.hqFor(player));
}

// Repeated attack-moves to a post and repeated attacks on an individual
// opponent should never restart a swing. An actual change of aim still can.
export function sameAttack(hero, input, x, z, conquest) {
  if (input.k !== 'attack' || hero.orderKind !== 'attack') return false;
  if (input.id != null) return input.id === hero.orderId;
  return !!conquest && hero.raidSeat == null && hero.orderId == null && hero.orderX === x && hero.orderZ === z;
}
