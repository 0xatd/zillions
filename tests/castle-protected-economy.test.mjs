import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { CASTLE_FLAGSHIP_ID, SIM_DT, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { castleEconomyCoverage, placement } from '../src/castle-protected-economy.js';

import { buildShareReplay, replayShare } from '../src/share-replay.js';

const level = levelById(CASTLE_FLAGSHIP_ID);
const resources = new Set(['house', 'farm', 'mill', 'mine']);
const makeMap = () => new TerrainField(level.seed, level.theme, level);
const makeGame = (map, snapshot = null) => new Game(map, 'normal', 'sniper', snapshot, level.id);

function score(map, site, plots) {
  const { sheltered, covered } = castleEconomyCoverage(map, site, plots);
  const income = plots.filter(plot => resources.has(plot.kind));
  return { safe: income.filter(plot => sheltered(plot) && covered(plot)).length, total: income.length };
}

test('new Iron Rain plots protect ordinary income across the authored pockets without adding or removing plots', () => {
  const map = makeMap();
  const game = makeGame(map);
  const tightPockets = new Set();
  let original = 0, protectedCount = 0, total = 0;
  for (const [index, site] of map.sites.entries()) {
    game.protectedEconomy = false;
    const before = game._sitePlots(index, 0);
    game.protectedEconomy = true;
    const after = game._sitePlots(index, 0);
    assert.deepEqual(after.map(plot => [plot.id, plot.kind]), before.map(plot => [plot.id, plot.kind]), site.referenceId);
    const a = score(map, site, before), b = score(map, site, after);
    assert.ok(b.safe >= a.safe, site.referenceId);
    if (b.safe * 2 <= b.total) tightPockets.add(site.referenceId);
    original += a.safe;
    protectedCount += b.safe;
    total += b.total;
  }
  assert.deepEqual(tightPockets, new Set(['P02', 'P18']));
  assert.ok(protectedCount > total * .66 && protectedCount > original * 2);
});

test('fresh Southwest mine moves inside the walls and preserves the exposed pearl annex and old saves', () => {
  const map = makeMap();
  const index = map.sites.findIndex(site => site.referenceId === 'played-SW');
  const fresh = makeGame(map), legacy = makeGame(map);
  legacy.protectedEconomy = false;
  legacy.foundCity(index);
  fresh.foundCity(index);
  assert.equal(score(map, map.sites[index], fresh.plots).safe, 9);
  assert.equal(placement(fresh.plots.find(plot => plot.id === 6)), 'mill:102,246');
  const arrangement = game => game.plots.map(placement);
  assert.deepEqual(arrangement(makeGame(map, fresh.snapshot())), arrangement(fresh));
  assert.deepEqual(arrangement(makeGame(map, legacy.snapshot())), arrangement(legacy));
});

test('a newly shared legacy layout still replays using its original economy policy', () => {
  const map = makeMap();
  const legacy = makeGame(map);
  legacy.protectedEconomy = false;
  legacy.inputLog = [];
  legacy.update(SIM_DT);
  const replay = buildShareReplay(legacy);
  assert.equal(replay.protectedEconomy, false);
  assert.equal(replayShare(replay).status, 'verified');
});
