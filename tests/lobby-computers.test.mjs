import test from 'node:test';
import assert from 'node:assert/strict';
import { addComputerCommanders, hasRivalTeams, normalizeHostSlots, siegeLobbySides } from '../src/lobby-computers.js';
import { nextAvailableRoomSeat } from '../src/online.js';

test('computer slots keep their physical teams while human command indices stay compact', () => {
  const settings = {
    1: { team: 1 },
    2: { type: 'computer', hero: 'sniper', difficulty: 'brutal', team: 1 },
    3: { type: 'closed' },
    4: { team: 0 },
  };
  assert.equal(nextAvailableRoomSeat([{ seat: 1 }], 4, settings), 4);
  const humans = [{ k: 'scott' }, { k: 'draco', human: true }];
  const lineup = addComputerCommanders(humans, settings, 4, [1, 4], true);
  assert.deepEqual(lineup, [
    { k: 'scott', team: 1 },
    { k: 'draco', human: true, team: 0 },
    { k: 'sniper', computer: 'brutal', team: 1 },
  ]);
  assert.equal(hasRivalTeams(lineup), true);
  assert.equal(hasRivalTeams([lineup[0], lineup[2]]), false);
});

test('siege roster labels follow the host team, not player order or fixed team one', () => {
  for (const host of [0, 1, 2, 3]) {
    const slots = normalizeHostSlots({
      1: { team: host },
      2: { type: 'computer', team: 1 },
      3: { type: 'computer' },
      4: { team: 3 },
    }, 4, [1, 4]);
    const sides = siegeLobbySides('battle-or-ally', slots, [1, 4]);
    const lineup = addComputerCommanders([{ k: 'scott' }, { k: 'tynor' }], slots, 4, [1, 4], true);
    [1, 4, 2, 3].forEach((seat, i) => {
      assert.equal(sides.team(seat), lineup[i].team);
      assert.equal(sides.enemy(seat), lineup[i].team !== lineup[0].team);
    });
    assert.equal(sides.enemies, lineup.filter(p => p.computer && p.team !== host).length);
    assert.equal(sides.allies + sides.enemies, 2);
  }
});

test('the invasion and closed seats never count as rivals, but a human opponent does', () => {
  const slots = normalizeHostSlots({
    1: { team: 1 }, 2: { type: 'computer' }, 3: { type: 'closed' },
  });
  const alone = siegeLobbySides('battle-or-ally', slots, [1]);
  assert.equal(alone.needsEnemy, true);
  assert.equal(alone.allies, 1);
  assert.equal(alone.enemies, 0);
  assert.equal(siegeLobbySides('battle-or-ally', slots, [1, 4]).needsEnemy, false);
});

test('cooperative siege ignores stored rival teams without modifying the setup', () => {
  const slots = normalizeHostSlots({ 2: { type: 'computer', team: 3, difficulty: 'brutal' } });
  const before = structuredClone(slots);
  const sides = siegeLobbySides('campaign', slots, [1]);
  assert.equal(sides.enemy(2), false);
  assert.equal(sides.allies, 1);
  assert.equal(sides.enemies, 0);
  assert.equal(sides.needsEnemy, false);
  assert.deepEqual(slots, before);
});
