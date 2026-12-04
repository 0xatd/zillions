import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { levelById } from '../src/config.js';
import { pickBuilderPlan } from '../src/builder-planner.js';
import { builderCandidates, updateBuilders } from '../src/builders.js';

test('a house upgrade is chosen when it pays back sooner than a new building', () => {
  const period = 40;
  const pick = pickBuilderPlan([
    { id: 1, kind: 'house', category: 'economy', mode: 'build', tier: 0, cost: 40, incomeDelta: 2, name: 'Cottage' },
    { id: 2, kind: 'house', category: 'economy', mode: 'upgrade', tier: 1, cost: 10, incomeDelta: 5, name: 'House' },
  ], { period, waveSeconds: period });
  assert.equal(pick.id, 2);
  assert.equal(pick.reason, 'Upgrading House: pays back in 2 waves');
  assert.ok(pick.score > pickBuilderPlan([
    { id: 1, kind: 'house', category: 'economy', mode: 'build', tier: 0, cost: 40, incomeDelta: 2, name: 'Cottage' },
  ], { period, waveSeconds: period }).score);
});

test('builders never choose a plot outside the approved area', () => {
  const level = levelById(5);
  const game = new Game(new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests }), 'normal', 'scott', null, 5);
  game.foundCity(0, 0);
  game.gold = 400;
  game.zombies = [];
  const houses = game.plots.filter(plot => plot.kind === 'house');
  assert.ok(houses.length >= 2);
  const [allowed, blocked] = houses;
  game.exec({ t: 'builderZone', ids: game.plots.map(plot => plot.id), on: false, p: 0 });
  game.exec({ t: 'builderOrder', s: 'economy', p: 0 });
  assert.equal(builderCandidates(game, game.builders).choices.length, 0);
  for (let i = 0; i < 120; i++) updateBuilders(game, 1 / 60);
  assert.equal(game.builders.job, null);
  assert.equal(game.builders.status, 'Approve an area');
  assert.ok(game.plots.every(plot => plot.tier === 0 || plot.kind === 'hq'));
  game.exec({ t: 'builderZone', ids: [allowed.id], on: true, p: 0 });
  const choices = builderCandidates(game, game.builders).choices;
  assert.ok(choices.length > 0);
  assert.ok(choices.every(choice => choice.p.id === allowed.id));
  assert.ok(!choices.some(choice => choice.p.id === blocked.id));
  for (let i = 0; i < 4000 && allowed.tier === 0; i++) {
    game._updatePlots(1 / 60);
    updateBuilders(game, 1 / 60);
  }
  assert.equal(allowed.tier, 1);
  assert.equal(blocked.tier, 0);
});
