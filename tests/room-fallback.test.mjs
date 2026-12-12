import test from 'node:test';
import assert from 'node:assert/strict';
import { OnlineLobby } from '../src/online.js';

function guest() {
  const closed = [];
  const reads = [];
  const lobby = new OnlineLobby({ onRoomClosed(reason) {
    closed.push(reason);
    lobby._clearRoomState();
  } });
  lobby.game = { id: 'first', host_id: 'host' };
  lobby.me = { id: 'guest' };
  lobby.sb = {
    from() {
      return {
        select() { return this; },
        eq() { return this; },
        maybeSingle() { return new Promise(resolve => reads.push(resolve)); },
      };
    },
    channel() {
      return {
        on(type, filter, cb) { if (filter.table === 'rooms') this.room = cb; return this; },
        subscribe(cb) { cb('SUBSCRIBED'); },
      };
    },
    removeChannel() {},
  };
  return { lobby, reads, closed };
}

test('the next room poll closes a deleted lobby even if neither notification arrived', async () => {
  const { lobby, reads, closed } = guest();
  const poll = lobby.refreshCurrentGame();
  reads.shift()({ data: null });
  assert.equal(await poll, null);
  assert.equal(lobby.game, null);
  assert.deepEqual(closed, ['host_closed']);
});

test('a failed read, a superseded empty read and a normal match finish do not eject the guest', async () => {
  const { lobby, reads, closed } = guest();
  const older = lobby.refreshCurrentGame();
  const latest = lobby.refreshCurrentGame();
  reads[1]({ error: new Error('offline') });
  await assert.rejects(latest, /offline/);
  reads[0]({ data: null });
  await older;
  const finish = lobby.refreshCurrentGame();
  reads[2]({ data: { id: 'first', host_user_id: 'host', status: 'finished' } });
  await finish;
  assert.equal(lobby.game.status, 'finished');
  assert.deepEqual(closed, []);
});

test('room events and read results cannot close a replacement subscription', async () => {
  const { lobby, reads, closed } = guest();
  await lobby._joinGameChannel('first', false);
  const old = lobby.gameChan;
  const poll = lobby.refreshCurrentGame();
  lobby._clearRoomState();
  lobby.game = { id: 'first', host_id: 'host' };
  await lobby._joinGameChannel('first', false);
  reads[0]({ data: null });
  await poll;
  old.room({ eventType: 'DELETE' });
  assert.deepEqual(closed, []);
  assert.equal(lobby.game.id, 'first');
  lobby.gameChan.room({ eventType: 'DELETE' });
  assert.deepEqual(closed, ['host_closed']);
});
