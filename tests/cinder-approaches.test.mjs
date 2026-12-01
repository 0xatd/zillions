import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { cinderApproachPlan, cinderRavineLight } from '../src/cinder-approach-plan.js';
import { LEVELS } from '../src/config.js';
import { onRampart } from '../src/prop-placement.js';
import { TerrainField } from '../src/terrain.js';

const THREE = await import('three');
const { buildCinderApproaches } = await import('../src/cinder-approaches-art.js');

const makeMap = level => new TerrainField(level.seed, level.theme, level);

test('the Cinder road props stand outside the generated approaches and fort footprints', () => {
  const map = makeMap(LEVELS[2]);
  const tiles = map.tiles.slice();
  const roads = structuredClone(map.roadPaths);
  const outposts = structuredClone(map.outpostSpots);
  const plan = cinderApproachPlan(map);

  assert.equal(plan.wrecks.length, 2);
  assert.ok(plan.conduit);
  const [west, east] = map.roadPaths;
  assert.deepEqual(west.site, [92, 128]);
  assert.deepEqual(east.site, [92, 128]);
  for (const [objects, route] of [[plan.wrecks, west], [[plan.conduit], east]]) {
    for (const {x, z, radius} of objects) {
      const roadDist = Math.min(...route.pts.map(([px, pz]) => Math.hypot(x - px - 0.5, z - pz - 0.5)));
      assert.ok(roadDist >= radius + 1.5 && roadDist < 8);
      assert.ok(!onRampart(map, x, z, radius));
      assert.ok(outposts.every(p => Math.hypot(x - p.x, z - p.z) >= radius + 8));
    }
  }

  assert.equal(plan.tracks.length, 2);
  assert.ok(plan.tracks.every(track => track.points.length >= 10));
  for (const [index, track] of plan.tracks.entries()) {
    const points = new Set(map.roadPaths[index].pts.map(p => p.join(',')));
    assert.ok(track.points.every(([x, z]) => map.isWalkable(x, z) && points.has(`${x},${z}`)));
  }

  assert.deepEqual(cinderApproachPlan(map), plan);
  assert.deepEqual(map.roadPaths, roads);
  assert.deepEqual(map.outpostSpots, outposts);
  assert.deepEqual(map.tiles, tiles);
});

test('the Cinder presentation is scoped to its authored map and local ravine', () => {
  for (const [index, level] of LEVELS.entries()) {
    if (index !== 2) assert.equal(cinderApproachPlan(makeMap(level)), null);
  }
  const level = LEVELS[2];
  assert.equal(cinderApproachPlan(makeMap({ ...level, seed: level.seed + 1 })), null);
  assert.deepEqual(cinderRavineLight(92, 128), { shade: 0, warmth: 0 });
  assert.equal(cinderRavineLight(133, 120).shade, 1);
  assert.equal(cinderRavineLight(121, 122).warmth, 1);
});

test('Cinder scenery leaves ground-order raycasts to the terrain', () => {
  const map = makeMap(LEVELS[2]);
  const scenery = buildCinderApproaches(map);
  const { x, z } = cinderApproachPlan(map).wrecks[0];
  scenery.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 80, z), new THREE.Vector3(0, -1, 0));
  assert.ok(scenery.getObjectByName('cinder-west-hauler-wrecks').children.length);
  assert.deepEqual(ray.intersectObject(scenery, true), []);
});
