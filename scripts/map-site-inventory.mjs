import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { CASTLE_FLAGSHIP_ID, CUSTOM_LEVELS, LABYRINTH_LEVELS, LEVELS, enableLocalCastleTrial, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { castleClaimNotes } from '../src/castle-claim.js';
import { castleChoiceCue, castleSiteStrategy } from '../src/castle-site-strategy.js';

const steps = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const directions = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];
const bearing = (x, z) => directions[(Math.round(Math.atan2(z, x) * 4 / Math.PI) + 8) % 8];

export function finiteMapFixtures({ local = false } = {}) {
  if (local) enableLocalCastleTrial();
  return [
    { level: CASTLE_FLAGSHIP_ID, mode: 'campaign', custom: true },
    ...LEVELS.map(({ id }) => ({ level: id, mode: 'campaign', custom: true })),
    ...CUSTOM_LEVELS.filter(level => level.laneTest || (local && !level.castleFlagship))
      .map(({ id, laneTest }) => ({ level: id, mode: 'campaign', custom: true, ...(laneTest ? {} : { local: true }) })),
    { level: 1, mode: 'survival', custom: true },
    ...LABYRINTH_LEVELS.map(({ id }) => ({ level: id, mode: 'labyrinth', custom: true })),
  ];
}

function terrainRoutes(map, [x, z]) {
  const size = map.size;
  const distance = new Int32Array(size * size).fill(-1);
  const previous = new Int32Array(distance.length).fill(-1);
  const queue = new Int32Array(distance.length);
  if (!map.isWalkable(x, z)) return { distance, previous };
  const start = map.idx(x, z);
  let count = 1;
  queue[0] = start;
  distance[start] = 0;
  for (let head = 0; head < count; head++) {
    const index = queue[head], x = index % size, z = Math.floor(index / size);
    for (const [dx, dz] of steps) {
      const nx = x + dx, nz = z + dz;
      if (!map.isWalkable(nx, nz)) continue;
      const next = map.idx(nx, nz);
      if (distance[next] >= 0) continue;
      distance[next] = distance[index] + 1;
      previous[next] = index;
      queue[count++] = next;
    }
  }
  return { distance, previous };
}

function walkway(map, previous, end) {
  const path = [];
  for (let index = end; index >= 0; index = previous[index]) {
    path.push([index % map.size, Math.floor(index / map.size)]);
  }
  return path.reverse().filter((_, index) => index % 12 === 0 || index === path.length - 1);
}

function siteDetails(map, game, site, index) {
  const id = site.referenceId || `site-${index + 1}`;
  const plots = game._sitePlots(index, game.level.laneDuel ? index : 0);
  const keep = plots.find(({ kind }) => kind === 'hq');
  const exits = plots.filter(({ gate }) => Array.isArray(gate)).map(({ name, gate, arch }) => ({
    name, at: gate, walkable: game.map.isWalkable(...gate), ...(arch?.length ? { footprint: arch } : {}),
  }));
  const route = game.level.castleFlagship ? castleSiteStrategy(map, site) : null;
  const lane = game.level.laneTest && (index === 0 ? {
    approach: 'Approach from the east through the level lane between north and south crags.',
    landmark: 'West Keep round apron, masonry guard tower north of the lane and militia camp south of it.',
  } : {
    approach: 'Approach from the west through the same crag-lined lane.',
    landmark: 'Mirrored East Keep round apron behind its tower and militia camp.',
  });
  const x = Math.floor(site.x), z = Math.floor(site.z);
  const apron = [[x, z + 3], [x, z], [x, z - 3]]
    .find(([x, z]) => map.isWalkable(x, z));
  return {
    id, index, name: site.name ?? id, displayName: (game.level.castleFlagship && castleClaimNotes[id]?.[0]) || site.name || id, center: [site.x, site.z], apron: apron ?? null,
    keep: keep ? [keep.cx, keep.cz] : null, plan: keep?.plan?.label ?? null,
    workshops: plots.filter(plot => plot.kind === 'workshop').map(plot => ({
      name: plot.name ?? 'Workshop', at: [plot.cx, plot.cz], size: plot.size,
    })),
    definingFeature: lane?.landmark ?? site.hint ?? null,
    ...(lane ? { claimFlag: false, prebuilt: true, routeNote: lane.approach } : {}),
    gates: exits,
    ...(route ? { approaches: { primary: route.primary, secondary: route.secondary, terrain: route.type, nearbyBuildableTiles: route.room },
      routeNote: castleChoiceCue(map, site).text } : {}),
  };
}

export function inventoryMap(row) {
  const level = levelById(row.level);
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  const createGame = field => new Game(field, 'normal', 'scott', null, level.id, row.mode, { rngSeed: 2564382, builderOpening: true });
  const game = createGame(map);
  const descriptor = { ...row, name: row.mode === 'survival' ? 'Endless Siege' : level.name, seed: level.seed, size: map.size, landform: map.terrainKind, plan: level.theme.city };
  if (row.mode === 'labyrinth') {
    const hero = game.heroes[0];
    return { ...descriptor, noBase: true, entry: [hero.x, hero.z], sites: [] };
  }
  // Founding plans cut roads and grade plots on procedural terrain. Separate
  // plan previews from each other and retain the untouched field for routes.
  const sites = map.sites.map((site, index) => {
    const planGame = map.referenceStudy || level.laneTest ? game
      : createGame(new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests }));
    return siteDetails(map, planGame, site, index);
  });
  for (const site of sites) {
    if (!site.apron) continue;
    const { distance, previous } = terrainRoutes(map, site.apron);
    for (const gate of site.gates) {
      const steps = gate.walkable ? distance[map.idx(...gate.at)] : -1;
      gate.stepsFromApron = steps >= 0 ? steps : null;
    }
    const primary = site.approaches?.primary;
    if (primary) {
      const fromPrimary = terrainRoutes(map, [primary.x, primary.z]);
      const gates = site.gates.filter(gate => gate.stepsFromApron != null)
        .map(gate => ({ gate, end: map.idx(...gate.at) }))
        .filter(({ end }) => fromPrimary.distance[end] >= 0)
        .sort((a, b) => fromPrimary.distance[a.end] - fromPrimary.distance[b.end]);
      if (gates.length) {
        const { gate, end } = gates[0];
        let outside = end;
        for (let i = 0; i < 3 && fromPrimary.previous[outside] >= 0; i++) outside = fromPrimary.previous[outside];
        site.cameraApproach = {
          gate: gate.name, gateAt: gate.at,
          at: [outside % map.size, Math.floor(outside / map.size)],
          stepsFromPrimary: fromPrimary.distance[end],
        };
      }
    }
    site.neighbors = sites.filter(other => other !== site && other.apron).map(other => {
      const to = map.idx(...other.apron), steps = distance[to];
      return { id: other.id, steps, bearing: bearing(other.center[0] - site.center[0], other.center[1] - site.center[1]), to };
    }).filter(({ steps }) => steps >= 0).sort((a, b) => a.steps - b.steps)
      .slice(0, 3).map(({ to, ...neighbor }) => ({ ...neighbor, routeSamples: walkway(map, previous, to) }));
    site.unreachable = sites.filter(other => other !== site && (!other.apron || distance[map.idx(...other.apron)] < 0))
      .map(({ id }) => id);
  }
  return {
    ...descriptor, sites,
    ...(level.laneTest && !level.laneDuel ? {
      objectives: map.nestSpots.map(tile => ({
        id: 'east-outpost', name: 'East Outpost', tile, center: tile.map(value => value + 0.5), controllable: false,
      })),
    } : {}),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const maps = finiteMapFixtures({ local: true }).map(inventoryMap);
  const output = JSON.stringify({ routeMethod: 'Four-direction static terrain, from walkable aprons. No buildings or runtime units obstruct these routes.', maps }, null, 2) + '\n';
  if (process.env.QA_OUTPUT) await writeFile(process.env.QA_OUTPUT, output);
  else process.stdout.write(output);
}
