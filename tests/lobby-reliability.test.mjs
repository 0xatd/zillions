import test from 'node:test';
import { CONQUEST_ID } from '../src/config.js';
import { roomLaunchReadiness } from '../src/multiplayer-readiness.js';
import { OnlineLobby } from '../src/online.js';
import assert from 'node:assert/strict';
import {
  committedSetupPatch, desyncRecovery, mergeRefreshedRoom, noteSeatReceipts, publicRoomAction, publicRoomSetup, roomStartLabel,
  shareRejoinStep, staleOpenSeatIds, withinRejoinGrace,
} from '../src/lobby-reliability.js';

const HOST = '11111111-1111-4111-8111-111111111111';
const GUEST = '22222222-2222-4222-8222-222222222222';

test('public room cards follow the committed host setup, not an older preview', () => {
  const room = {
    level: 5, mode: 'campaign', difficulty: 'normal',
    metadata: { kind: 'custom', level: 5, mode: 'campaign', mapName: 'The Black Vale', setupRevision: 1 },
  };
  assert.equal(publicRoomSetup(room).mapName, 'The Black Vale');
  const saved = { ...room, ...committedSetupPatch(room, { level: 1, difficulty: 'casual' }, 2) };
  assert.equal(saved.metadata.mapName, 'Greenfall Marches');
  const expected = { level: 1, difficulty: 'casual', mode: 'campaign', mapName: 'Greenfall Marches', setupRevision: 2 };
  assert.deepEqual(publicRoomSetup(saved), expected);
  assert.deepEqual(publicRoomSetup(mergeRefreshedRoom(saved, room)), expected);
  // Rows from older hosts can still carry the initial preview name.
  const legacy = { ...saved, metadata: { ...saved.metadata, mapName: 'The Black Vale' } };
  assert.deepEqual(publicRoomSetup(legacy), expected);
  const survival = committedSetupPatch(saved, { mode: 'survival' }, 3);
  assert.equal(survival.metadata.mapName, 'Endless Siege');
  assert.equal(publicRoomSetup(mergeRefreshedRoom(saved, survival)).mapName, 'Endless Siege');
});

test('overlapping host edits commit in order and preserve the first edit', async () => {
  const writes = [];
  const lobby = new OnlineLobby();
  lobby.game = { id: 'room', host_id: HOST, difficulty: 'normal',
    metadata: { kind: 'custom', level: 5, mapName: 'The Black Vale' } };
  lobby.me = { id: HOST };
  const first = Promise.withResolvers();
  lobby.sb = { from: table => ({
    update(patch) {
      if (table === 'room_players') return { eq: () => ({ neq: () => ({}) }) };
      writes.push(patch);
      return { eq: () => writes.length === 1 ? first.promise : {} };
    },
  }) };
  const map = lobby.updateGameSettings({ level: 1 });
  const difficulty = lobby.updateGameSettings({ difficulty: 'casual' });
  first.resolve({});
  await Promise.all([map, difficulty]);
  assert.deepEqual(writes.map(({ metadata, difficulty }) =>
    [metadata.setupRevision, metadata.level, metadata.mapName, difficulty]), [
    [1, 1, 'Greenfall Marches', 'normal'],
    [2, 1, 'Greenfall Marches', 'casual'],
  ]);
  assert.equal(lobby.game.mapName, 'Greenfall Marches');
  assert.deepEqual(publicRoomSetup(lobby.game), publicRoomSetup(writes[1]));
});

test('a failed Ready reset keeps the committed map and blocks launch until fresh votes', async () => {
  const lobby = new OnlineLobby();
  const players = [{ user_id: HOST, ready: true }, { user_id: GUEST, ready: true }];
  const room = { id: 'room', host_user_id: HOST, room_players: players,
    metadata: { level: 5, kind: 'custom' }, difficulty: 'normal' };
  lobby.game = { ...room, host_id: HOST, level: 5, _players: players };
  lobby.me = { id: HOST };
  const reset = Promise.withResolvers();
  const stale = Promise.withResolvers();
  const writes = [];
  lobby.sb = { from: table => ({
    select: () => ({ eq: () => ({ maybeSingle: () => stale.promise }) }),
    update(patch) {
      if (table === 'room_players') return { eq: () => ({
        neq: () => writes.length === 1 ? { error: { message: 'offline' } } : reset.promise,
      }) };
      writes.push(patch);
      return { eq: () => ({}) };
    },
  }) };
  const ready = () => roomLaunchReadiness(lobby.game, 2).ready;
  assert.equal(ready(), true);
  const first = lobby.updateGameSettings({ level: 1 });
  assert.equal(ready(), false, 'the previous votes cannot launch a pending edit');
  await assert.rejects(first, /Ready reset failed/);
  assert.equal(lobby.game.level, 1);
  assert.equal(ready(), false, 'the server still has old votes');
  const delayed = lobby.refreshCurrentGame();
  const retry = lobby.updateGameSettings({ difficulty: 'casual' });
  reset.resolve({});
  await retry;
  assert.equal(writes[1].metadata.level, 1);
  assert.equal(writes[1].metadata.setupRevision, 2);
  stale.resolve({ data: { ...room, ...writes[0] } });
  await delayed;
  assert.equal(lobby.game._players[1].ready, false, 'late reads cannot reinstate old votes');
  assert.equal(ready(), false);
  lobby.game._players[1].ready = true;
  assert.equal(ready(), true);
});

test('Start names the player who is blocking, and stale seats can be reaped', () => {
  const label = roomStartLabel({
    pending: 1,
    connectionNames: '@Commander',
    waiting: [{ display_name: 'Bea' }],
  });
  assert.equal(label, 'WAITING FOR @Commander TO CONNECT');
  assert.equal(roomStartLabel({
    pending: 0,
    waiting: [{ display_name: 'Bea' }, { display_name: 'Cy' }],
  }), 'WAITING FOR Bea, Cy TO READY');
  const now = Date.parse('2026-11-26T00:00:00Z');
  const players = [
    { user_id: HOST, updated_at: '2026-11-25T23:00:00Z', last_seen_at: '2026-11-25T22:00:00Z' },
    { user_id: GUEST, updated_at: '2026-11-25T23:00:00Z', last_seen_at: '2026-11-25T22:00:00Z' },
  ];
  const seen = noteSeatReceipts({}, players, now - 30_000);
  const fresh = noteSeatReceipts(seen, players.map((player) => (
    player.user_id === GUEST ? { ...player, updated_at: '2026-11-26T00:00:01Z' } : player
  )), now);
  assert.deepEqual(staleOpenSeatIds(players, { hostId: HOST, now, graceMs: 25_000, receipts: fresh }), []);
  assert.deepEqual(staleOpenSeatIds(players, { hostId: HOST, now, graceMs: 25_000, receipts: seen }), [GUEST]);
  assert.deepEqual(staleOpenSeatIds(players, {
    hostId: HOST, now, graceMs: 25_000, receipts: seen, connectedIds: [GUEST],
  }), []);
  assert.deepEqual(staleOpenSeatIds(players, { hostId: HOST, now, graceMs: 25_000, receipts: seen, inGame: true }), []);
});

test('a dropped share guest keeps asking until the channel returns or grace ends', () => {
  assert.equal(shareRejoinStep({ open: false, inMatch: true, lostAt: 1_000, now: 2_000 }), 'retry');
  assert.equal(shareRejoinStep({ open: true, inMatch: true, lostAt: 1_000, now: 2_000 }), 'stop');
  assert.equal(shareRejoinStep({ open: false, inMatch: true, lostAt: 1_000, now: 91_001 }), 'giveUp');
  assert.equal(shareRejoinStep({ open: false, inMatch: false, armed: true, hostAlive: true, now: 2_000 }), 'retry');
  assert.equal(shareRejoinStep({ open: false, inMatch: false, armed: true, hostAlive: false, now: 2_000 }), 'hostLeft');
});

test('a hash mismatch restores a snapshot before it becomes terminal', () => {
  const first = desyncRecovery({ attempts: [], now: 1_000 });
  assert.equal(first.action, 'resync');
  const second = desyncRecovery({ attempts: first.attempts, now: 2_000 });
  const third = desyncRecovery({ attempts: second.attempts, now: 3_000 });
  const stopped = desyncRecovery({ attempts: third.attempts, now: 4_000 });
  assert.equal(stopped.action, 'terminal');
  assert.equal(withinRejoinGrace(1_000, 91_000), true);
  assert.equal(withinRejoinGrace(1_000, 91_001), false);
});

test('Public Conquest reopens Ready after team changes, independent of row ordering', async () => {
  const lobby = new OnlineLobby();
  const host = { user_id:HOST,seat:1,ready:true };
  const ally = { user_id:GUEST,seat:2,ready:false };
  const rival = { user_id:'rival',seat:3,ready:true };
  const row = { id:'room',host_user_id:HOST,status:'open',difficulty:'normal',
    metadata:{level:CONQUEST_ID,kind:'custom'},room_players:[rival,ally,host] };
  lobby.me = {id:HOST};
  lobby.game = {...row,host_id:HOST,level:CONQUEST_ID,_players:[host,ally,rival]};
  const seen = [];
  lobby.cb.onRoom = game => seen.push(roomLaunchReadiness(game,3).ready);
  const writes = [];
  lobby.sb = {from:table => ({
    select: () => ({eq:() => ({maybeSingle:() => ({data:row})})}),
    update(patch) {
      writes.push([table,patch]);
      return table === 'rooms' ? {eq:() => ({})} : {eq:() => ({neq:() => ({})})};
    },
  })};
  await lobby.refreshCurrentGame();
  assert.equal(writes.length,0,'same teams after reordering');
  row.room_players = [host,rival];
  await lobby.refreshCurrentGame();
  assert.equal(writes[0][1].metadata.setupRevision,1);
  assert.deepEqual(writes[1],['room_players',{ready:false}]);
  assert.ok(seen.length && !seen.includes(true));
  assert.equal(lobby.game._players[1].ready,false);
  assert.equal(roomLaunchReadiness(lobby.game,2).ready,false);
  lobby.game._players[1].ready=true;
  assert.equal(roomLaunchReadiness(lobby.game,2).ready,true);
});

test('public room availability includes valid rejoin seats and excludes stale listings', () => {
  const open = { status:'open', players:2, max_players:3 };
  assert.equal(publicRoomAction(open),'Join');
  assert.equal(publicRoomAction({...open,players:3}),null);
  assert.equal(publicRoomAction({...open,status:'starting'}),null);
  assert.equal(publicRoomAction({...open,protocol_compatible:false}),null);
  const full = { ...open, status:'in_game', players:3 };
  assert.equal(publicRoomAction(full),null);
  assert.equal(publicRoomAction({...full,canRejoin:true}),'Rejoin');
  assert.equal(publicRoomAction({...full,canRejoin:true,protocol_compatible:false}),null);
  assert.equal(publicRoomAction(null),null);
});
