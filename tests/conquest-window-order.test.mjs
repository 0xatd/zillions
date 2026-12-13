import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { fieldTeam, guestPlayer } from '../src/briarford.js';
import { abilityCooldown } from '../src/hero-abilities.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { hostWindowCommands } from '../src/multiplayer-windows.js';
import { buildShareReplay, openReplay, playReplayTo, replayShare } from '../src/share-replay.js';

const level = levelById(CONQUEST_ID);
const start = field => new Game(new TerrainField(level.seed, level.theme, level),
  'normal', field, null, level.id, 'campaign', { rngSeed: 123456 });

test('Conquest rotates sides, then each pair, without shuffling a sender’s commands', () => {
  for (const [count, opponents, windows] of [
    [2, false, [[0,1], [1,0], [0,1], [1,0]]],
    [2, true, [[0,2], [2,0], [0,2], [2,0]]],
    [3, false, [[0,1,2], [2,0,1], [1,0,2], [2,1,0]]],
    [4, false, [[0,1,2,3], [2,3,0,1], [1,0,3,2], [3,2,1,0]]],
  ]) {
    const field = fieldTeam(['sniper', 'sven', 'john', 'tiger'].slice(0, count), 'normal', opponents);
    const queue = p => Object.freeze([{ p, seq: 0 }, { p, seq: 1 }]);
    const host = queue(0), guests = Object.freeze(Array.from({ length: count - 1 },
      (_, index) => queue(guestPlayer(index, field))));
    for (let w = 0; w < 8; w++) {
      assert.deepEqual(hostWindowCommands(w, host, guests, field), windows[w % 4].flatMap(queue));
      assert.deepEqual(hostWindowCommands(w, host, guests), [host, ...guests].flat());
    }
  }
});

test('an empty queue cannot transfer its seat or change the other players’ priority', () => {
  const field = fieldTeam(['sniper', 'sven', 'john', 'tiger'], 'normal');
  const guests = [[], [{p:2}], [{p:3}]];
  const bundle = hostWindowCommands(3, [{p:0}], guests, field);
  assert.deepEqual(bundle.map(c => c.p), [3,2,0]);
  guests[1].length = 0;
  assert.deepEqual(bundle.map(c => c.p), [3,2,0]);
  assert.deepEqual(hostWindowCommands(3, [{p:0}], guests, field).map(c => c.p), [3,0]);
});

test('either opponent can win competing instant casts on successive windows', () => {
  for (const [key, slot] of [['scott', 0], ['axe', 0], ['alexander', 1], ['john', 0]]) {
    for (let w = 0; w < 4; w++) {
      const field = fieldTeam([key, key], 'normal', true);
      const g = start(field), [host, , guest] = g.heroes;
      const offset = key === 'alexander' ? 2.5 : 1.25;
      Object.assign(host, { x: 40 - offset, z: 40.5, facing: Math.PI / 2 });
      Object.assign(guest, { x: 40 + offset, z: 40.5, facing: -Math.PI / 2 });
      if (key === 'john') host.hp = guest.hp = 1;
      const attack = { t: 'cast', slot };
      const remote = guestCommand(attack, guestPlayer(0, g.heroSetups), 4, g);
      assert.equal(remote.p, 2);
      const commands = hostWindowCommands(w, [{...attack, p:0}], [[remote]], g.heroSetups);
      for (const cmd of commands) g.exec(cmd);
      assert.deepEqual([host, guest].map(h => abilityCooldown(h, slot) > 0),
        w % 2 ? [false, true] : [true, false], key);
    }
  }
});

test('Watch preserves historical host-first and new live ordering verbatim', () => {
  for (const historical of [true, false]) {
    const field = fieldTeam(['sniper', 'sven', 'john', 'tiger'], 'normal');
    const game = start(field);
    game.inputLog = [];
    const log = [];
    for (let w = 0; w < 8; w++) {
      const queues = game.heroes.map((_, p) => [{ t: 'horder', p, k: 'attack', x: 40, z: 40.5 }]);
      const ordered = historical ? queues.flat() : hostWindowCommands(w, queues[0], queues.slice(1), field);
      for (const command of ordered) {
        game.exec(command);
        log.push(command.p);
      }
      game.update(SIM_DT);
      game.update(SIM_DT);
    }
    const replay = buildShareReplay(game);
    assert.equal(replayShare(replay).status, 'verified');
    const watch = openReplay(replay), seen = [];
    const exec = watch.game.exec.bind(watch.game);
    watch.game.exec = command => { seen.push(command.p); exec(command); };
    playReplayTo(watch, game.steps);
    assert.deepEqual(seen, log);
  }
});
