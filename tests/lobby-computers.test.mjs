import test from 'node:test';
import assert from 'node:assert/strict';
import { addComputerCommanders, hasRivalTeams } from '../src/lobby-computers.js';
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
