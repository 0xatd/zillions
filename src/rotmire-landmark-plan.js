import { TILE } from './config.js';
import { propClear } from './prop-placement.js';

const ROTMIRE_SEED = 20202;
const WAYMEET = { x: 108, z: 72 };

export function isRotmireLandmarkMap(map) {
  return map.seed === ROTMIRE_SEED && map.terrainKind === 'fen' && map.size === 200;
}

function routeDistance(bridge) {
  return Math.hypot((bridge.x0 + bridge.x1) / 2 - WAYMEET.x, (bridge.z0 + bridge.z1) / 2 - WAYMEET.z);
}

function resourceShoulder(map, region, kind, x, z, yaw) {
  if (!map.nodeSpots.some(node => node.kind === kind && node.x === region.x && node.z === region.z)) return null;
  const radius = 2.35;
  if (!map.isWalkable(Math.floor(x), Math.floor(z))) return null;
  return propClear(map, x, z, { radius, tol: 0.42 }) ? { x, z, yaw, radius } : null;
}

export function rotmireLandmarkPlan(map) {
  if (!isRotmireLandmarkMap(map)) return null;
  const bridge = map.bridges?.reduce((best, span) => !best || routeDistance(span) < routeDistance(best) ? span : best, null);
  return {
    bridge,
    quarry: resourceShoulder(map, { x: 100, z: 43 }, 'quarry', 105.5, 42.5, 0.34),
    seam: resourceShoulder(map, { x: 79, z: 34 }, 'ore', 82.5, 29.5, -0.51),
  };
}

const edges = [[0, 1], [1, 2], [2, 3], [3, 0]];
const cell = [[0, 0], [1, 0], [1, 1], [0, 1]];

// Trace the actual wet tiles near Waymeet's northern supply route. Interpolate
// between tile centers so the appearance follows the rounded banks. Return a
// water-side normal per endpoint for a soft band under the water surface.
export function rotmireShoreSegments(map) {
  if (!isRotmireLandmarkMap(map)) return [];
  const segments = [];
  for (let z = 20; z < 89; z++) {
    for (let x = 64; x < 137; x++) {
      const wet = cell.map(([dx, dz]) => map.tileAt(x + dx, z + dz) === TILE.WATER);
      const crossings = edges.map(([a, b]) => {
        if (wet[a] === wet[b]) return null;
        const [aX, aZ] = cell[a], [bX, bZ] = cell[b];
        const side = wet[a] ? -1 : 1;
        return {
          x: x + 0.5 + (aX + bX) / 2, z: z + 0.5 + (aZ + bZ) / 2,
          nx: (bX - aX) * side, nz: (bZ - aZ) * side,
        };
      });
      const hits = crossings.filter(Boolean);
      if (hits.length === 2) segments.push(hits);
      if (hits.length === 4) {
        // Saddle corner: wrap each wet tile separately and keep the dry gap.
        for (let i = 0; i < wet.length; i++) {
          if (wet[i]) segments.push([crossings[i], crossings[(i + 3) % 4]]);
        }
      }
    }
  }
  return segments;
}
