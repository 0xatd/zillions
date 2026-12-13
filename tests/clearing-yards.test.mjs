// Named clearings are expansion yards: a trip from every fortress, with a
// field kiln that pays only while the yard is held. Enemy approach lanes
// still reach the fortress without going through one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, clearingYardsForSave, SNAPSHOT_VERSION } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { CLEARING_YARD, LEVELS, PLOT_KINDS, SIEGE } from '../src/config.js';
import { buildLaneGraph, nodeRoute } from '../src/lanes.js';

function field(level) {
  return new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
}

function yards(map) {
  return map.nodeSpots.filter((node) => node.kind === 'clearing');
}

test('Kiln Yard and Ember Walk are a trip from every Greenfall fortress', () => {
  const level = LEVELS[0];
  const map = field(level);
  const names = yards(map).map((node) => node.name);
  assert.ok(names.includes('Kiln Yard'), `Greenfall clearings: ${names.join(', ')}`);
  assert.ok(names.includes('Ember Walk'), `Greenfall clearings: ${names.join(', ')}`);
  for (const yard of yards(map)) {
    for (const site of map.sites) {
      const distance = Math.hypot(yard.x - site.x, yard.z - site.z);
      assert.ok(distance >= CLEARING_YARD.siteGap,
        `${yard.name} is ${distance.toFixed(1)} tiles from ${site.name}; a yard needs ${CLEARING_YARD.siteGap}`);
    }
    const margin = Math.min(yard.x, yard.z, map.size - 1 - yard.x, map.size - 1 - yard.z);
    assert.ok(margin >= CLEARING_YARD.edge - 1, `${yard.name} is clipped by the map edge`);
    let open = 0;
    for (let dz = -7; dz <= 7; dz++) for (let dx = -7; dx <= 7; dx++) {
      if (dx * dx + dz * dz > 49) continue;
      if (map.isWalkable((yard.x | 0) + dx, (yard.z | 0) + dz)) open++;
    }
    assert.ok(open >= 120, `${yard.name} interior has only ${open} walkable tiles`);
  }
});

test('every campaign clearing stays clear of every fortress flag', () => {
  for (const level of LEVELS) {
    const map = field(level);
    for (const yard of yards(map)) {
      for (const site of map.sites) {
        const distance = Math.hypot(yard.x - site.x, yard.z - site.z);
        assert.ok(distance >= CLEARING_YARD.siteGap,
          `${level.name}: ${yard.name} is ${distance.toFixed(1)} from ${site.name}`);
      }
    }
  }
});

test('hives can still reach the fortress without marching through a clearing', () => {
  for (const level of LEVELS) {
    const map = field(level);
    const game = new Game(map, 'normal', 'alexander', null, level.id, 'campaign');
    game.foundCity(0);
    const kept = [
      ...game.nodes.filter((node) => node.kind !== 'clearing').map((node) => ({ x: node.x, z: node.z })),
      ...game.nests.filter((nest) => nest.alive && !nest.offMap).map((nest) => ({ x: nest.x, z: nest.z })),
      { x: game.map.sites[0].x, z: game.map.sites[0].z },
    ];
    const withoutYards = buildLaneGraph(game.map, kept, SIEGE);
    const city = kept.length - 1;
    for (const nest of game.nests) {
      if (!nest.alive || nest.offMap) continue;
      assert.ok(nodeRoute(game.laneGraph, nest.gi, game.cityGi),
        `${level.name}: nest ${nest.id} has no lane to the city`);
      const plainIndex = kept.findIndex((point) => point.x === nest.x && point.z === nest.z);
      assert.ok(nodeRoute(withoutYards, plainIndex, city),
        `${level.name}: nest ${nest.id} can reach the city only by using a clearing yard as a bridge`);
    }
  }
});

test('a field kiln pays while the yard is held and goes cold when the yard falls', () => {
  const level = LEVELS[0];
  const game = new Game(field(level), 'normal', 'alexander', null, level.id, 'campaign');
  game.foundCity(0);
  if (game.firstSiege) game.firstSiege.stage = 'complete';
  const yard = game.nodes.find((node) => node.name === 'Ember Walk');
  const kiln = game.plots.find((plot) => plot.kind === 'kiln' && plot.nodeId === yard.id);
  const camp = game.plots.find((plot) => plot.kind === 'outpost' && plot.nodeId === yard.id);
  assert.ok(kiln && camp, 'Ember Walk is missing its kiln or camp');
  assert.equal(game.plotLocked(kiln), true);
  assert.equal(PLOT_KINDS.kiln.tiers[0].income, 8);
  assert.equal(PLOT_KINDS.kiln.tiers[0].cost, 20);
  yard.owner = 'player';
  assert.equal(game.plotLocked(kiln), false);
  game._updateIncome(0.05);
  const before = game.incomeRate;
  assert.equal(game._construct(kiln, true), true);
  game._updateIncome(0.05);
  const perSecond = PLOT_KINDS.kiln.tiers[0].income / SIEGE.incomePeriod * game.economy.income;
  assert.ok(Math.abs(game.incomeRate - before - perSecond) < 1e-6,
    `kiln added ${game.incomeRate - before}, expected ${perSecond}`);
  game._flipNode(yard, 'hive');
  assert.ok(!game.buildings.some((building) => building.plotId === kiln.id && building.alive));
  game._updateIncome(0.05);
  assert.ok(Math.abs(game.incomeRate - before) < 1e-6, 'a fallen yard kept paying');
  assert.equal(game.plotLocked(kiln), true);
});

test('a pre-move save resumes on the yards it was played, with the outpost still on its flag', () => {
  const level = LEVELS[0];
  const legacy = new TerrainField(level.seed, level.theme, {
    size: level.size, nests: level.nests, clearingYards: false,
  });
  const played = new Game(legacy, 'normal', 'alexander', null, level.id, 'campaign');
  played.foundCity(0);
  const yard = played.nodes.find((node) => node.name === 'Kiln Yard');
  assert.equal(yard.x, 39.5);
  assert.equal(yard.z, 6.5);
  const camp = played.plots.find((plot) => plot.kind === 'outpost' && plot.nodeId === yard.id);
  assert.equal(played._construct(camp, true), true);
  const saved = played.snapshot();
  saved.v = 20;
  delete saved.clearingYards; // Original files predate the terrain marker.
  const resumedMap = new TerrainField(level.seed, level.theme, {
    size: level.size, nests: level.nests, clearingYards: clearingYardsForSave(saved),
  });
  const resumed = new Game(resumedMap, 'normal', 'alexander', saved, level.id, 'campaign');
  const plot = resumed.plots.find((item) => item.id === camp.id);
  const building = resumed.buildings.find((item) => item.plotId === camp.id && item.alive);
  const flag = resumed.nodes.find((node) => node.name === 'Kiln Yard');
  assert.equal(flag.x, 39.5);
  assert.equal(flag.z, 6.5);
  assert.equal(building.x, plot.x);
  assert.equal(building.z, plot.z);
  assert.ok(Math.hypot(plot.cx - flag.x, plot.cz - flag.z) < 0.1,
    `camp center ${plot.cx},${plot.cz} left Kiln Yard at ${flag.x},${flag.z}`);
  // Re-saving writes the current schema. The second load must continue
  // the original placement, even though the file version has advanced.
  const next = JSON.parse(JSON.stringify(resumed.snapshot()));
  assert.equal(next.v, SNAPSHOT_VERSION);
  const map = new TerrainField(level.seed, level.theme, {
    size: level.size, nests: level.nests, clearingYards: clearingYardsForSave(next),
  });
  const reopened = new Game(map, 'normal', 'alexander', next, level.id, 'campaign');
  const yardAgain = reopened.nodes.find(item => item.id === flag.id);
  const campAgain = reopened.plots.find(item => item.id === camp.id);
  const hut = reopened.buildings.find(item => item.plotId === camp.id && item.alive);
  assert.deepEqual([yardAgain.x,yardAgain.z],[flag.x,flag.z]);
  assert.deepEqual([hut.x,hut.z],[campAgain.x,campAgain.z]);
  assert.equal(clearingYardsForSave(reopened.snapshot()),false);
  assert.equal(clearingYardsForSave({v:21}),true);
  assert.equal(clearingYardsForSave(null),true);
});

test('clearing placement is deterministic', () => {
  const level = LEVELS[0];
  const a = yards(field(level)).map((node) => [node.name, node.x, node.z]);
  const b = yards(field(level)).map((node) => [node.name, node.x, node.z]);
  assert.deepEqual(a, b);
});
