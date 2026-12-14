import { touchesPath } from './captain-spells.js';
import { hiddenByWeave } from './fog-of-war.js';
import { abilityCooldown } from './hero-abilities.js';
import { spellOpponents } from './hero-spells.js';
import { inThornRain } from './field-mastery.js';

const mend = 0x91ffbe, wound = 0xffac70;

export function masteryAim(g, hero, ab, point, visible, cue) {
  if (ab.key === 'assassinate') {
    if (!abilityCooldown(hero,1)) return 'Stand still for 2s to fire';
    if (!inThornRain(hero,point)) {
      const opening = hero.spells.effects.some(e => e.key === 'shrapnel' && e.delay > 0
        && (point.x-e.x)**2+(point.z-e.z)**2 <= e.radius**2);
      return opening ? 'Rain forming · Hold still for 2s' : 'Hit inside your Thorn Rain to refresh Windstep';
    }
    cue(point.x,point.z,point.hero ? 1.42 : 1.04,mend,.92);
    return 'In your rain · Hold still for 2s';
  }
  if (ab.key === 'bastion') {
    const ally = g.heroes[g.heroes.indexOf(hero) ^ 1];
    if (!ally || ally.dead || !visible(ally.x,ally.z)) return '';
    if ((ally.x-point.x)**2 + (ally.z-point.z)**2 > ab.radius**2) return 'Land near your partner to share armor';
    cue(ally.x,ally.z,1.16,mend,.95);
    return 'Partner in range · 3s of armor';
  }
  if (ab.key !== 'silk_stream') return '';
  const x = point.x - hero.x, z = point.z - hero.z, length = Math.hypot(x,z);
  if (length < .001) return '';
  const inLine = unit => !unit.dead && unit.hp > 0 && !hiddenByWeave(g,unit)
    && visible(unit.x,unit.z) && touchesPath(unit,hero.x,hero.z,x/length,z/length,ab.range,ab.radius);
  // Mark just the first valid pair. This is a forecast along the cursor,
  // never a guarantee about where a moving target will be at impact.
  const ally = g.units.find(u => u !== hero && u.hp < u.maxHp && g.alliedUnits(hero,u) && inLine(u));
  const enemy = spellOpponents(g,hero).find(inLine);
  if (ally) cue(ally.x,ally.z,ally.hero ? 1.16 : .75,mend,.95);
  if (enemy) cue(enemy.x,enemy.z,enemy.hero ? 1.16 : .75,wound,.95);
  if (ally && enemy) return 'Wounded ally and foe in line';
  if (ally) return 'Line up a foe behind your ally';
  if (enemy) return 'Include a wounded ally to spin thread';
  return 'Aim through a wounded ally and a foe';
}
