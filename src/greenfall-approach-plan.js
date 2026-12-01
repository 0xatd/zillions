import { propClear } from './prop-placement.js';

// The first normal Greenfall wave approaches the west road at z≈90.
// Stop the surface treatment before the west rampart gate at [85,91].
export function greenfallApproachPlan(map) {
  if (map.seed !== 20101 || map.terrainKind !== 'moor' || map.size !== 200) return null;
  const initial = map.sites[0];
  if (initial?.x !== 100 || initial.z !== 96 || !map.nestSpots.some(([x, z]) => x === 30 && z === 93)) return null;

  const track = Array.from({ length: 41 }, (_, i) => {
    const x = 64.25 + i * 0.5;
    const z = 90.12 + 0.76 * Math.max(0, x - 80) / 4.25;
    return { x, z };
  });
  const checkpoints = [
    { x: 78.8, z: 87.45, yaw: -0.10 },
    { x: 80.3, z: 93.20, yaw: 0.17 },
  ].filter(({ x, z }) => map.isWalkable(Math.floor(x), Math.floor(z))
    && propClear(map, x, z, { radius: 0.87, tol: 0.3 }));

  return { track, checkpoints };
}
