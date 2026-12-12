import { SIM_DT } from './config.js';
import { createLaneFieldReader, extractPath } from './lanes.js';

// Ordinary waves follow the closest player building. A Keep deep behind
// other players can go untouched for minutes. Send small runner patrols
// along independent lanes, without consuming seats or joining alliances.
const terrainByKeep = new WeakMap();
const TICKS_PER_SECOND = Math.round(1 / SIM_DT);

function nearestFront(game, keep) {
  // Only terrain is in the lane field. Occupancy, walls and combat are
  // handled by normal movement. A restored Keep builds its own field.
  let distances = terrainByKeep.get(keep);
  if (!distances) {
    distances = createLaneFieldReader(game.map)(keep.cx | 0, keep.cz | 0);
    terrainByKeep.set(keep, distances);
  }
  // A short path through another Keep feeds that player every patrol.
  // Prefer an open flank over a route through a neighbour's defenses.
  const others = game.commanderBases?.map((_, p) => game.hqFor(p)).filter(b => b && b !== keep) || [];
  let best = Infinity, route = null;
  for (const nest of game.nests) {
    if (!nest.alive || nest.offMap) continue;
    const d = distances[(nest.z | 0) * game.map.size + (nest.x | 0)];
    if (!Number.isFinite(d) || d >= best) continue;
    const path = extractPath(game.map, distances, nest.x | 0, nest.z | 0);
    const screened = others.some(b => path.some(([x, z]) =>
      (x - b.cx) ** 2 + (z - b.cz) ** 2 < 14 ** 2));
    const cost = d + (screened ? game.map.size : 0);
    if (cost >= best) continue;
    best = cost;
    route = { front: nest, path: path.reverse() };
  }
  return route;
}

export function tickCastleInvasion(game) {
  // The regular siege clock owns preparation. Stagger seats by two seconds
  // so a four-player match never needs four terrain floods on one frame.
  const age = game.steps - Math.round(game.foundedAt / SIM_DT);
  const solo = !game.commanderBases;
  const first = solo ? 145 : 30;
  if (age < first * TICKS_PER_SECOND || age % TICKS_PER_SECOND) return;
  const offset = (age / TICKS_PER_SECOND - first) % (solo ? 60 : 40);
  const seat = offset / 2;
  if (!Number.isInteger(seat) || seat >= (game.commanderBases?.length ?? 1)) return;
  const keep = game.hqFor(seat);
  if (!keep?.alive || !game.liveNests()) return;
  const active = game.zombies.reduce((n, z) => n + (z.wave && !z.dead ? 1 : 0), 0);
  const room = (solo ? 80 : 128) - active;
  if (room <= 0) return;
  const route = nearestFront(game, keep);
  if (!route) return;
  const { front, path } = route;
  const patrol = solo ? 1 : 2;
  const count = Math.min(room, game.diffKey === 'brutal' ? patrol + 1 : patrol);
  for (let i = 0; i < count; i++) {
    const [x, z] = path[i] || path[0];
    const runner = game._spawnZombie('runner', x, z, true, true);
    runner.route = path;
    runner.routeI = i;
  }
  game.emit({ type: 'hivemuster', x: front.x, z: front.z, n: count, nestId: front.id, invasionSeat: seat });
}
