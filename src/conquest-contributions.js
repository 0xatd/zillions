// Final report only. The public live board must not reveal healing,
// shield changes or hidden damage. The four seats stay fixed on rejoin.
export function contributionRows(game) {
  return game.heroSetups.map(() => ({ healing:0, shields:0, damage:0, captures:0 }));
}

// Keep exact thirtieths for auras and wards ticking at 30 Hz, while
// discarding the last-bit differences of fractional damage in a replay.
const HP_SCALE = 30_000_000;
export function creditHealth(game, hero, field, amount) {
  if (!game.conquest?.contributions || !(amount > 0)) return;
  const row = game.conquest.contributions[game.heroes.indexOf(hero)];
  if (row) row[field] = Math.round((row[field] + amount) * HP_SCALE) / HP_SCALE;
}

export function creditDamage(game, target, source, damage) {
  if (!source) return;
  let hero = source;
  if (!source.hero) {
    // Ordinary camp troops and post waves have a seat too. Only a
    // summoned unit has a second, matching link to the caster.
    if (!source.temp || source.ownerHeroId == null) return;
    hero = game.heroes[source.ownerSeat];
    if (hero?.id !== source.ownerHeroId) return;
  }
  if (!game.alliedUnits(hero,target)) creditHealth(game,hero,'damage',Math.min(damage,target.hp));
}

export function grantShield(game, hero, ally, amount) {
  const before = ally.shieldHp || 0;
  ally.shieldHp = Math.max(before,amount);
  if (hero !== ally) creditHealth(game,hero,'shields',ally.shieldHp - before);
}
