import { approachPoint } from './cast-approach.js';
import { hiddenByWeave, visibleInFog } from './fog-of-war.js';
import { spellOpponents, spellTarget } from './hero-spells.js';

// Both the reticle and the command use this pick. Keep the original input
// separate from the resolved point: the simulation may shorten a dash.
export function resolveSpellAim(game, caster, ability, vision, { project, covered, ground, touch, stepIn = false }) {
  const enemy = ability.target === 'enemy';
  if (enemy || caster.key === 'nightshed') {
    // Nightshed's area spells snap only on a close click. Ranking starts
    // with opponents, never the nearest body (often a friendly tank).
    const radius = !enemy ? 18 : touch || ability.key === 'assassinate' ? 30 : 26;
    const hits = [];
    for (const unit of spellOpponents(game, caster)) {
      if (unit.dead || unit.hp <= 0 || hiddenByWeave(game, unit)
        || !visibleInFog(vision, unit.x, unit.z)) continue;
      const hit = project(unit);
      if (hit && hit.distance < radius) hits.push({ unit, ...hit });
    }
    // Only raycast nearby candidates, in screen order. An unreachable
    // enemy cannot mask a slightly more distant valid pick.
    let walk = null;
    for (const { unit, world, distance } of hits.sort((a, b) => a.distance - b.distance)) {
      const input = enemy ? { id: unit.id } : { x: unit.x, z: unit.z };
      const target = spellTarget(game, caster, ability, input);
      if (target && !covered(world)) return { input, target };
      if (!target && !walk && enemy && stepIn && distance < (touch ? 20 : 15)) {
        const approach = approachPoint(game, caster, ability, unit);
        if (approach && !covered(world)) walk = { input:{ ...input, stepIn:true }, target:unit, approach };
      }
    }
    if (enemy) return walk || { input: null, target: null };
  }
  const input = ground();
  return { input, target: input && spellTarget(game, caster, ability, input) };
}

export function aimHint(ability) {
  if (ability.spell === 'fan' || (ability.spell === 'wave' && !ability.landAtAim)) return 'Aim away from your hero to choose a direction.';
  if (ability.spell === 'stride') return 'Choose open ground with a clear path.';
  if (ability.friendlyRelay) return 'Choose visible open ground nearby or by a friendly Keep or post. Stand still.';
  if (ability.channel && ability.target === 'enemy') return 'Select a visible enemy and stand still.';
  if (ability.target === 'enemy') return 'Select a visible enemy in range.';
  return 'Choose a point your hero can reach with this ability.';
}
