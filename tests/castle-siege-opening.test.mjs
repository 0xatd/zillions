import assert from 'node:assert/strict';
import test from 'node:test';
import { CASTLE_FLAGSHIP_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';

const level = levelById(CASTLE_FLAGSHIP_ID);
const map = new TerrainField(level.seed, level.theme, level);
const forecast = game => game.upcomingSiege().map(({ nest, seconds }) => [nest.id, seconds]);

for (const [referenceId, nearest] of [
  ['played-SW', [6, 8]], ['played-SE', [9, 11]], ['P01', [0, 1]],
]) {
  test(`solo ${referenceId} warns of two local fronts and keeps the warning on reload`, () => {
    const site = map.sites.findIndex(point => point.referenceId === referenceId);
    const game = new Game(map, 'normal', 'sniper', null, level.id, 'campaign', { rngSeed: 148 });
    game.foundCity(site);
    assert.equal(game.ironRain.prep, 80);
    assert.deepEqual(forecast(game), nearest.map(id => [id, 110]));
    const restored = new Game(map, 'normal', 'sniper', game.snapshot(), level.id, 'campaign');
    assert.deepEqual(forecast(restored), forecast(game));
    assert.deepEqual(restored.nests.map(nest => nest.musterT), game.nests.map(nest => nest.musterT));
  });
}

test('the first two Long Siege musters reach the southeast Keep along real terrain', () => {
  const site = map.sites.findIndex(point => point.referenceId === 'played-SE');
  const game = new Game(map, 'normal', 'sniper', null, level.id, 'campaign', {
    rngSeed: 148, builderOpening: true,
  });
  game.foundCity(site);
  const launches = [];
  const contacts = new Set();
  const { cx, cz } = game.hq;
  for (let tick = 0; tick < 150 / SIM_DT; tick++) {
    game.update(SIM_DT);
    launches.push(...game.events.filter(event => event.type === 'hivemuster'));
    game.events.length = 0;
    for (const raider of game.zombies) {
      if (raider.wave && !raider.dead && Math.hypot(raider.x - cx, raider.z - cz) < 24) {
        contacts.add(raider.id);
      }
    }
  }
  assert.deepEqual(launches.slice(0, 2).map(event => [event.x, event.z, event.n]),
    [9, 11].map(id => [game.nests[id].x, game.nests[id].z, 3]));
  assert.ok(contacts.size >= 3, `${contacts.size} raiders reached the Keep approaches`);
});

test('Battle or Ally retains each authored source’s original muster schedule', () => {
  const game = new Game(map, 'normal', ['sniper', 'scott'], null, level.id, 'battle-or-ally');
  assert.deepEqual(game.nests.map(nest => nest.musterT), game.nests.map(nest => 30 + nest.id * 28));
  assert.equal(game.ironRain, null);
  for (const [seat, referenceId] of ['played-SW', 'played-SE'].entries()) {
    Object.assign(game.heroes[seat], map.sites.find(site => site.referenceId === referenceId));
  }
  for (let tick = 0; tick < 455; tick++) game.update(SIM_DT);
  assert.ok(game.hqFor(0));
  assert.ok(game.hqFor(1));
  for (const nest of game.nests) {
    assert.ok(Math.abs(nest.musterT - game.nests[0].musterT - nest.id * 28) < 1e-8);
  }
});

test('Long Siege restores the timers of a previously founded save', () => {
  const site = map.sites.findIndex(point => point.referenceId === 'played-SW');
  const game = new Game(map, 'normal', 'sniper', null, level.id, 'campaign');
  game.foundCity(site);
  const snapshot = game.snapshot();
  for (const [id, nest] of snapshot.nests.entries()) nest[2] = 30 + id * 28;
  const restored = new Game(map, 'normal', 'sniper', snapshot, level.id, 'campaign');
  assert.deepEqual(forecast(restored), [[0, 110]]);
});

test('preparing fixed lane fields preserves the exact founded graph', async () => {
  const site = map.sites.findIndex(point => point.referenceId === 'played-SW');
  const cold = new Game(map, 'normal', 'sniper', null, level.id, 'campaign', { rngSeed: 148 });
  const prepared = new Game(map, 'normal', 'sniper', null, level.id, 'campaign', { rngSeed: 148 });
  let yields = 0;
  await prepared.primeFoundingRoutes(async () => { yields++; });
  assert.equal(yields, prepared.nodes.length + prepared.nests.length);
  cold.foundCity(site);
  prepared.foundCity(site);
  assert.deepEqual(prepared.laneGraph, cold.laneGraph);
  assert.deepEqual(forecast(prepared), forecast(cold));
});
