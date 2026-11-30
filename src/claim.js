// Claiming a town: the one order that needs the hero on the ground.
//
// Every base order after the claim — build, upgrade, repair, recruit, income —
// works from anywhere. Founding is different because it is a purchase made in
// person: the hero stands on the town's ground and holds it for
// CLAIM_SECONDS while the claim settles; the Keep's price is paid when it
// does. A rival who gets there first owns the town. Pure helpers only —
// node-safe, no simulation state — so the panel and the sim agree.
import { rampartReach } from './plots.js';

export const CLAIM_RADIUS = 18;   // tiles from the flag — the floor for a small town
export const KEEP_PRICE = 40;     // gold, paid when the claim settles
export const CLAIM_SECONDS = 3;   // stand your ground; a rival can still beat you
export const DAILY_UNCLAIMED_SECONDS = 180; // a daily day nobody claims ends after this long

// The town's ground: at least CLAIM_RADIUS, widened to the rampart line of
// this site's city plan (+3) so standing at any gate counts.
export function claimRadius(map, site, opts = {}) {
  if (!site) return CLAIM_RADIUS;
  let reach = 0;
  try { reach = rampartReach(map, site, opts); } catch { reach = 0; }
  return Math.max(CLAIM_RADIUS, Math.ceil(reach + 3));
}

export function heroOnSite(hero, site, radius = CLAIM_RADIUS) {
  if (!hero || hero.dead || !site) return false;
  const dx = hero.x - site.x, dz = hero.z - site.z;
  return dx * dx + dz * dz <= radius * radius;
}

// What the founding panel shows for one site and one player.
export function claimState(game, siteIndex, p = 0) {
  const site = game.map.sites[siteIndex];
  const hero = game.heroes[p];
  const radius = claimRadius(game.map, site, { levelId: game.levelId, siteIdx: siteIndex });
  const near = heroOnSite(hero, site, radius);
  const claims = game.claims || [];
  const mine = claims.find((c) => c.p === p && c.site === siteIndex) || null;
  const rival = claims.find((c) => c.p !== p && c.site === siteIndex) || null;
  const afford = game.gold + 1e-6 >= KEEP_PRICE;
  const reason = !near ? 'far' : !afford ? 'gold' : null;
  return {
    near, afford, price: KEEP_PRICE, seconds: CLAIM_SECONDS, rival: !!rival, radius,
    progress: mine ? Math.min(1, mine.t / CLAIM_SECONDS) : 0, reason,
    can: reason === null,
  };
}
