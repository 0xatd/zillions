import { unitBuffMod } from './combat-buffs.js';

// This decides only the return leg. Wing Recall always slashes at the
// departure point, even when Corvin has lost his route back to the feather.
export function recallBlock(game, hero, ability, feather) {
  if (!feather || feather.t <= 0) return 'No feather';
  if (unitBuffMod(hero,'root')) return 'Rooted';
  if (hero.dodgeT > 0) return 'Dodging';
  const d2 = (feather.x-hero.x)**2 + (feather.z-hero.z)**2;
  if (d2 < .6 ** 2) return 'At feather';
  if (d2 > ability.returnRange ** 2) return 'Too far';
  if (!game.clearStride(hero,feather.x,feather.z)) return 'Blocked path';
  return '';
}
