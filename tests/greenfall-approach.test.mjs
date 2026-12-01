import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { greenfallApproachPlan } from '../src/greenfall-approach-plan.js';
import { TerrainField } from '../src/terrain.js';

test('Greenfall trail skirts the actual first Normal wave and ends at the west gate approach', () => {
  const level = LEVELS[0];
  const map = new TerrainField(level.seed, level.theme, level);
  const game = new Game(map, 'normal', 'scott', null, 1, 'campaign', { rngSeed: 43 });
  game.foundCity(0, 0);
  const siteSnapshot = JSON.stringify(game.snapshot());
  const tiles = map.tiles.slice();
  const art = greenfallApproachPlan(map);
  assert.equal(art.checkpoints.length, 2);
  assert.ok(art.track.every(({ x, z }) => map.isWalkable(Math.floor(x), Math.floor(z))));
  assert.deepEqual(map.tiles, tiles);
  assert.equal(JSON.stringify(game.snapshot()), siteSnapshot);

  const gate = game.plots.find(plot => plot.role === 'rampart' && plot.gate?.[0] === 85 && plot.gate[1] === 91);
  assert.ok(gate);
  const end = art.track.at(-1);
  assert.ok(end.x < gate.gate[0] && Math.hypot(end.x - gate.gate[0], end.z - gate.gate[1]) < 2);
  assert.deepEqual([game.nests[game.firstSiege.nestId].x, game.nests[game.firstSiege.nestId].z], [30.5, 93.5]);
  const firstTower = game.plots.find(plot => plot.kind === 'tower' && plot.cx === 87 && plot.cz === 90);
  assert.ok(game.firstSiegePlotActionable(firstTower));
  game.exec({ t: 'raise', id: firstTower.id, p: 0 });

  const crossings = new Map();
  for (let step = 0; step < 80 / SIM_DT; step++) {
    game.update(SIM_DT);
    for (const zombie of game.zombies) {
      if (zombie.x < 77 || zombie.x > 77.6 || !game.firstSiege.waveIds.includes(zombie.id)) continue;
      crossings.set(zombie.id, zombie.z);
    }
    if (crossings.size >= 12) break;
  }
  const center = art.track.find(p => p.x === 77.25).z;
  assert.ok(crossings.size >= 12, 'the live wave reached the painted corridor');
  assert.ok([...crossings.values()].every(z => Math.abs(z - center) < 1.35));
});

test('Greenfall scenery lets movement and plot picks reach the original ground', async () => {
  await import('../scripts/resolve-three.mjs');
  const { Raycaster, Vector3 } = await import('three');
  const { GameMap } = await import('../src/map.js');
  const level = LEVELS[0];
  const map = new GameMap(level.seed, level.theme, level);
  const terrain = map.buildTerrain();
  terrain.updateMatrixWorld(true);
  const scenery = terrain.getObjectByName('greenfall-first-wave-approach');
  const art = greenfallApproachPlan(map);
  for (const { x, z } of [...art.checkpoints, art.track[24]]) {
    const ray = new Raycaster(new Vector3(x + 0.25, 10, z), new Vector3(-0.025, -1, 0).normalize());
    assert.deepEqual(ray.intersectObject(scenery, true), []);
    assert.equal(ray.intersectObject(terrain, true)[0]?.object.name, 'terrain');
  }
  const other = LEVELS[1];
  assert.equal(greenfallApproachPlan(new TerrainField(other.seed, other.theme, other)), null);
});
