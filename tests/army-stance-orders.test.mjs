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
