import test from 'node:test';
import assert from 'node:assert/strict';
import { SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';

function foundedBattle(levelId, snapshot = null) {
  const level = levelById(levelId);
  const map = new TerrainField(level.seed, level.theme, level);
  const game = new Game(map, 'normal', 'scott', snapshot, levelId, 'campaign', { rngSeed: 84 });
  if (!snapshot) game.foundCity(0, 0);
  return game;
}

for (const levelId of [2, 3, 4, 5]) test(`level ${levelId} army follows stances while move orders drive the hero`, () => {
  const game = foundedBattle(levelId);
  const hero = game.heroes[0];
  const unit = game._spawnUnit('soldier', hero.x + 0.5, hero.z);
  const oldHold = [unit.holdX, unit.holdZ];
  const command = { t: 'uorder', k: 'move', x: hero.x + 3, z: hero.z + 2, ids: [unit.id], p: 0 };

  game.exec(command);
  assert.equal(Boolean(unit.holdOrder), false);
  assert.deepEqual([unit.holdX, unit.holdZ], oldHold);

  game.exec({ t: 'horder', k: 'move', x: command.x, z: command.z, p: 0 });
  assert.equal(hero.orderKind, 'move');
  game.exec({ t: 'stance', s: 'attack', p: 0 });
  assert.equal(game.stance, 'attack');
  game.update(SIM_DT);
  assert.equal(Boolean(unit.holdOrder), false);
});

test('an older Barrow save releases the previous direct order to resume the army stance', () => {
  const game = foundedBattle(4);
  const hero = game.heroes[0];
  const unit = game._spawnUnit('soldier', hero.x + 0.5, hero.z);
  unit.holdOrder = true;
  unit.focusId = 8100;
  unit.holdX = 0;
  unit.holdZ = 0;
  const restored = foundedBattle(4, { ...game.snapshot(), v: 17 });
  const troop = restored.units.find(candidate => candidate.id === unit.id);
  assert.equal(troop.holdOrder, false);
  assert.equal(troop.focusId, null);
  assert.ok(Math.hypot(troop.holdX - restored.hq.cx, troop.holdZ - restored.hq.cz) <= 6);
});

test('Defend sends main and forward squads to their own perimeters, with rally and loss handled', () => {
  const game = foundedBattle(2);
  game.zombies = [];
  const wall = game.plots.find(plot => plot.kind === 'wall' && plot.role === 'rampart' && plot.gate);
  assert.ok(wall);
  game._construct(wall, true);
  const forwardPlot = game.plots.find(plot => plot.kind === 'outpost'
    && Math.hypot(plot.cx - game.hq.cx, plot.cz - game.hq.cz) > 35);
  assert.ok(forwardPlot);
  const node = game.nodes[forwardPlot.nodeId];
  node.owner = 'player';
  game._construct(forwardPlot, true);
  game._construct(forwardPlot, true);
  game.setStance('defend');

  const forward = game.units.filter(unit => unit.camp === forwardPlot.id);
  const main = game.units.filter(unit => !unit.hero && unit.camp == null);
  assert.ok(forward.length > 1 && main.length > 1);
  const nearMainWall = unit => wall.tiles.some(([x, z]) =>
    Math.hypot(unit.holdX - x - .5, unit.holdZ - z - .5) <= 3.5);
  const post = game.buildings.find(building => building.plotId === forwardPlot.id);
  const atForwardWall = unit => {
    const edge = Math.max(Math.abs(unit.holdX - post.cx), Math.abs(unit.holdZ - post.cz));
    return edge >= 2 && edge <= 3.35;
  };
  assert.ok(main.every(nearMainWall));
  assert.ok(forward.every(atForwardWall));
  assert.ok(forward.every(unit => Math.hypot(unit.holdX - game.hq.cx, unit.holdZ - game.hq.cz) > 30));

  game._updateFlow(0);
  for (let tick = 0; tick < 360; tick++) game._updateUnits(SIM_DT);
  assert.ok(forward.every(unit => Math.hypot(unit.x - unit.holdX, unit.z - unit.holdZ) < 2), 'forward troops reach their posts');
  assert.ok(main.every(unit => Math.hypot(unit.x - unit.holdX, unit.z - unit.holdZ) < 2), 'main troops reach the wall');

  const snapshot = game.snapshot();
  const holds = units => units.map(unit => [unit.id, unit.holdX, unit.holdZ]);
  const restored = foundedBattle(2, snapshot);
  assert.deepEqual(holds(restored.units.filter(unit => unit.camp === forwardPlot.id)), holds(forward));
  const legacy = foundedBattle(2, { ...snapshot, v: 19, units: snapshot.units.map(unit =>
    unit.camp === forwardPlot.id ? { ...unit, hx: game.hq.cx, hz: game.hq.cz } : unit) });
  assert.ok(legacy.units.filter(unit => unit.camp === forwardPlot.id).every(atForwardWall));

  const hero = game.heroes[0];
  game.setRally(hero.x, hero.z);
  assert.equal(game.stance, 'rally');
  assert.ok(forward.every(unit => Math.hypot(unit.holdX - hero.x, unit.holdZ - hero.z) <= 5.5));
  game.setStance('defend');
  assert.ok(forward.every(atForwardWall));
  game._flipNode(node, 'hive');
  assert.ok(forward.every(nearMainWall), 'survivors rejoin the main perimeter after the outpost falls');
});
