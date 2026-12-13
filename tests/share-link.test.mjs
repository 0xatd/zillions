import test from 'node:test';
import { CASTLE_FLAGSHIP_ID, CONQUEST_ID } from '../src/config.js';
import { customMapCatalog } from '../src/custom-map-catalog.js';
import { LANE_DUEL_ID, LANE_TEST_ID } from '../src/lane-test.js';
import assert from 'node:assert/strict';
import {
  SHARE_MAX_PLAYERS, SHARE_STALE_MS, SHARE_TTL_MS,
  admitGuest, applyShareReady, shareReadySetup, clearGuestReady, closeLobby, createLobby, createShareCode, hostStillHere, markStarted, parseShareLocation,
  publicShareLobby, reapStaleSeats, releaseGuest, seatDisplayName, seatGuest, setSeatReady, shareBlockers, shareFailureCopy, shareGuestName, shareLaunchReady, shareRoster, shareStartLabel, shareUrl, SHARE_CONNECT_GRACE_MS, touchLobby, touchSeatActivity, withSeatHero,
} from '../src/share-link.js';
import { CLIENT_VERSION, LOBBY_PROTOCOL_VERSION } from '../src/online.js';
import { createBrowserHub, createMemoryChannelFactory, createSupabaseHub, loadShareIceServers } from '../src/share-bus.js';

const NOW = 1_700_000_000_000;
const HOST = '11111111-1111-4111-8111-111111111111';
const GUEST = '22222222-2222-4222-8222-222222222222';
const THIRD = '33333333-3333-4333-8333-333333333333';
const FOURTH = '44444444-4444-4444-8444-444444444444';
const FIFTH = '55555555-5555-4555-8555-555555555555';
const CODE = 'abc2345678';

function lobby(extra = {}) {
  return createLobby({ code: CODE, hostId: HOST, hostName: 'Ada', hero: 'scott', now: NOW, ...extra });
}

test('invite urls round-trip and malformed codes are refused', () => {
  const code = createShareCode(Uint8Array.from({ length: 10 }, (_, i) => i));
  const url = shareUrl('https://zillions.taborlin.co/', code);
  assert.equal(parseShareLocation(new URL(url).search)?.code, code);
  assert.equal(parseShareLocation(''), null);
  assert.equal(parseShareLocation('?party=abcd')?.ok, undefined);
  assert.equal(parseShareLocation('?party=abcd'), null);
  assert.deepEqual(parseShareLocation('?coop='), { ok: false, reason: 'invalid' });
  assert.deepEqual(parseShareLocation('?coop=short'), { ok: false, reason: 'invalid' });
  assert.deepEqual(parseShareLocation('?coop=iiiiiiiiii'), { ok: false, reason: 'invalid' });
  assert.equal(shareFailureCopy('invalid'), 'This invite link is not valid.');
});

test('a second hero is seated, a duplicate keeps that seat, and the fourth is the last', () => {
  let room = lobby();
  const first = seatGuest(room, { id: GUEST, name: 'Bea', hero: 'alexander' }, NOW + 10);
  assert.equal(first.ok, true);
  assert.equal(first.seat, 2);
  room = first.lobby;
  assert.equal(room.seats[1].hero, 'alexander');
  const again = seatGuest(room, { id: GUEST, name: 'Bea', hero: 'danny' }, NOW + 20);
  assert.equal(again.rejoining, true);
  assert.equal(again.seat, 2);
  assert.equal(again.lobby, room);
  room = withSeatHero(room, GUEST, 'not-a-hero', 'Bea', NOW + 30);
  assert.equal(room.seats[1].hero, 'scott');
  room = seatGuest(room, { id: THIRD, name: 'Cy', hero: 'danny' }, NOW + 40).lobby;
  room = seatGuest(room, { id: FOURTH, name: 'Dee', hero: 'scott' }, NOW + 50).lobby;
  assert.equal(room.seats.length, SHARE_MAX_PLAYERS);
  const full = admitGuest(room, { id: FIFTH }, NOW + 60);
  assert.deepEqual(full, { ok: false, reason: 'full' });
  assert.equal(shareFailureCopy('full'), 'This siege is full.');
  const trial = lobby({ mode: 'labyrinth' });
  const trialFull = seatGuest(seatGuest(trial, { id: GUEST, name: 'Bea', hero: 'scott' }, NOW + 10).lobby, { id: THIRD, name: 'Cy', hero: 'danny' }, NOW + 20).lobby;
  assert.equal(trialFull.seats.length, 3);
  assert.equal(admitGuest(trialFull, { id: FOURTH }, NOW + 30).reason, 'full');
  const roster = shareRoster(room, GUEST);
  assert.equal(roster[1].you, true);
  assert.equal(roster[0].host, true);
});

test('invite reservations stay in their slots when a human joins', () => {
  const room = { ...lobby({ custom: true }), hostSlots: {
    2: { type: 'computer', hero: 'sniper', difficulty: 'hard' },
    3: { type: 'closed' },
  } };
  const joined = seatGuest(room, { id: GUEST, name: 'Bea', hero: 'draco' }, NOW + 10);
  assert.equal(joined.seat, 2);
  assert.equal(shareRoster(joined.lobby, GUEST)[1].seat, 4);
  assert.deepEqual(Object.keys(publicShareLobby(joined.lobby).hostSlots), ['2', '3']);
  assert.equal(admitGuest(joined.lobby, { id: THIRD }, NOW + 20).reason, 'full');
});

const claim = { claim: true, protocolVersion: LOBBY_PROTOCOL_VERSION, clientVersion: CLIENT_VERSION, unlockedLevel: 1 };

test('an old client cannot take a share seat, and a locked mission cannot launch', () => {
  const room = lobby({ unlockedLevel: 5 });
  assert.equal(admitGuest(room, { id: GUEST, claim: true }, NOW + 10).reason, 'incompatible');
  assert.match(shareFailureCopy('incompatible'), /different game version/);
  const stale = { ...room, protocolVersion: LOBBY_PROTOCOL_VERSION - 1 };
  assert.equal(admitGuest(stale, { id: GUEST, ...claim }, NOW + 10).reason, 'incompatible');
  const seated = seatGuest(room, { id: GUEST, name: 'Bea', hero: 'scott', ...claim, unlockedLevel: 1 }, NOW + 10).lobby;
  const later = { ...seated, level: 3 };
  assert.equal(shareBlockers(later).length, 1);
  assert.equal(shareBlockers({ ...later, mode: 'survival' }).length, 0);
  const open = new Set([GUEST]);
  assert.equal(shareLaunchReady(seated, open).ready, false);
  const ready = setSeatReady(seated, GUEST, true, NOW + 20);
  assert.equal(shareLaunchReady(ready, open).ready, true);
  assert.equal(shareLaunchReady(ready, new Set()).connecting, true);
  const changed = withSeatHero(ready, GUEST, 'alexander', 'Bea', NOW + 30);
  assert.equal(changed.seats[1].ready, false);
  assert.equal(clearGuestReady(setSeatReady(seated, GUEST, true, NOW + 20), NOW + 40).seats[1].ready, false);
  assert.equal(shareLaunchReady({ ...ready, level: 4 }, open).ready, false);
});

test('an existing seat cannot rejoin across builds in either direction, even after launch', () => {
  const guest = { id: GUEST, ...claim };
  const mismatches = [{ protocolVersion: LOBBY_PROTOCOL_VERSION - 1 }, { clientVersion: 'stale' }];
  for (const options of [{}, { custom:true, level:CONQUEST_ID }, { custom:true, level:9001, mode:'labyrinth' }]) {
    const staged = seatGuest(lobby(options), guest, NOW + 1).lobby;
    for (const room of [staged, markStarted(staged, NOW + 2)]) {
      const broadcast = publicShareLobby(room);
      for (const mismatch of mismatches) {
        assert.equal(admitGuest({ ...broadcast, ...mismatch }, { id:GUEST }, NOW + 3).reason, 'incompatible');
        assert.equal(admitGuest(room, { ...guest, ...mismatch }, NOW + 3).reason, 'incompatible');
      }
      assert.equal(admitGuest(room, { id:GUEST, claim:true }, NOW + 3).reason, 'incompatible');
      assert.equal(admitGuest(broadcast, { id:GUEST }, NOW + 3).seat, 2, 'heartbeat needs only the seat');
      assert.equal(admitGuest(room, guest, NOW + 3).seat, 2);
    }
  }
});

test('share ice prefers the deployment relay list', async () => {
  const turn = [{ urls: 'turn:example.test:3478', username: 'siege', credential: 'secret' }];
  const servers = await loadShareIceServers(async () => ({ ok: true, json: async () => ({ iceServers: turn }) }));
  assert.deepEqual(servers, turn);
  assert.equal(await loadShareIceServers(async () => ({ ok: false, json: async () => ({}) })), null);
});

test('a guest clock ahead of the host does not mean the host left', () => {
  const room = lobby();
  const skewed = { ...room, seenAt: NOW - 60_000 };
  assert.equal(hostStillHere(skewed, NOW), false);
  assert.equal(admitGuest(skewed, { id: GUEST }, NOW, { receivedAt: NOW - 1000 }).ok, true);
  assert.equal(admitGuest(skewed, { id: GUEST }, NOW, { hostPresent: true }).ok, true);
  assert.equal(admitGuest(skewed, { id: GUEST }, NOW).reason, 'host_left');
});

test('a ghost connecting seat is named on Start and reaped after the grace', () => {
  let room = seatGuest(lobby(), { id: GUEST, name: 'Bea', hero: 'scott' }, NOW + 10).lobby;
  room = seatGuest(room, { id: THIRD, name: 'Commander', hero: 'scott' }, NOW + 20).lobby;
  const open = new Set([GUEST]);
  const ready = setSeatReady(setSeatReady(room, GUEST, true, NOW + 30), THIRD, true, NOW + 30);
  const gate = shareLaunchReady(ready, open);
  assert.equal(gate.ready, false);
  assert.equal(shareStartLabel(ready.seats, gate), 'WAITING FOR Commander TO CONNECT');
  const young = reapStaleSeats(ready, NOW + 20 + SHARE_CONNECT_GRACE_MS - 1, { openIds: open });
  assert.equal(young.dropped.length, 0);
  const reaped = reapStaleSeats(ready, NOW + 20 + SHARE_CONNECT_GRACE_MS, { openIds: open });
  assert.equal(reaped.dropped.length, 1);
  assert.equal(reaped.dropped[0].id, THIRD);
  assert.equal(shareLaunchReady(reaped.lobby, open).ready, true);
  const refreshed = touchSeatActivity(ready, THIRD, NOW + 20 + SHARE_CONNECT_GRACE_MS);
  assert.equal(reapStaleSeats(refreshed, NOW + 20 + SHARE_CONNECT_GRACE_MS, { openIds: open }).dropped.length, 0);
});

test('a live heartbeat keeps a guest seated for a full minute without WebRTC', () => {
  let room = seatGuest(lobby(), { id: GUEST, name: 'Bea', hero: 'scott' }, NOW).lobby;
  const open = new Set();
  for (let t = 2000; t <= 60000; t += 2000) {
    const result = reapStaleSeats(room, NOW + t, { openIds: open, presentIds: null });
    assert.equal(result.dropped.length, 0, `reaped at ${t}ms`);
    room = touchSeatActivity(result.lobby, GUEST, NOW + t);
  }
  assert.equal(room.seats.some((seat) => seat.id === GUEST), true);
});

test('a joiner does not wear the host name', () => {
  const id = 'abcdef12-3456-4789-abcd-ef1234567890';
  assert.equal(shareGuestName({ name: 'Gork', id, hostName: 'Gork' }), 'Guest 7890');
  assert.equal(shareGuestName({ name: 'Vanguard', id, hostName: 'Gork' }), 'Guest 7890');
  assert.equal(shareGuestName({ name: '', id, hostName: 'Gork' }), 'Guest 7890');
  assert.equal(shareGuestName({ name: 'Bea', id, hostName: 'Gork' }), 'Bea');
  assert.notEqual(shareGuestName({ name: 'Gork', id, hostName: 'Gork' }), shareGuestName({ name: 'Gork', id: '99999999-9999-4999-8999-999999999991', hostName: 'Gork' }));
});

test('the seat label prefers the founder over the Commander fallback', () => {
  assert.equal(seatDisplayName({ founderName: 'Mara' }), 'Mara');
  assert.equal(seatDisplayName({ username: 'ada', founderName: 'Mara' }), 'ada');
  assert.equal(seatDisplayName({}), 'Commander');
});

test('expired, closed, stale, and already-started links refuse a new hero', () => {
  const room = lobby();
  const stillThere = touchLobby(room, NOW + SHARE_TTL_MS - 1000);
  assert.equal(admitGuest(stillThere, { id: GUEST }, NOW + SHARE_TTL_MS).reason, 'expired');
  assert.match(shareFailureCopy('expired'), /expired/);
  assert.equal(admitGuest(closeLobby(room, NOW + 5), { id: GUEST }, NOW + 5).reason, 'host_left');
  assert.match(shareFailureCopy('host_left'), /host left/);
  assert.equal(admitGuest(room, { id: GUEST }, NOW + SHARE_STALE_MS + 1).reason, 'host_left');
  const started = markStarted(seatGuest(room, { id: GUEST, name: 'Bea', hero: 'scott' }, NOW + 10).lobby, NOW + 20);
  assert.equal(admitGuest(started, { id: THIRD }, NOW + 30).reason, 'started');
  assert.match(shareFailureCopy('started'), /already started/);
  const staying = admitGuest(started, { id: GUEST }, NOW + 30);
  assert.equal(staying.ok, true);
  assert.equal(staying.started, true);
  assert.equal(releaseGuest(started, GUEST, NOW + 40).seats.length, 2);
  const open = seatGuest(room, { id: GUEST, name: 'Bea', hero: 'scott' }, NOW + 10).lobby;
  assert.equal(releaseGuest(open, GUEST, NOW + 15).seats.length, 1);
  assert.equal(admitGuest(null, { id: GUEST }, NOW).reason, 'invalid');
  assert.equal(admitGuest(room, { id: HOST }, NOW + 10).reason, 'invalid');
});

test('two browser tabs exchange a lobby and a join with no server', () => {
  const storage = new Map();
  const store = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };
  const Channel = createMemoryChannelFactory();
  const host = createBrowserHub({ storage: store, Channel });
  const guest = createBrowserHub({ storage: store, Channel });
  const heard = [];
  host.subscribe(CODE, (message) => heard.push(message), { replay: 'none' });
  const room = publicShareLobby(lobby());
  host.publish(CODE, { t: 'lobby', lobby: room, id: 'h1', from: HOST });
  let replay = null;
  guest.subscribe(CODE, (message) => { replay = message; }, { replay: 'lobby' });
  assert.equal(replay.lobby.code, CODE);
  assert.equal(replay.lobby.seats.length, 1);
  guest.publish(CODE, { t: 'join', id: 'g1', from: GUEST, name: 'Bea', hero: 'alexander' });
  assert.equal(heard.at(-1).t, 'join');
  assert.equal(heard.at(-1).from, GUEST);
});

test('a relay hub delivers the lobby to a second client once it is subscribed', async () => {
  function fakeClient() {
    const byName = new Map();
    return {
      channel(name) {
        const peers = byName.get(name) || [];
        byName.set(name, peers);
        const listeners = [];
        const channel = {
          on(_type, _filter, callback) { listeners.push(callback); return channel; },
          subscribe(callback) { queueMicrotask(() => callback('SUBSCRIBED')); return channel; },
          send(message) {
            for (const other of peers) {
              if (other === channel) continue;
              for (const callback of other._listeners) callback({ payload: message.payload });
            }
            return Promise.resolve('ok');
          },
        };
        channel._listeners = listeners;
        peers.push(channel);
        return channel;
      },
    };
  }
  const client = fakeClient();
  const host = createSupabaseHub(client);
  const guest = createSupabaseHub(client);
  const seen = [];
  guest.subscribe(CODE, (message) => seen.push(message));
  host.publish(CODE, { t: 'lobby', id: 'h1', lobby: { code: CODE } });
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(seen[0]?.t, 'lobby');
  assert.equal(seen[0].lobby.code, CODE);
});

test('custom invite retains its scope and selected heroes without changing campaign links', () => {
  const custom = lobby({custom: true, hero:'axe'});
  const guests = seatGuest(custom,{id:GUEST,name:'Guest',hero:'sven'}, NOW + 10);
  const view = publicShareLobby(guests.lobby);
  assert.equal(view.custom,true);
  assert.deepEqual(view.seats.map(s => s.hero),['axe','sven']);
  assert.equal(new URL(shareUrl('https://test.invalid',CODE,view.custom)).searchParams.get('custom'),'1');
  assert.equal(publicShareLobby(lobby()).custom,false);
  assert.equal(new URL(shareUrl('https://test.invalid',CODE)).searchParams.has('custom'),false);
});

test('Custom invitations honour Ready and connection without applying campaign unlocks', () => {
  for (const level of [CONQUEST_ID, LANE_TEST_ID, LANE_DUEL_ID, 5]) {
    const room = lobby({ custom: true, level });
    const joined = seatGuest(room, { id: GUEST, ...claim }, NOW + 1).lobby;
    const connected = new Set([GUEST]);
    assert.deepEqual(shareBlockers(publicShareLobby(joined)), []);
    assert.equal(shareLaunchReady(joined, connected).ready, false);
    const ready = setSeatReady(joined, GUEST, true, NOW + 2);
    assert.equal(shareLaunchReady(ready).ready, false);
    assert.equal(shareLaunchReady(ready, connected).ready, true);
    for (const custom of [false, 'true', 1]) {
      assert.equal(shareLaunchReady({ ...ready, custom }, connected).ready, false);
    }
    const incompatible = { ...claim, id: THIRD, clientVersion: 'stale' };
    assert.equal(admitGuest(room, incompatible, NOW + 3).reason, 'incompatible');
    assert.equal(admitGuest(room, { ...claim, id: HOST }, NOW + 3).reason, 'invalid');
    const started = markStarted(ready, NOW + 4);
    assert.equal(admitGuest(started, { ...claim, id: THIRD }, NOW + 5).reason, 'started');
    assert.equal(admitGuest(started, { ...claim, id: GUEST }, NOW + 5).seat, 2);
  }
});

test('every private scenario accepts a current Ready vote and rejects votes from earlier setups', () => {
  const maps = [
    ...customMapCatalog().filter(map => map.supportsHosting),
    {level:CONQUEST_ID, mode:'campaign'},
    {level:LANE_DUEL_ID, mode:'campaign'},
    {level:CASTLE_FLAGSHIP_ID, mode:'battle-or-ally'},
  ];
  const vote = (room, ready=true) => ({
    from: GUEST, ready, setup: shareReadySetup(JSON.parse(JSON.stringify(publicShareLobby(room))), GUEST),
  });
  const open = new Set([GUEST]);
  for (const {level,mode} of maps) {
    const room = lobby({custom:true,level,mode});
    room.hostSlots = {3:{type:'computer',hero:'axe',difficulty:'normal'}};
    const staged = seatGuest(room, {id:GUEST,hero:'john',...claim}, NOW + 1).lobby;
    staged.seats[1].session = 'first-page';
    const old = vote(staged);
    const ready = applyShareReady(staged, old, NOW + 2);
    assert.equal(shareLaunchReady(ready,open).ready,true,mode + ' ' + level);
    const changed = clearGuestReady({...ready,difficulty:'brutal'}, NOW + 3);
    const reverted = clearGuestReady({...changed,difficulty:'normal'}, NOW + 4);
    const hero = withSeatHero(withSeatHero(staged,GUEST,'axe','Guest',NOW + 5),GUEST,'john','Guest',NOW + 6);
    const refreshed = structuredClone(staged);
    refreshed.seats[1].session = 'second-page';
    for (const current of [changed,reverted,hero,refreshed]) {
      assert.equal(applyShareReady(current, old, NOW + 7), current, 'retired vote');
      const confirmed = applyShareReady(current, vote(current), NOW + 8);
      assert.equal(shareLaunchReady(confirmed,open).ready,true);
      assert.equal(shareLaunchReady(applyShareReady(confirmed, vote(confirmed,false), NOW + 9),open).ready,false);
    }
  }
});

test('Conquest requires fresh Ready when a vacant seat moves a guest across teams', () => {
  let room = lobby({level:CONQUEST_ID, custom:true});
  room = seatGuest(room, {id:GUEST,hero:'tynor'}, NOW + 1).lobby;
  room = seatGuest(room, {id:THIRD,hero:'tiger',ready:true}, NOW + 2).lobby;
  assert.equal(room.seats[2].ready, false);
  const vote = room => ({from:THIRD,ready:true,setup:shareReadySetup(publicShareLobby(room), THIRD)});
  const east = vote(room);
  room = applyShareReady(room, east, NOW + 3);
  assert.equal(room.seats[2].ready, true);
  for (const west of [
    releaseGuest(room, GUEST, NOW + 4),
    reapStaleSeats(room, NOW + 3 + SHARE_CONNECT_GRACE_MS, {openIds:new Set([THIRD])}).lobby,
  ]) {
    assert.equal(west.seats[1].id, THIRD);
    assert.equal(west.seats[1].ready, false);
    assert.equal(applyShareReady(west, east, NOW + 5).seats[1].ready, false, 'stale retry');
    const ready = applyShareReady(west, vote(west), NOW + 6);
    assert.equal(shareLaunchReady(ready, new Set([THIRD])).ready,true);
    const refilled = seatGuest(ready,{id:FOURTH}, NOW + 7).lobby;
    assert.equal(refilled.seats[1].ready, false, 'a new guest filled the earlier position');
    assert.equal(applyShareReady(refilled, east, NOW + 8).seats[1].ready,false, 'pre-removal vote is retired');
    assert.equal(applyShareReady(refilled, vote(refilled), NOW + 9).seats[1].ready,true);
  }
});
