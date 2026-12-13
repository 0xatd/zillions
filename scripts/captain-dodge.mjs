// Optional input driver for a rolling player. Use only visible threats and
// issue an ordinary direction. The simulation resolves the actual evasion.
import { DODGE_IFRAMES } from '../src/config.js';
import { unitBuffMod } from '../src/combat-buffs.js';

const imminent = t => t > 0 && t <= DODGE_IFRAMES;

function threatening(foe, hero, windups) {
  if (!foe.hero || foe.dead || foe.weaveT > 0) return false;
  if (foe.attackShots?.some(s => s.id === hero.id && imminent(s.t))) return true;
  if (windups && (foe.weapon || foe.def).melee && foe.attack?.id === hero.id && imminent(foe.attack.t)) return true;
  return foe.spells?.effects.some(e => {
    if (!imminent(e.delay)) return false;
    if (e.kind === 'blast') return Math.hypot(hero.x-e.x,hero.z-e.z) <= e.radius;
    return windups && (e.kind === 'bolt' || e.kind === 'cull') && e.targetId === hero.id;
  });
}

export function dodgeInput(hero, visible, windups = false) {
  if (hero.dodgeT > 0 || hero.dodgeCd > 0 || unitBuffMod(hero, 'root')) return null;
  const threat = visible.find(foe => threatening(foe, hero, windups));
  if (!threat) return null;
  // Close the gap for melee and create space for a ranged captain.
  const sign = hero.def.melee ? -1 : 1;
  return { t:'dodge', x:Math.sign(hero.x - threat.x) * sign, z:Math.sign(hero.z - threat.z) * sign };
}
