import test from 'node:test';
import assert from 'node:assert/strict';
import { customMapCatalog } from '../src/custom-map-catalog.js';
import { levelById, SIM_DT } from '../src/config.js';
import { LANE_TEST_ID } from '../src/lane-test.js';
import { Game } from '../src/game.js';
import { stateHash } from '../src/lockstep-hash.js';
import { TerrainField } from '../src/terrain.js';

const level = levelById(LANE_TEST_ID);
function start(snapshot = null) {
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  return new Game(map, 'normal', 'sniper', snapshot, level.id);
}

test('Twin Outposts is selectable as solo practice and starts with two built outposts', () => {
  const entry = customMapCatalog().find(map => map.level === LANE_TEST_ID);
  assert.equal(entry.supportsSolo, true);
  assert.equal(entry.supportsHosting, false);
  const game = start();
  assert.equal(game.phase, 'live');
  assert.ok(game.hq.alive);
  assert.equal(game.plots.find(plot => plot.kind === 'hq').tier, 1);
  assert.equal(game.upcomingSiege()[0].seconds, 1);
  assert.equal(game.nests[0].name, 'East Outpost');
  assert.equal(game.stance, 'attack');
  assert.equal(game.units.filter(unit => !unit.hero).length, 2);
});

test('both waves reach combat quickly and a paid troop upgrade survives restore', () => {
  const game = start();
  const camp = game.plots.find(plot => plot.kind === 'camp_militia');
  let contacted = false;
  for (let i = 0; i < 20 / SIM_DT; i++) {
    game.update(SIM_DT);
    contacted ||= game.units.some(unit => !unit.hero && unit.target && unit.x > 18 && unit.x < 34);
  }
  assert.equal(contacted, true);
  const before = game.gold;
  game.exec({ t: 'raise', p: 0, id: camp.id });
  assert.ok(game.gold < before);
  for (let i = 0; i < 8 / SIM_DT; i++) game.update(SIM_DT);
  assert.equal(camp.tier, 2);
  const restored = start(game.snapshot());
  assert.equal(restored.nests[0].name, 'East Outpost');
  assert.equal(stateHash(restored), stateHash(game));
  for (let i = 0; i < 3 / SIM_DT; i++) {
    game.update(SIM_DT);
    restored.update(SIM_DT);
  }
  assert.equal(stateHash(restored), stateHash(game));
  game._damageNest(game.nests[0], 99999);
  game.update(SIM_DT);
  assert.equal(game.won, true);
  assert.equal(game.boss, null);
});
