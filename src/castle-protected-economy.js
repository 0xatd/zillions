import { PLOT_KINDS } from './config.js';

const ECONOMY = new Set(['farm', 'house', 'mill', 'mine']);
// These sites have deliberately exposed mining and milling approaches.
const OUTER_SPURS = new Set(['P02', 'P18', 'P21', 'P23', 'P27', 'defended-west-cove']);
const LOCAL_RADIUS = 24;
const ADJACENT = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function footprint(plot) {
  if (plot.tiles) return plot.tiles;
  return Array.from({ length: plot.size ** 2 }, (_, index) => [
    plot.x + index % plot.size, plot.z + Math.floor(index / plot.size),
  ]);
}

function flood(map, site, seeds, blocked) {
  const seen = new Set();
  const queue = [...seeds];
  for (let next = 0; next < queue.length; next++) {
    const [x, z] = queue[next];
    if (Math.max(Math.abs(x - site.x), Math.abs(z - site.z)) > LOCAL_RADIUS || !map.isWalkable(x, z)) continue;
    const key = map.idx(x, z);
    if (seen.has(key) || blocked.has(key)) continue;
    seen.add(key);
    for (const [dx, dz] of ADJACENT) queue.push([x + dx, z + dz]);
  }
  return seen;
}

function apron(map, plot) {
  const keys = [];
  for (let step = 0; step < plot.size; step++) {
    for (const [x, z] of [[plot.x - 1, plot.z + step], [plot.x + plot.size, plot.z + step],
      [plot.x + step, plot.z - 1], [plot.x + step, plot.z + plot.size]]) {
      if (map.isWalkable(x, z)) keys.push(map.idx(x, z));
    }
  }
  return keys;
}

export function castleEconomyCoverage(map, site, plots) {
  const walls = plots.filter(plot => plot.kind === 'wall' && plot.role !== 'outer');
  const blocked = new Set(walls.flatMap(footprint).map(([x, z]) => map.idx(x, z)));
  const inside = flood(map, site, [[site.x, site.z]], blocked);
  const towers = plots.filter(plot => plot.kind === 'tower');
  const range = PLOT_KINDS.tower.tiers[0].range;
  const covered = plot => towers.some(tower => Math.hypot(tower.cx - plot.cx, tower.cz - plot.cz) <= range);
  const sheltered = plot => footprint(plot).every(([x, z]) => inside.has(map.idx(x, z)));
  return { inside, covered, sheltered };
}

// Preserve hand-authored economy and annexes. Repack ordinary plots onto the
// sheltered side of the existing walls, without paving, raising or cutting
// through the registered reference terrain.
export function protectCastleEconomy(map, site, plots, original, distance = Math.hypot) {
  if (!plots.some(plot => plot.kind === 'wall')) return plots;
  const { covered, sheltered } = castleEconomyCoverage(map, site, plots);
  const keep = plots.find(plot => plot.kind === 'hq');
  const protectedStreets = new Set();
  for (const segment of keep.plan?.streets || []) {
    for (const [cx, cz] of segment) {
      const x = Math.floor(cx), z = Math.floor(cz);
      protectedStreets.add(map.idx(x, z));
    }
  }
  const boarding = [];
  for (const plot of plots) {
    for (const [x, z, dx, dz] of plot.wallWalk || []) {
      const entry = map.idx(x + dx, z + dz);
      boarding.push(entry);
      protectedStreets.add(entry);
    }
  }
  const economy = plots.filter(plot => ECONOMY.has(plot.kind));
  const safe = plot => covered(plot) && sheltered(plot);
  const goal = Math.ceil(economy.length * .75);
  let secure = economy.filter(safe).length;
  if (secure >= goal) return plots;
  const moves = economy.filter(plot => !safe(plot) && original.get(plot.id) === placement(plot)
    && !(OUTER_SPURS.has(site.referenceId) && (plot.kind === 'mine' || plot.kind === 'mill')))
    .sort((a, b) => Number(a.kind === 'house') - Number(b.kind === 'house') || a.id - b.id);
  const seeds = apron(map, keep).map(index => [index % map.size, Math.floor(index / map.size)]);
  const allAccess = block => flood(map, site, seeds, block);
  const occupation = new Set(), blocked = new Set();
  for (const plot of plots) {
    const arch = new Set((plot.arch || []).map(([x, z]) => map.idx(x, z)));
    for (const [x, z] of footprint(plot)) {
      const key = map.idx(x, z);
      occupation.add(key);
      if (!arch.has(key)) blocked.add(key);
    }
  }
  const important = plots.filter(plot => plot.kind !== 'wall' && plot !== keep)
    .map(plot => [plot, apron(map, plot)]);
  const gateApproaches = plots.filter(plot => plot.gate).map(plot => plot.gate);

  for (const plot of moves) {
    const oldTiles = footprint(plot).map(([x, z]) => map.idx(x, z));
    const before = allAccess(blocked);
    const reachable = important.filter(([other, keys]) => other !== plot && keys.some(key => before.has(key)));
    for (const key of oldTiles) {
      occupation.delete(key);
      blocked.delete(key);
    }
    const candidates = [];
    for (let z = site.z - LOCAL_RADIUS; z <= site.z + LOCAL_RADIUS; z++) {
      for (let x = site.x - LOCAL_RADIUS; x <= site.x + LOCAL_RADIUS; x++) {
        const candidate = { ...plot, x, z, cx: x + plot.size / 2, cz: z + plot.size / 2 };
        if (!safe(candidate)) continue;
        const cells = footprint(candidate);
        if (cells.some(([tx, tz]) => !map.isBuildable(tx, tz) || occupation.has(map.idx(tx, tz))
          || protectedStreets.has(map.idx(tx, tz)) || gateApproaches.some(([gx, gz]) => Math.hypot(tx - gx, tz - gz) < 2))) continue;
        const cost = distance(x - plot.x, z - plot.z);
        candidates.push({ candidate, cells, cost });
      }
    }
    candidates.sort((a, b) => a.cost - b.cost || a.candidate.z - b.candidate.z || a.candidate.x - b.candidate.x);
    let moved = false;
    for (const { candidate, cells } of candidates) {
      const keys = cells.map(([x, z]) => map.idx(x, z));
      for (const key of keys) blocked.add(key);
      const after = allAccess(blocked);
      if (apron(map, candidate).some(key => after.has(key))
        && reachable.every(([, tiles]) => tiles.some(key => after.has(key)))
        && boarding.every(key => !before.has(key) || after.has(key))
        && gateApproaches.every(([x, z]) => !before.has(map.idx(x, z)) || after.has(map.idx(x, z)))) {
        Object.assign(plot, { x: candidate.x, z: candidate.z, cx: candidate.cx, cz: candidate.cz });
        for (const key of keys) occupation.add(key);
        const access = important.find(([p]) => p === plot);
        access[1] = apron(map, candidate);
        secure++;
        moved = true;
        break;
      }
      for (const key of keys) blocked.delete(key);
    }
    if (!moved) {
      for (const key of oldTiles) {
        occupation.add(key);
        blocked.add(key);
      }
    }
    if (secure >= goal) break;
  }
  return plots;
}

export function placement(plot) {
  return `${plot.kind}:${plot.x},${plot.z}`;
}
