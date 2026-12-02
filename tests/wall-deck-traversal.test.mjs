import assert from 'node:assert/strict';
import test from 'node:test';
import { CASTLE_FLAGSHIP_ID, SIM_DT, levelById } from '../src/config.js';
import { deckPlot, orderDeck, wallRamp } from '../src/castle-wall-walk.js';
import { Game } from '../src/game.js';
import { stateHash } from '../src/lockstep-hash.js';
import { TerrainField } from '../src/terrain.js';

const level = levelById(CASTLE_FLAGSHIP_ID);
function southwest(snapshot = null) {
  const map = new TerrainField(level.seed, level.theme, level);
  const game = new Game(map, 'normal', 'sniper', snapshot, level.id, 'campaign', {
    rngSeed: 611, builderOpening: true,
  });
  if (snapshot) return game;
  game.foundCity(map.sites.findIndex(site => site.referenceId === 'played-SW'));
  for (const plot of game.plots.filter(deckPlot)) game._construct(plot, true);
  return game;
}

function stepUntil(game, check, ticks = 300) {
  for (let count = 0; !check() && count < ticks; count++) game.update(SIM_DT);
  assert.ok(check(), 'condition reached in simulation');
}

test('one ramp lets a squad use six connected Southwest wall positions', () => {
  const game = southwest();
  assert.ok(wallRamp(game, 79, 216));
  assert.equal(wallRamp(game, 79, 217), null);
  const troops = Array.from({ length: 6 }, () => game._spawnUnit('ranger', 80.5, 216.5));
  stepUntil(game, () => troops.every(unit => unit.deck?.climb === 1 && !unit.deck.path.length));
  assert.deepEqual(troops.map(unit => [unit.x, unit.z]),
    Array.from({ length: 6 }, (_, i) => [79.5, 216.5 + i]));
});

test('a picked troop crosses the deck, survives a save, and walks down a ramp to ground', () => {
  const game = southwest();
  const troop = game._spawnUnit('ranger', 80.5, 216.5);
  stepUntil(game, () => troop.deck?.climb === 1);
  game.exec({ t: 'uorder', k: 'move', x: 79.5, z: 221.5, ids: [troop.id], p: 0 });
  assert.ok(troop.deck.path.length >= 4);
  game.update(SIM_DT);
  const restored = southwest(game.snapshot());
  assert.equal(stateHash(restored), stateHash(game));
  const resumed = restored.units.find(unit => unit.id === troop.id);
  stepUntil(restored, () => resumed.z === 221.5 && resumed.deck?.climb === 1);
  restored.exec({ t: 'uorder', k: 'move', x: 81.5, z: 222.5, ids: [resumed.id], p: 0 });
  stepUntil(restored, () => !resumed.deck && restored._safeTile(resumed.x, resumed.z));
});

test('a breach breaks crest travel without changing ground collision', () => {
  const game = southwest();
  const troop = game._spawnUnit('ranger', 80.5, 216.5);
  stepUntil(game, () => troop.deck?.climb === 1);
  game.exec({ t: 'uorder', k: 'move', x: 79.5, z: 221.5, ids: [troop.id], p: 0 });
  const brick = game.buildings.find(building => building.x === 79 && building.z === 218 && building.kind === 'wall');
  game._destroyBuilding(brick, true);
  stepUntil(game, () => !troop.deck?.path?.length);
  assert.equal(troop.z, 217.5);
  assert.equal(troop.deck.climb, 1);
  assert.equal(game._safeTile(79.5, 217.5), false);
  assert.equal(game._safeTile(79.5, 218.5), true);
});

test('opening a live shutter keeps the gatehouse deck walkable', () => {
  const game = southwest();
  const troop = game._spawnUnit('ranger', 80.5, 216.5);
  const gate = game.plots.find(plot => plot.gate && orderDeck(game, troop, plot.cx, plot.cz));
  assert.ok(gate);
  game.exec({ t: 'setGate', p: 0, id: gate.id, open: true });
  assert.equal(gate.gateOpen, true);
  game.exec({ t: 'uorder', k: 'move', x: gate.cx, z: gate.cz, ids: [troop.id], p: 0 });
  stepUntil(game, () => troop.deck?.climb === 1 && troop.deck.x === gate.gate[0] && troop.deck.z === gate.gate[1], 900);
  assert.equal(game.occ[game.map.idx(...gate.gate)], 0);
});
