import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, TILE } from '../src/config.js';
import { Game } from '../src/game.js';
import { nodeRoute, routeWaypoints } from '../src/lanes.js';
import { rotmireLandmarkPlan, rotmireShoreSegments } from '../src/rotmire-landmark-plan.js';
import { TerrainField } from '../src/terrain.js';

const createMap = level => new TerrainField(level.seed, level.theme, level);

test('Rotmire landmarks mark the actual Waymeet ford and leave both opening routes open', () => {
  const map = createMap(LEVELS[1]);
  const game = new Game(map, 'normal', 'scott', null, 2, 'campaign');
  game.foundCity(0, 0);
  const before = JSON.stringify(game.snapshot());
  const tiles = map.tiles.slice();
  const art = rotmireLandmarkPlan(map);
  const [quarry, seam] = game.rotmireOpenings().map(({ node }) => node);
  assert.equal(quarry.name, 'The Quarry');
  assert.equal(seam.name, 'Gilt Seam');

  const center = [(art.bridge.x0 + art.bridge.x1) / 2, (art.bridge.z0 + art.bridge.z1) / 2];
  assert.ok(Math.hypot(center[0] - 99, center[1] - 51.5) <= 0.3);
  for (const [resource, prop] of [[quarry, art.quarry], [seam, art.seam]]) {
    assert.ok(prop);
    const route = routeWaypoints(game.laneGraph, nodeRoute(game.laneGraph, game.cityGi, resource.gi));
    const nearBridge = route.some(([x, z]) => Math.hypot(x - center[0], z - center[1]) < art.bridge.hw);
    const closest = Math.min(...route.map(([x, z]) => Math.hypot(prop.x - x, prop.z - z)));
    assert.ok(nearBridge && closest > prop.radius + 1.4);
    assert.ok(Math.hypot(resource.x - prop.x, resource.z - prop.z) < 6);
  }
  assert.deepEqual(map.tiles, tiles);
  assert.equal(JSON.stringify(game.snapshot()), before);
});

test('shoreline strokes trace the wet edge and stay scoped to Rotmire', () => {
  const map = createMap(LEVELS[1]);
  const shores = rotmireShoreSegments(map);
  assert.ok(shores.length >= 250);
  for (const segment of shores) {
    for (const { x, z, nx, nz } of segment) {
      assert.equal(map.tileAt(Math.floor(x + nx * 0.25), Math.floor(z + nz * 0.25)), TILE.WATER);
      assert.notEqual(map.tileAt(Math.floor(x - nx * 0.25), Math.floor(z - nz * 0.25)), TILE.WATER);
    }
  }
  for (const level of LEVELS.filter(level => level.id !== 2)) {
    const other = createMap(level);
    assert.equal(rotmireLandmarkPlan(other), null);
    assert.deepEqual(rotmireShoreSegments(other), []);
  }
});

test('Rotmire decorations allow ground orders through to the original terrain', async () => {
  await import('../scripts/resolve-three.mjs');
  const { Raycaster, Vector3 } = await import('three');
  const { GameMap } = await import('../src/map.js');
  const level = LEVELS[1];
  const map = new GameMap(level.seed, level.theme, level);
  const terrain = map.buildTerrain();
  terrain.updateMatrixWorld(true);
  const scenery = terrain.getObjectByName('rotmire-landmarks');
  const { quarry, seam } = rotmireLandmarkPlan(map);
  for (const { x, z } of [quarry, seam]) {
    const ray = new Raycaster(new Vector3(x + 0.3, 8, z), new Vector3(-0.04, -1, 0).normalize());
    assert.deepEqual(ray.intersectObject(scenery, true), []);
    assert.equal(ray.intersectObject(terrain, true)[0]?.object.name, 'terrain');
  }
});
