// Effects outlive both the input cursor and the cast animation. Keep the
// original source on impact events so each viewer can apply their own fog.
export function spellSource(hero, effect, slot = effect.slot) {
  return { heroId: hero.id, heroKey: hero.key, abilityKey: effect.key, slot };
}

export function emitCast(game, hero, ability, slot, target = hero) {
  game.emit({
    type: 'cast', ...spellSource(hero, ability, slot), key: ability.key,
    x: hero.x, z: hero.z, targetX: target.x, targetZ: target.z,
    radius: ability.radius || 3, icon: ability.icon, color: ability.color || hero.def.trim,
  });
}

export function emitSpellHit(game, hero, effect, target, before, crit = false) {
  const damage = before - Math.max(0, target.hp);
  if (damage <= 0) return;
  const continuous = ['ward', 'zone', 'curse'].includes(effect.kind);
  // Nightshed's hit labels combine her ongoing damage. Other lingering
  // fields have one visible area cue, not a fresh label every 30th second.
  if (hero.key !== 'nightshed' && (!game.conquest || continuous)) return;
  game.emit({
    type: 'spellhit', ...spellSource(hero, effect), fromId: hero.id, targetId: target.id,
    tx: target.x, tz: target.z, targetAirHeight: target.def?.airHeight || 0, damage, crit, continuous,
    ...(effect.key === 'dusk_fall' && target.dead ? { refreshed:true } : {}),
  });
}

// Record only effective captain healing on the existing cue. A pulse may
// also heal dozens of troops, but these do not need individual effects.
export function healTarget(unit, amount, recipients) {
  const before = unit.hp;
  unit.hp = Math.min(unit.maxHp, before + amount);
  if (recipients && unit.hero && unit.hp > before) {
    recipients.push({ id:unit.id, x:unit.x, z:unit.z, heal:unit.hp - before });
  }
}
