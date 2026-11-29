import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {TerrainField} from '../src/terrain.js';
import {constructionSeconds, levelById, SIM_DT} from '../src/config.js';
import {stateHash} from '../src/lockstep-hash.js';

function fresh(seedLevel = 5) {
  const level = levelById(seedLevel);
  const map = () => new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  const game = new Game(map(), 'normal', 'scott', null, seedLevel);
  game.foundCity(0, 0);
  game.gold = 500;
  game.zombies = [];
  return { game, map, level };
}

function stand(game, plot) {
  const hero = game.heroes[0];
  hero.x = plot.cx;
  hero.z = plot.cz;
  return hero;
}

function stepsFor(work) {
  return Math.ceil((work?.time || 0) / SIM_DT) + 2;
}

test('construction time stays inside a few seconds and scales with cost', () => {
  assert.equal(constructionSeconds(8, 'build'), 3);
  assert.ok(constructionSeconds(20, 'build') > 3);
  assert.equal(constructionSeconds(220, 'upgrade'), 8);
  assert.ok(constructionSeconds(12, 'repair') < constructionSeconds(12, 'build'));
  assert.ok(constructionSeconds(4, 'repair') >= 1.5);
});

test('a build pays up front, stays inactive, then becomes active on the timer', () => {
  const { game } = fresh();
  const plot = game.plots.find((item) => item.kind === 'tower' && item.tier === 0 && !game.plotLocked(item));
  stand(game, plot);
  const offer = game.plotOffers(plot)[0];
  assert.ok(offer.time >= 3 && offer.time <= 8);
  const gold = game.gold;
  game.exec({ t: 'raise', p: 0, id: plot.id });
  assert.equal(game.gold, gold - offer.cost);
  assert.equal(plot.tier, 0);
  assert.equal(game.buildings.some((b) => b.plotId === plot.id), false);
  game._updatePlots(SIM_DT);
  assert.equal(plot.tier, 0, 'one tick must not finish a multi-second build');
  for (let i = 0; i < stepsFor(plot.work); i++) game._updatePlots(SIM_DT);
  assert.equal(plot.tier, 1);
  assert.equal(plot.work, null);
  assert.ok(game.buildings.some((b) => b.plotId === plot.id && b.alive));
});

test('cancel refunds the full price and leaves the plot unbuilt', () => {
  const { game } = fresh();
  const plot = game.plots.find((item) => item.kind === 'farm' && item.tier === 0 && !game.plotLocked(item));
  stand(game, plot);
  const gold = game.gold;
  game.exec({ t: 'raise', p: 0, id: plot.id });
  const paid = gold - game.gold;
  assert.ok(paid > 0);
  game._updatePlots(SIM_DT * 10);
  game.exec({ t: 'unraise', p: 0, id: plot.id });
  assert.equal(plot.work, null);
  assert.equal(plot.tier, 0);
  assert.equal(game.gold, gold);
  assert.equal(game.buildings.some((b) => b.plotId === plot.id), false);
});

test('an upgrade keeps the current building working until the timer ends', () => {
  const { game } = fresh();
  const plot = game.plots.find((item) => item.kind === 'camp_militia' && !game.plotLocked(item));
  game._construct(plot, true);
  const building = game.buildings.find((b) => b.plotId === plot.id);
  const before = building.def.count;
  stand(game, plot);
  game.exec({ t: 'raise', p: 0, id: plot.id });
  assert.equal(plot.work.mode, 'upgrade');
  assert.equal(plot.tier, 1);
  assert.equal(building.alive, true);
  assert.equal(building.def.count, before);
  game._campT = 0;
  plot.musterT = 0.5;
  const units = game.units.filter((u) => !u.hero).length;
  game._updateCamps(1);
  assert.ok(game.units.filter((u) => !u.hero).length > units, 'the camp musters during the upgrade');
  assert.equal(plot.tier, 1);
  for (let i = 0; i < stepsFor(plot.work); i++) game._updatePlots(SIM_DT);
  assert.equal(plot.tier, 2);
  assert.ok(building.def.count > before);
});

test('a branch is applied when construction finishes and cancel does not consume it', () => {
  const { game } = fresh();
  const plot = game.plots.find((item) => item.kind === 'tower' && !item.keep);
  game._construct(plot, true);
  game._construct(plot, true);
  stand(game, plot);
  assert.equal(game.plotAction(plot).mode, 'branch');
  game.exec({ t: 'raise', p: 0, id: plot.id, b: 'flame' });
  assert.equal(plot.branch, null);
  assert.equal(plot.work.branch, 'flame');
  game.exec({ t: 'unraise', p: 0, id: plot.id });
  assert.equal(plot.branch, null);
  assert.equal(plot.tier, 2);
  game.exec({ t: 'raise', p: 0, id: plot.id, b: 'ballista' });
  for (let i = 0; i < stepsFor(plot.work); i++) game._updatePlots(SIM_DT);
  assert.equal(plot.branch, 'ballista');
  assert.equal(plot.tier, 3);
});

test('raise is rejected out of range or without enough gold', () => {
  const { game } = fresh();
  const plot = game.plots.find((item) => item.kind === 'house' && item.tier === 0 && !game.plotLocked(item));
  const hero = game.heroes[0];
  hero.x = 0; hero.z = 0;
  const gold = game.gold;
  game.exec({ t: 'raise', p: 0, id: plot.id });
  assert.ok(!plot.work);
  assert.equal(game.gold, gold);
  stand(game, plot);
  game.gold = 1;
  game.exec({ t: 'raise', p: 0, id: plot.id });
  assert.ok(!plot.work);
  assert.equal(game.gold, 1);
});

test('two peers with the same build orders stay in lockstep, including a mid-build restore', () => {
  const { game: a, map, level } = fresh();
  const b = new Game(map(), 'normal', 'scott', null, level.id);
  b.foundCity(0, 0);
  b.gold = a.gold;
  b.zombies = [];
  const plotA = a.plots.find((item) => item.kind === 'house' && item.tier === 0);
  const plotB = b.plots.find((item) => item.id === plotA.id);
  stand(a, plotA);
  stand(b, plotB);
  for (const game of [a, b]) game.exec({ t: 'raise', p: 0, id: plotA.id });
  for (let i = 0; i < 20; i++) {
    a._updatePlots(SIM_DT);
    b._updatePlots(SIM_DT);
  }
  assert.equal(stateHash(a), stateHash(b));
  assert.ok(plotA.work && plotB.work);
  const restored = new Game(map(), 'normal', 'scott', a.snapshot(), level.id);
  assert.equal(stateHash(restored), stateHash(a));
  assert.equal(restored.plots.find((item) => item.id === plotA.id).work.left, plotA.work.left);
  for (let i = 0; i < stepsFor(plotA.work); i++) {
    a._updatePlots(SIM_DT);
    restored._updatePlots(SIM_DT);
  }
  assert.equal(stateHash(restored), stateHash(a));
  assert.equal(a.plots.find((item) => item.id === plotA.id).tier, 1);
});
