import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { itemInfo, levelById, LOOT_DROP_COOLDOWN } from '../src/config.js';
import { rollItemKey } from '../src/items.js';
import { LANE_TEST_ID } from '../src/lane-test.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { TerrainField } from '../src/terrain.js';

const level = levelById(LANE_TEST_ID);
const rolled = rollItemKey('scatter_mk2', 71, 12, 2);

function battle(snapshot = null) {
  const map = new TerrainField(level.seed, level.theme, level);
  return new Game(map, 'normal', 'scott', snapshot, level.id, 'campaign', { rngSeed: 71 });
}

test('a chosen find drops by slot, stays available through reload, and can be picked back up', () => {
  const game = battle();
  const hero = game.heroes[0];
  assert.ok(itemInfo(rolled));
  assert.ok(game.giveItem(hero, rolled));
  assert.ok(game.giveItem(hero, 'oath_blade'));

  game.exec({ t: 'drop', p: 0, i: 0, key: rolled });
  assert.deepEqual(hero.pack, ['oath_blade']);
  const dropped = game.loot.find(item => item.key === rolled);
  assert.equal(dropped.hidden, false);
  assert.equal(dropped.cool, LOOT_DROP_COOLDOWN);

  const resumed = battle(game.snapshot());
  const commander = resumed.heroes[0];
  [commander.x, commander.z] = [dropped.x, dropped.z];
  resumed._updateLoot(1);
  assert.deepEqual(commander.pack, ['oath_blade'], 'the drop cooldown prevents immediate pickup');
  resumed._updateLoot(LOOT_DROP_COOLDOWN);
  assert.deepEqual(commander.pack, ['oath_blade', rolled]);
  assert.ok(!resumed.loot.some(item => item.id === dropped.id));
});

test('a stale slot, invalid slot, or blocked placement preserves the field pack', () => {
  const game = battle();
  const hero = game.heroes[0];
  assert.ok(game.giveItem(hero, rolled));
  assert.ok(game.giveItem(hero, 'oath_blade'));
  const original = [...hero.pack];

  game.exec({ t: 'drop', p: 0, i: 0, key: 'oath_blade' });
  game.exec({ t: 'drop', p: 0, i: 99 });
  assert.deepEqual(hero.pack, original);

  const lootCount = game.loot.length;
  const isWalkable = game.map.isWalkable;
  game.map.isWalkable = () => false;
  game.exec({ t: 'drop', p: 0, i: 0, key: rolled });
  assert.deepEqual(hero.pack, original);
  assert.equal(game.loot.length, lootCount);
  assert.ok(game.events.some(event => event.type === 'dropBlocked' && event.player === 0));
  game.map.isWalkable = isWalkable;

  game.exec({ t: 'drop', p: 0, i: -1 });
  assert.deepEqual(hero.pack, [rolled], 'the keyboard command still drops newest');
  assert.equal(game.loot.at(-1).key, 'oath_blade');
});


test('guest drop commands retain the selected key through lockstep validation', () => {
  assert.deepEqual(guestCommand({ t: 'drop', i: 2, key: rolled }, 1, 2),
    { t: 'drop', p: 1, i: 2, key: rolled });
  assert.equal(guestCommand({ t: 'drop', i: 2, key: [] }, 1, 2), null);
  assert.deepEqual(guestCommand({ t: 'drop', i: -1 }, 1, 2), { t: 'drop', p: 1, i: -1 });
});
