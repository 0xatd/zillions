// A suggestion, never an automatic order. Use the viewer's actual sight and
// allied intentions. A rival behind the shroud cannot change the button.
import { CASTLE_OCCUPATION_RADIUS } from './castle-occupation.js';
import { seatAllied } from './castle-rival-combat.js';
import { fogVisionSources, visibleInFog } from './fog-of-war.js';

const inside = (u, site) => (u.x - site.x) ** 2 + (u.z - site.z) ** 2 < CASTLE_OCCUPATION_RADIUS ** 2;

export function scoutRide(game, seat, state = game.captureStatus(seat)) {
  if (!game.castleCapture || !(game.castleBotsV2 || game.castleRelations) || !game.canFound(seat)) return null;
  const hero = game.heroes[seat];
  if (hero.orderKind === 'move') return null;
  if (state?.state === 'capturing' && (state.claimant == null || state.claimant === seat)) return null;

  const vision = fogVisionSources(game);
  const seen = u => !u.dead && visibleInFog(vision, u.x, u.z);
  const avoid = game.units.filter(u => !game.alliedUnits(hero, u) && seen(u));
  for (const z of game.zombies) if (seen(z)) avoid.push(z);
  for (const [p, ally] of game.heroes.entries()) {
    if (p === seat || ally.dead || !seatAllied(game, seat, p) || game.hqFor(p)) continue;
    avoid.push(ally);
    if (ally.orderKind === 'move') avoid.push({ x: ally.orderX, z: ally.orderZ });
  }
  let best = Infinity, choice = null;
  for (const [index, site] of game.map.sites.entries()) {
    const distance = (hero.x - site.x) ** 2 + (hero.z - site.z) ** 2;
    if (index === state?.site || distance >= best || avoid.some(u => inside(u, site))) continue;
    const expansion = game.expansionAt(index);
    const owner = expansion?.state === 'held' ? expansion.ownerSeat : game.commanderBases.findIndex(b => b.site === index);
    if (owner >= 0 && (seatAllied(game, seat, owner) || visibleInFog(vision, site.x, site.z))) continue;
    // Fixed map terrain is public. Never pathfind through hidden buildings
    // to decide what appears on screen.
    const {x, z} = site;
    const arrivalZ = game.map.isWalkable(x | 0, (z + 3) | 0) ? z + 3 : z;
    if (!game.map.isWalkable(x | 0, arrivalZ | 0)) continue;
    best = distance;
    choice = { index, x, z: arrivalZ };
  }
  return choice;
}
