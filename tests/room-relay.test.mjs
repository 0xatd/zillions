import test from 'node:test';
import assert from 'node:assert/strict';
import {RoomRelay} from '../src/room-relay.js';
const id=n=>`11111111-1111-4111-8111-${String(n).padStart(12,'0')}`;
test('private relay proves both directions; retries a dropped chunk without duplicate delivery', async()=>{
 const channels=new Map();let drop=true;
 const sb={channel(topic,options){assert.equal(options.config.private,true);const c={topic,on(_,__,fn){c.receive=fn;return c;},subscribe(fn){const a=channels.get(topic)||[];a.push(c);channels.set(topic,a);queueMicrotask(()=>fn('SUBSCRIBED'));return c;},async send({payload}){if(payload.chunk && drop){drop=false;return 'ok';}for(const other of channels.get(topic)||[])if(other!==c)queueMicrotask(()=>other.receive?.({payload}));return 'ok';}};return c;},removeChannel(c){channels.set(c.topic,(channels.get(c.topic)||[]).filter(x=>x!==c));}};
 const a=new RoomRelay(sb,{room:id(1),self:id(2),remote:id(3),session:id(4)}),b=new RoomRelay(sb,{room:id(1),self:id(3),remote:id(2),session:id(4)});
 try{
  await Promise.all([a.connect(),b.connect()]);
  await new Promise(r=>setTimeout(r,20));assert.ok(a.open&&b.open);
  const messages=[];b.onMessage=m=>messages.push(m);
  const body={t:'resync',data:'x'.repeat(25000)};a.send(body);
  await new Promise(r=>setTimeout(r,20));assert.equal(messages.length,0);
  for(const packet of a.outstanding.values())a.emit(packet);
  await new Promise(r=>setTimeout(r,20));assert.deepEqual(messages,[body]);assert.equal(a.outstanding.size,0);
  a.emit({body:{t:'spoof'},id:2});await new Promise(r=>setTimeout(r,20));assert.equal(messages.length,1);
  a.destroy();assert.equal(a.open,false);assert.equal(a.outstanding.size,0);
 }finally{a.destroy();b.destroy();}
});
test('relay refuses invalid identities before creating channels',()=>{
 assert.throws(()=>new RoomRelay({}, {room:'other:room',self:id(2),remote:id(3),session:id(4)}),/Invalid/);
});
// Model the actual filters so stale rows cannot pass by virtue of the mock.
function roomLookup(row) {
  let rows = [row];
  return {
    select() { return this; },
    eq(key, value) { rows = rows.filter(r => r[key] === value); return this; },
    in(key, values) { rows = rows.filter(r => values.includes(r[key])); return this; },
    gt(key, value) { rows = rows.filter(r => r[key] > value); return this; },
    limit(count) { return { data: rows.slice(0, count) }; },
  };
}

test('room codes require a live host, including private rooms and running matches', async t => {
  const { OnlineLobby } = await import('../src/online.js');
  const now = Date.parse('2026-12-11T23:00:00Z');
  t.mock.method(Date, 'now', () => now);
  const lobby = new OnlineLobby();
  const row = { id: id(1), code: 'ABC123', visibility: 'private' };
  lobby.sb = { from: () => roomLookup(row) };
  for (const status of ['open', 'in_game']) {
    row.status = status;
    for (const age of [0, 90_000, 119_999, 120_000, 180_000]) {
      row.last_seen_at = new Date(now - age).toISOString();
      const game = await lobby.findByCode(' abc123 ');
      assert.equal(game?.id ?? null, age < 120_000 ? row.id : null, `${status} age ${age}`);
    }
  }
  row.last_seen_at = new Date(now).toISOString();
  assert.equal(await lobby.findByCode('OTHER'), null);
  row.status = 'finished';
  assert.equal(await lobby.findByCode(row.code), null);
});

test('in-game host heartbeats keep the room discoverable without rewriting setup', async () => {
  const { OnlineLobby } = await import('../src/online.js');
  const host = new OnlineLobby();
  host.me = { id: id(2) };
  const row = { id: id(1), code: 'ABC123', status: 'in_game', last_seen_at: new Date(0).toISOString() };
  host.game = { id: row.id, host_id: host.me.id, status: row.status };
  host.setMatchActive(true);
  host.sb = { from: table => ({
    ...roomLookup(row),
    update(patch) {
      if (table === 'rooms') {
        assert.deepEqual(Object.keys(patch), ['last_seen_at']);
        Object.assign(row, patch);
      }
      return this;
    },
  }) };
  assert.equal(await host.findByCode(row.code), null);
  await host.touchGame({});
  assert.equal((await host.findByCode(row.code)).id, row.id);
});

test('public listings, Join, Rejoin and Watch reject a different build on the same protocol', async () => {
  const { OnlineLobby, LOBBY_PROTOCOL_VERSION, CLIENT_VERSION, roomCompatibility } = await import('../src/online.js');
  const { CONQUEST_ID } = await import('../src/config.js');
  const lobby = new OnlineLobby();
  lobby.me = { id: id(3) };
  const row = {
    id: id(1), code: 'ABC123', host_user_id: id(2), last_seen_at: new Date().toISOString(),
    room_players: [{ user_id: lobby.me.id, seat: 2 }],
    metadata: { kind:'custom', level:CONQUEST_ID, mode:'campaign', protocolVersion:LOBBY_PROTOCOL_VERSION },
  };
  lobby.sb = { from(table) {
    assert.equal(table, 'rooms', 'an incompatible listing must not write a seat');
    return roomLookup(structuredClone(row));
  } };
  lobby._joinGameChannel = () => assert.fail('an incompatible watcher must not connect');
  for (const status of ['open', 'in_game']) {
    row.status = status;
    row.metadata.clientVersion = CLIENT_VERSION;
    const current = await lobby.findByCode(row.code);
    assert.equal(current.protocol_compatible, true);
    assert.equal(roomCompatibility({ ...current, client_version:'stale' }).compatible, false);
    for (const version of ['stale', '', undefined]) {
      row.metadata.clientVersion = version;
      const stale = await lobby.findByCode(row.code);
      assert.equal(stale.protocol_compatible, false);
      assert.equal(roomCompatibility(stale).compatible, false);
      await assert.rejects(lobby.joinGame(current), /different game build/);
      if (status === 'in_game') await assert.rejects(lobby.watchGame(stale), /different game build/);
    }
  }
});

test('a full active room restores only the signed-in guest’s existing seat and hero', async () => {
  const { OnlineLobby, LOBBY_PROTOCOL_VERSION, CLIENT_VERSION } = await import('../src/online.js');
  const lobby = new OnlineLobby();
  lobby.me = { id: id(3), name: 'Guest', hero: 'scott' };
  const room = {
    id: id(1), host_id: id(2), status: 'in_game', max_players: 4, custom: true, join_code: 'ABC123',
    protocol_version: LOBBY_PROTOCOL_VERSION,
    _players: [2, 3, 4, 5].map((n, i) => ({ user_id: id(n), seat: i + 1, hero: 'danny', ready: true })),
  };
  const row = {
    id: room.id, code: room.join_code, host_user_id: room.host_id, status: room.status,
    room_players: room._players, metadata: { kind: 'custom', protocolVersion: LOBBY_PROTOCOL_VERSION, clientVersion: CLIENT_VERSION },
    last_seen_at: new Date(Date.now() - 90_000).toISOString(),
  };
  const filters = {};
  let held = true;
  let offline = false;
  lobby.sb = {
    from(table) {
      if (table === 'rooms') {
        if (offline) throw new Error('offline');
        return roomLookup(row);
      }
      assert.equal(table, 'room_players');
      return {
        update(patch) {
          assert.deepEqual(Object.keys(patch).sort(), ['connection_state', 'last_seen_at']);
          assert.equal(patch.connection_state, 'online');
          return this;
        },
        eq(key, value) { filters[key] = value; return this; },
        select() { return this; },
        async maybeSingle() { return { data: held ? { seat: 2 } : null }; },
      };
    },
  };
  lobby._joinGameChannel = async () => {};
  lobby._installPageHide = () => {};
  lobby.refreshCurrentGame = async () => {};
  lobby.signal = async () => {};
  await lobby.joinGame(room);
  assert.deepEqual(filters, { room_id: room.id, user_id: lobby.me.id, seat: 2 });
  assert.equal(lobby.game.host_id, room.host_id);
  assert.equal(lobby.game.players, 4);
  assert.equal(lobby._localRoomPlayer.hero, 'danny');
  assert.equal(lobby._localRoomPlayer.ready, true);
  const original = lobby.game;
  row.last_seen_at = new Date(0).toISOString();
  await assert.rejects(lobby.joinGame(room), /room has closed/);
  assert.equal(lobby.game, original, 'stale lookup must not clear an existing session');
  row.last_seen_at = new Date().toISOString();
  row.id = id(9);
  await assert.rejects(lobby.joinGame(room), /room has closed/);
  row.id = room.id;
  offline = true;
  await assert.rejects(lobby.joinGame(room), /offline/);
  assert.equal(lobby.game, original, 'lookup failure must not clear an existing session');
  offline = false;
  held = false;
  await assert.rejects(lobby.joinGame(room), /seat is no longer available/);
  lobby.me.id = id(6);
  await assert.rejects(lobby.joinGame(room), /already started/);
  lobby.me.id = room.host_id;
  await assert.rejects(lobby.joinGame(room), /already started/);
});

test('reliable relay preserves movement then release order across loss, reordering and duplicates',()=>{
 const a=new RoomRelay({}, {room:id(1),self:id(2),remote:id(3),session:id(4)});
 const b=new RoomRelay({}, {room:id(1),self:id(3),remote:id(2),session:id(4)});
 a.open=b.open=true;const packets=[],seen=[];a.emit=p=>packets.push(p);b.emit=()=>{};b.onMessage=m=>seen.push(m);
 const move={t:'cmd',c:{t:'hdir',x:1,z:0}},stop={t:'cmd',c:{t:'hdir',x:0,z:0}};
 a.send(move);a.send(stop);
 b.receive(packets[1]);assert.deepEqual(seen,[],'release cannot overtake the missing movement command');
 b.receive(packets[0]);b.receive(packets[0]);assert.deepEqual(seen,[move,stop]);
 a.destroy();b.destroy();
});
