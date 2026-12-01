// Claim a town the way a player does: the hero on the ground, the price in the
// purse, the `found` order, then the simulation run until the claim settles.
// Founding is the one order that needs the hero nearby, so tests that used to
// `exec({ t: 'found' })` from anywhere start their matches through this.
import { SIM_DT } from '../../src/config.js';
import assert from 'node:assert/strict';
import { claimRadius, KEEP_PRICE } from '../../src/claim.js';
import { CASTLE_OCCUPATION_RADIUS, CASTLE_OCCUPATION_SECONDS } from '../../src/castle-occupation.js';

// `claimTown` — fast, not replayable: the hero is placed on the ground. Use it
// where nothing records the match (plain sim tests, fake maps the hero cannot walk).
export function claimTown(game, site = 0, p = 0) {
  const s = game.map.sites[site];
  const hero = game.heroes[p];
  game.gold = Math.max(game.gold, KEEP_PRICE);
  if (hero) { hero.x = s.x + 2; hero.z = s.z + 2; hero.route = null; hero.mx = 0; hero.mz = 0; }
  game.exec({ t: 'found', s: site, p });
  for (let i = 0; i < 600 && game.phase === 'found'; i++) game.update(SIM_DT);
  assert.equal(game.phase, 'live', `claimTown: claim did not settle (phase ${game.phase})`);
  return game;
}

// Breadth-first path over walkable tiles from the hero to the nearest tile on
// the town's ground (a straight line often meets a cliff or the rampart).
function pathToSite(game, h, site, accept) {
  const N = game.map.size;
  const walk = (x, z) => x >= 1 && z >= 1 && x < N - 1 && z < N - 1 && game.map.isWalkable(x, z);
  const start = [Math.floor(h.x), Math.floor(h.z)];
  if (!walk(start[0], start[1])) return null;
  const onGround = ([x, z]) => Math.hypot(x + 0.5 - site.x, z + 0.5 - site.z) <= accept;
  const parent = new Map([[start[1] * N + start[0], -1]]);
  const queue = [start];
  for (let i = 0; i < queue.length && i < 60000; i++) {
    const cur = queue[i];
    if (onGround(cur)) {
      const path = []; let k = cur[1] * N + cur[0];
      while (k !== -1) { path.push([k % N, Math.floor(k / N)]); k = parent.get(k); }
      return path.reverse();
    }
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const nx = cur[0] + dx, nz = cur[1] + dz, key = nz * N + nx;
      if (parent.has(key) || !walk(nx, nz)) continue;
      parent.set(key, cur[1] * N + cur[0]); queue.push([nx, nz]);
    }
  }
  return null;
}

// `walkAndClaim` — replayable: everything goes through exec() so a recorded
// inputLog (daily / share replays) reproduces it. The hero walks the real
// path with move orders, stops on the ground, presses found, and holds still.
export function walkAndClaim(game, site = 0, p = 0) {
  const h = game.heroes[p];
  const s = game.map.sites[site];
  // Commander keeps found by standing inside the occupation circle. The
  // classic claim ring is wider, so stopping on that ring never starts a Keep.
  const occupy = !!game.castleCapture;
  const radius = occupy ? CASTLE_OCCUPATION_RADIUS : claimRadius(game.map, s, { levelId: game.levelId, siteIdx: site });
  const accept = occupy ? Math.max(1, radius - 1) : radius - 3;
  game.gold = Math.max(game.gold, KEEP_PRICE);
  const path = pathToSite(game, h, s, accept);
  assert.ok(path, `walkAndClaim: no walkable path from (${h.x.toFixed(1)}, ${h.z.toFixed(1)}) to site ${site} (${s.x}, ${s.z})`);
  let i = 1;
  const budget = path.length * 6 + 600;
  for (let t = 0; i < path.length && t < budget; t++) {
    const [tx, tz] = path[i];
    const dx = tx + 0.5 - h.x, dz = tz + 0.5 - h.z, d = Math.hypot(dx, dz) || 1;
    if (d < 0.9) { i++; continue; }
    game.exec({ t: 'hdir', p, x: dx / d, z: dz / d, s: false });
    game.update(SIM_DT);
  }
  game.exec({ t: 'hdir', p, x: 0, z: 0, s: false });
  assert.ok(heroWithin(h, s, radius), `walkAndClaim: the walk stopped ${Math.hypot(h.x - s.x, h.z - s.z).toFixed(1)} tiles from the flag (radius ${radius})`);
  if (!occupy) game.exec({ t: 'found', s: site, p });
  const settle = occupy ? Math.ceil((CASTLE_OCCUPATION_SECONDS + 4) / SIM_DT) : 600;
  for (let i = 0; i < settle && (occupy ? !game.hqFor(p) : game.phase === 'found'); i++) game.update(SIM_DT);
  assert.equal(game.phase, 'live', `walkAndClaim: claim did not settle (hero ${Math.hypot(h.x - s.x, h.z - s.z).toFixed(1)} tiles from the flag)`);
  if (occupy) assert.ok(game.hqFor(p), 'walkAndClaim: occupation did not found this commander');
  return game;
}
const heroWithin = (h, s, r) => Math.hypot(h.x - s.x, h.z - s.z) <= r;
