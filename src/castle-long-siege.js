// New Long Siege runs only. The original 80s preparation and both local
// muster clocks are unchanged. A small scouting party rides out on the claim.
export function launchCastleScouts(game, front) {
  if (!front) return;
  game._updateFlow(0);
  const count = { casual: 3, normal: 5, brutal: 8 }[game.diffKey] ?? 5;
  const sent = game._spawnHorde(count, [front.id], { runner: 1 });
  if (!sent) return;
  game.emit({ type: 'ping', x: front.x, z: front.z });
  game.msg(`${front.name} sent ${sent} scouts. Intercept them before they reach your Keep!`, 'warn');
}

const campTroop = u => !u.dead && !u.hero && !u.temp
  && (u.key === 'soldier' || u.key === 'ranger' || u.key === 'sniper');
const near = (a, b, radius) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 <= radius ** 2;

// Only a force fighting together at the front earns the siege bonus. A camp
// back home, a summon, or a second squad of the same kind does not count.
export function supportedSiegeVolley(game, attacker, front) {
  return campTroop(attacker) && game.heroes.some(h => !h.dead && near(h, front, 20))
    && game.units.some(u => campTroop(u) && u.key !== attacker.key && near(u, front, 18));
}

// The Regent uses its saved roar timer for a targeted strike. An interrupted
// or evaded strike adds a three-second recovery before the normal cooldown.
const RECOVERY = 3;
const COOLDOWN = 9;
export const regentExposed = boss => boss?.roarT > COOLDOWN;

export function exposeRegent(game, boss) {
  boss.windup = null;
  boss.roarT = COOLDOWN + RECOVERY;
  boss.stunT = RECOVERY;
  game.msg('The Regent is exposed! Deal 50% more damage for 3 seconds.', 'info');
  game.emit({ type: 'bossphase', x: boss.x, z: boss.z, phase: 2 });
}

export function tickRegent(game, boss, dt) {
  if (boss.windup) {
    if (boss.stunT > 0) exposeRegent(game, boss);
    return;
  }
  boss.roarT = Math.max(0, boss.roarT - dt);
  if (boss.roarT > 0 || boss.stunT > 0) return;
  const target = game.heroes.find(h => !h.dead && near(h, boss, 20))
    || game.units.find(u => !u.dead && !u.def.air && near(u, boss, 14));
  if (!target) return;
  const duration = boss.enraged ? 1.5 : 2;
  boss.windup = { kind: 'regent', x: target.x, z: target.z, targetId: target.id,
    r: 3.2, t: duration, duration, damage: boss.def.dmg * 3 };
  boss.roarT = boss.enraged ? 6 : COOLDOWN;
  game.msg('Regent strike! Leave the orange ring or stun the Regent to expose it.', 'bad');
}
