import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {TerrainField} from '../src/terrain.js';
import {constructionSeconds, levelById, SIM_DT} from '../src/config.js';
import {stateHash} from '../src/lockstep-hash.js';
import {placeCrewAtWork} from '../src/builders.js';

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

function finish(game, plot) {
  assert.equal(plot.work.owner, 'crew', 'builders own the job, not the hero');
  assert.equal(placeCrewAtWork(game, game.builders, plot), true);
  for (let i = 0; i < stepsFor(plot.work); i++) game._updatePlots(SIM_DT);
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
  assert.equal(plot.work.owner, 'crew');
  assert.equal(plot.tier, 0);
  assert.equal(game.buildings.some((b) => b.plotId === plot.id), false);
  assert.equal(placeCrewAtWork(game, game.builders, plot), true);
  game._updatePlots(SIM_DT);
  assert.equal(plot.tier, 0, 'one tick must not finish a multi-second build');
  for (let i = 0; i < stepsFor(plot.work); i++) game._updatePlots(SIM_DT);
  assert.equal(plot.tier, 1);
  assert.equal(plot.work, null);
  assert.ok(game.buildings.some((b) => b.plotId === plot.id && b.alive));
  assert.ok(game._safeTile(game.heroes[0].x,game.heroes[0].z), 'finished scaffold cannot embed its builder');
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
  game.exec({ t: 'unraise', p: 0, id: plot.id });
  assert.equal(game.gold, gold, 'a second cancel cannot refund again');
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
  assert.equal(plot.work.owner, 'crew');
  assert.equal(placeCrewAtWork(game, game.builders, plot), true);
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
  game.exec({ t: 'choose', p: 0, id: plot.id, b: 'ballista' });
  assert.equal(plot.branch, null, 'obsolete choose cannot commit a pending branch');
  game.exec({ t: 'unraise', p: 0, id: plot.id });
  assert.equal(plot.branch, null);
  assert.equal(plot.tier, 2);
  game.exec({ t: 'raise', p: 0, id: plot.id, b: 'ballista' });
  finish(game, plot);
  assert.equal(plot.branch, 'ballista');
  assert.equal(plot.tier, 3);
});

test('raise is refused only by the purse — distance no longer matters', () => {
  const { game } = fresh();
  const plot = game.plots.find((item) => item.kind === 'house' && item.tier === 0 && !game.plotLocked(item));
  const hero = game.heroes[0];
  hero.x = 0; hero.z = 0;
  assert.equal(game.heroInRange(hero, plot), false, 'the hero is nowhere near the plot');
  const gold = game.gold;
  game.gold = 1;
  game.exec({ t: 'raise', p: 0, id: plot.id });
  assert.ok(!plot.work, 'no gold, no order');
  assert.equal(game.gold, 1);
  game.gold = gold;
  game.exec({ t: 'raise', p: 0, id: plot.id });
  assert.ok(plot.work, 'with gold, the same distant order starts — the base runs without the hero');
  assert.equal(game.gold, gold - plot.work.cost);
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
  assert.equal(placeCrewAtWork(a, a.builders, plotA), true);
  assert.equal(placeCrewAtWork(restored, restored.builders, restored.plots.find((item) => item.id === plotA.id)), true);
  for (let i = 0; i < stepsFor(plotA.work); i++) {
    a._updatePlots(SIM_DT);
    restored._updatePlots(SIM_DT);
  }
  assert.equal(stateHash(restored), stateHash(a));
  assert.equal(a.plots.find((item) => item.id === plotA.id).tier, 1);
});

test('a teammate cannot cancel another hero’s order, or the host-directed crew’s job', () => {
  const {game}=fresh();
  const q=game.plots.find(p=>p.kind==='house'&&!game.plotLocked(p));
  stand(game,q); game.heroes.push({...game.heroes[0]});
  game.exec({t:'raise',id:q.id,p:1});
  assert.equal(q.work.player,1);
  game.exec({t:'unraise',id:q.id,p:0});
  assert.ok(q.work);
  game.exec({t:'unraise',id:q.id,p:1});
  assert.equal(q.work,null);
  game.beginWork(q,game.plotOffers(q)[0],{owner:'crew',player:0});
  game.exec({t:'unraise',id:q.id,p:1});
  assert.ok(q.work);
  game.exec({t:'unraise',id:q.id,p:0});
  assert.equal(q.work,null);
});

test('an older save refunds partial plot and crew escrow only on first import', () => {
  const {game,map,level}=fresh();
  const snap=game.snapshot();
  snap.v=16;
  snap.gold=450;
  snap.stats.spent=50;
  snap.plots[0].paid=20;
  snap.builders.paid=30;
  snap.builders.spent=30;
  const restored=new Game(map(),'normal','scott',snap,level.id);
  assert.equal(restored.gold,500);
  assert.equal(restored.builders.paid,0);
  assert.equal(restored.stats.spent,0);
  const again=new Game(map(),'normal','scott',restored.snapshot(),level.id);
  assert.equal(again.gold,500);
});
