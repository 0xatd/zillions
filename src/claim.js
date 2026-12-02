// Claiming a town: the one order that needs the hero on the ground.
//
// Every base order after the claim — build, upgrade, repair, recruit, income —
// works from anywhere. Founding requires the hero on the town's ground and
// the Keep's price in the purse. Custom Games can settle immediately. Timed
// claims require the hero to hold the site for CLAIM_SECONDS.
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
  return opts.compact
    ? Math.max(CLAIM_RADIUS - 1, Math.ceil(reach + 2), site.compactClaimFloor ?? 0)
    : Math.max(CLAIM_RADIUS, Math.ceil(reach + 3));
}

export function heroOnSite(hero, site, radius = CLAIM_RADIUS) {
  if (!hero || hero.dead || !site) return false;
  const dx = hero.x - site.x, dz = hero.z - site.z;
  return dx * dx + dz * dz <= radius * radius;
}

export function supportsInstantTownClaim(level, mode) {
  return (mode === 'campaign' || mode === 'survival' || mode === 'battle-or-ally')
    && !level.laneTest && !level.terrainStudy;
}

const townClaimRadii = new WeakMap();

export function townClaimRadius(game, siteIndex) {
  let radii = townClaimRadii.get(game);
  if (!radii) {
    radii = new Map();
    townClaimRadii.set(game, radii);
  }
  if (!radii.has(siteIndex)) {
    const site = game.map.sites[siteIndex];
    radii.set(siteIndex, claimRadius(game.map, site, { levelId: game.levelId, siteIdx: siteIndex, compact: game.instantTownClaim }));
  }
  return radii.get(siteIndex);
}

export function nearbyTownClaim(game, p = 0) {
  const hero = game.heroes[p];
  if (!game.instantTownClaim || game.commanderBases || !game.canFound(p) || !hero || hero.dead) return -1;
  let best = -1;
  let distance = Infinity;
  game.map.sites.forEach((site, index) => {
    const d = (hero.x - site.x) ** 2 + (hero.z - site.z) ** 2;
    if (d >= distance) return;
    const radius = townClaimRadius(game, index);
    if (d > radius * radius) return;
    best = index;
    distance = d;
  });
  return best;
}

// What the founding panel shows for one site and one player.
export function claimState(game, siteIndex, p = 0) {
  const site = game.map.sites[siteIndex];
  const hero = game.heroes[p];
  const radius = townClaimRadius(game, siteIndex);
  const near = heroOnSite(hero, site, radius);
  const claims = game.claims || [];
  const mine = claims.find((c) => c.p === p && c.site === siteIndex) || null;
  const rival = claims.find((c) => c.p !== p && c.site === siteIndex) || null;
  const afford = game.gold + 1e-6 >= KEEP_PRICE;
  const reason = !near ? 'far' : !afford ? 'gold' : null;
  return {
    near, afford, price: KEEP_PRICE, seconds: game.instantTownClaim ? 0 : CLAIM_SECONDS, rival: !!rival, radius,
    progress: mine ? Math.min(1, mine.t / CLAIM_SECONDS) : 0, reason,
    can: reason === null,
  };
}
