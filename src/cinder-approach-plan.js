import { TILE } from './config.js';
import { propClear } from './prop-placement.js';

const CINDER_SEED = 20303;
const WEST = [30, 114];
const EAST = [171, 129];
const KEEP = [92, 128];

export function isCinderApproachMap(map) {
  return map.seed === CINDER_SEED && map.terrainKind === 'wastes' && map.theme?.liquid === 'lava';
}

const at = ([x, z], [px, pz]) => x === px && z === pz;

function findRoad(map, nest) {
  return map.roadPaths.find(road => at(road.nest, nest) && at(road.site, KEEP))?.pts || [];
}

function selectVerge(map, road, point) {
  const { x, z, radius } = point;
  // Reserve the whole silhouette outside the original centerline, road bed,
  // rampart and cliff cuts. Failed placements leave the environment alone.
  if (road.some(([px, pz]) => Math.hypot(x - px - 0.5, z - pz - 0.5) < radius + 1.5)) return false;
  if (map.outpostSpots.some(s => Math.hypot(x - s.x, z - s.z) < radius + 8)) return false;
  if (map.tileAt(Math.floor(x), Math.floor(z)) === TILE.PATH) return false;
  return propClear(map, x, z, { radius, tol: 0.5 });
}

export function cinderApproachPlan(map) {
  if (!isCinderApproachMap(map)) return null;
  const west = findRoad(map, WEST);
  const east = findRoad(map, EAST);
  const wrecks = [
    { x: 66.5, z: 116.5, yaw: 1.29, radius: 2.45 },
    { x: 71.5, z: 127.5, yaw: -1.92, radius: 2.45 },
  ].filter(point => west.length && selectVerge(map, west, point));
  const conduit = { x: 119.5, z: 122.5, yaw: Math.PI / 2, radius: 3.35 };
  return {
    wrecks,
    conduit: east.length && selectVerge(map, east, conduit) ? conduit : null,
    tracks: [
      { color: 0xa48b72, points: west.filter(([x]) => x >= 60 && x <= 75) },
      { color: 0xa38d74, points: east.filter(([x]) => x >= 111 && x <= 133) },
    ],
  };
}

// Warm mineral faces and cooler cuts distinguish the ravine from the
// quieter lane. This is a baked color weight, so it costs no scene lights.
export function cinderRavineLight(x, z) {
  const shade = Math.max(0, 1 - Math.hypot((x - 133) / 15, (z - 120) / 17));
  const warmth = Math.max(0, 1 - Math.hypot((x - 121) / 9, (z - 122) / 8));
  return { shade, warmth };
}
