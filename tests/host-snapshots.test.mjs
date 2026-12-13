import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAULDRON_ID, CASTLE_FLAGSHIP_ID, enableLocalCastleTrial, levelById, TILE, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { tickOccupation } from '../src/castle-occupation.js';
import { stateHash } from '../src/lockstep-hash.js';
import { SnapshotGuest, SnapshotHost, SNAPSHOT_TICKS, selectSnapshotMode } from '../src/host-snapshots.js';
import { shareClientMatch } from '../src/share-link.js';
import { CLIENT_VERSION, LOBBY_PROTOCOL_VERSION } from '../src/online.js';

function game(players, snap = null) {
  const size = 48;
  const map = {
    size, seed: 31337, sites: [], nestSpots: [], nodeSpots: [],
    tiles: new Uint8Array(size * size).fill(TILE.GRASS),
    idx: (x, z) => z * size + x,
    inBounds: () => true, isBuildable: () => true, isWalkable: () => true,
  };
  const instance = new Game(map, 'normal', ['scott', 'alexander', 'draco'].slice(0, players),
    snap, 1, 'campaign', { rngSeed: 42 });
  instance.inputLog = [];
  return instance;
}

const dir = x => ({ t: 'hdir', x, z: 0, s: false });
function link() {
  const sent = [];
  return { open: true, sent, send: packet => sent.push(structuredClone(packet)) };
}

test('snapshots need opt-in on every live session of a private invite', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
    else delete globalThis.sessionStorage;
  });
  let value = null;
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: () => value } });
  const lobby = { custom: true };
  const seats = [{id:'one'}, {id:'two'}];
  const sessions = new Map([['one', 'a'], ['two', 'b']]);
  const capabilities = new Map(sessions);
  const enabled = () => selectSnapshotMode(lobby, seats, capabilities, sessions, 3);
  assert.equal(enabled(), false);
  value = '1';
  assert.equal(enabled(), true);
  assert.equal(selectSnapshotMode(lobby, [], capabilities, sessions, 1), true);
  assert.equal(selectSnapshotMode(lobby, seats, capabilities, sessions, 4), false);
  capabilities.set('two', 'old-tab');
  assert.equal(enabled(), false);
  lobby.custom = false;
  assert.equal(selectSnapshotMode(lobby, [], capabilities, sessions, 1), false);
});

for (const count of [1, 2, 3]) {
  test(count + ' players preserve host save, input log and fixed-tick continuation', async () => {
    const live = game(count), host = new SnapshotHost('boot', count - 1);
    const peers = Array.from({length: count - 1}, link);
    for (let frame = 1; frame <= 30; frame++) {
      host.step(live, frame === 1 ? [dir(1)] : []);
      if (frame % SNAPSHOT_TICKS === 0) await host.publish(live, frame, peers);
    }
    assert.equal(live.steps, 30);
    assert.deepEqual(live.inputLog, [[0, dir(1)]]);
    for (const peer of peers) assert.deepEqual(peer.sent.filter(p => p.i === 0).map(p => p.frame), [6,12,18,24,30]);
    const save = JSON.parse(JSON.stringify(live.snapshot()));
    const restored = game(count, save);
    assert.equal(stateHash(restored), stateHash(live));
    for (let i = 0; i < 30; i++) {
      host.step(live, []);
      restored.update(SIM_DT);
    }
    assert.equal(stateHash(restored), stateHash(live));
  });
}

test('one stalled peer cannot block a second guest or forge seat, order, or duplicate input', async () => {
  const live = game(3), host = new SnapshotHost('boot', 2);
  const second = new SnapshotGuest(2, host.cursor(1));
  const good = link();
  host.receive(0, { epoch:'boot', inputs:[{n:2,c:dir(1)}] }, live);
  host.receive(1, { epoch:'boot', inputs:[{n:2,c:dir(0)}, {n:1,c:dir(-1)}, {n:1,c:dir(1)}] }, live);
  host.step(live, []);
  assert.deepEqual(live.inputLog.map(([,c]) => [c.p,c.x]), [[2,-1],[2,0]]);
  host.receive(0, { epoch:'boot', inputs:[{n:1,c:{...dir(1),p:0}}] }, live);
  for (let i = 1; i < 6; i++) host.step(live, []);
  assert.equal(live.heroes[0].mx, 0);
  assert.equal(live.heroes[1].mx, 1);
  second.sequence = 2;
  await host.publish(live, 6, [{open:true, send(){throw Error('disconnected');}}, good]);
  for (const piece of good.sent.reverse()) await second.receive(piece);
  const replica = second.advance(game(3), 200, link());
  assert.equal(second.frame, 6);
  assert.equal(replica.heroes[1].mx, 1);
  const previous = host.cursor(0);
  host.attach(0);
  host.receive(0, {...previous,inputs:[{n:1,c:dir(-1)}]}, live);
  host.step(live, []);
  assert.equal(live.heroes[1].mx, 0, 'replacement stops a held direction from the old page');
  assert.equal(host.cursor(0).ack, 0);
});

test('movement predicts through a lost input, reconciles a release and interpolates only remote actors', async () => {
  const live = game(2), host = new SnapshotHost('session', 1);
  const guest = new SnapshotGuest(1, host.cursor(0));
  let replica = game(2);
  const down = link(), up = link();
  async function publish(frame) {
    await host.publish(live, frame, [down]);
    const packets = down.sent.splice(0);
    for (const packet of packets.reverse()) await guest.receive(packet);
    assert.equal(guest.advance(replica, frame * 1000 / 30, up), replica, 'HUD keeps its game reference');
    return packets;
  }
  for (let i = 0; i < 6; i++) host.step(live, []);
  const first = await publish(6);
  const start = live.heroes[1].x, remote = live.heroes[0].x;
  guest.issue({...dir(1),p:1}, 200, up);
  guest.advance(replica, 250, up);
  assert.ok(replica.heroes[1].x > start);
  assert.equal(live.heroes[1].x, start);
  assert.equal(replica.steps, 6, 'guests do not tick the world');
  guest.advance(replica, 350, up);
  assert.equal(up.sent.length, 2);
  host.receive(0, up.sent[1], live);
  host.receive(0, up.sent[1], live);
  for (let i = 0; i < 6; i++) host.step(live, i === 0 ? [dir(1)] : []);
  replica.gold = -55;
  replica.heroes[1].x += 30;
  await publish(12);
  assert.equal(replica.gold, live.gold);
  assert.ok(guest.correction > 29);
  assert.equal(guest.pending.length, 0);
  assert.ok(Math.abs(replica.heroes[1].x - live.heroes[1].x) < .001);
  assert.equal(replica.heroes[0].x, remote);
  guest.advance(replica, 500, up);
  assert.ok(Math.abs(replica.heroes[0].x - (remote + live.heroes[0].x) / 2) < .001);
  guest.issue({...dir(0),p:1}, 500, up);
  host.receive(0, up.sent.at(-1), live);
  for (let i = 0; i < 6; i++) host.step(live, []);
  await publish(18);
  for (const packet of first) await guest.receive(packet);
  guest.advance(replica, 700, up);
  assert.equal(guest.frame, 18);
  assert.equal(replica.heroes[1].mx, 0);
  assert.equal(guest.pending.length, 0);
  assert.deepEqual(live.inputLog.map(([,c]) => [c.p??0,c.x]), [[0,1],[1,1],[1,0]]);
});

test('a warm recovery keeps unacknowledged inputs and never reuses their numbers', async () => {
  const host = new SnapshotHost('epoch', 1), guest = new SnapshotGuest(1, host.cursor(0));
  const live = game(2), replica = game(2), up = link();
  guest.issue({ ...dir(1), p:1 }, 0, up);
  host.receive(0, up.sent[0], live);
  host.step(live, []);
  guest.issue({ ...dir(0), p:1 }, 60, up);
  host.receive(0, up.sent[1], live); // release still queued when recovery freezes
  guest.queue({ frame: 1, ack: host.cursor(0).ack, snap: live.snapshot(), events: [], messages: [] });
  guest.advance(replica, 90, up);
  assert.equal(replica.heroes[1].mx, 0);
  assert.deepEqual(guest.pending.map(input => input.n), [2]);
  guest.issue({ ...dir(-1), p:1 }, 100, up);
  assert.deepEqual(up.sent.at(-1).inputs.map(input => input.n), [2, 3]);
  host.receive(0, up.sent.at(-1), live);
  host.step(live, []);
  assert.deepEqual(live.inputLog.map(([,c]) => c.x), [1, 0, -1]);
});

test('a stuck encoder has bounded work and a terminal result survives dropped fragments', async t => {
  const host = new SnapshotHost('epoch', 1), guest = new SnapshotGuest(1, host.cursor(0));
  const live = game(2), replica = game(2), up = link(), down = link();
  const retries = [];
  t.mock.method(globalThis, 'setTimeout', fn => retries.push(fn));
  host.step(live, []);
  const busy = host.publish(live, 6, [down]);
  await host.publish(live, 12, [down]);
  live._gameOver(false);
  const final = host.publish(live, 13, [down]);
  await Promise.all([busy, final]);
  assert.equal(host.metrics.skipped, 1);
  assert.equal(host.metrics.published, 2);
  const packets = down.sent.splice(0).filter(packet => packet.frame === 13);
  for (const packet of packets.slice(1)) await guest.receive(packet);
  assert.equal(guest.latest, undefined);
  retries.shift()();
  for (const packet of down.sent.splice(0)) await guest.receive(packet);
  guest.advance(replica, 500, up);
  assert.equal(replica.over, true);
  assert.equal(replica.won, false);
  assert.equal(guest.frame, 13);
  host.receive(0, up.sent.at(-1), live);
  for (const retry of retries) retry();
  assert.equal(down.sent.length, 0, 'stop repeating the result after acknowledgment');
  for (const packet of packets) await guest.receive(packet);
  assert.equal(guest.latest, null);
  assert.equal(replica.events.filter(event => event.type === 'defeat').length, 1);
});

test('reordered or malformed frame data is bounded and cannot overwrite newer state', async () => {
  const guest = new SnapshotGuest(1, {epoch:'active'});
  const invalid = { epoch:'active', ack:0, i:0, count:1, frame:1, data:'?' };
  await guest.receive({ ...invalid, epoch:'old' });
  await guest.receive({ ...invalid, count:129 });
  await guest.receive({ ...invalid, ack:1 });
  assert.equal(guest.fragments.size, 0);
  await guest.receive(invalid);
  assert.equal(guest.metrics.rejected, 1);
  for (let frame = 2; frame <= 12; frame++) await guest.receive({ ...invalid, count:3, frame });
  assert.equal(guest.fragments.size, 4);
  const live = game(2), host = new SnapshotHost('active', 1);
  const down = link();
  await host.publish(live, 18, [down]);
  live.gold = 555;
  await host.publish(live, 24, [down]);
  for (const packet of down.sent.reverse()) await guest.receive(packet);
  assert.equal(guest.advance(game(2), 800, link()).gold, 555);
  assert.equal(guest.frame, 24);
});

test('a replacement tab without snapshot support cannot displace a running guest', () => {
  const appSource = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const start = appSource.indexOf('  _onShareMessage(');
  const end = appSource.indexOf('  _onShareLobby(', start);
  const receive = new Function('shareClientMatch', 'return ({' + appSource.slice(start, end) + '})._onShareMessage')(shareClientMatch);
  const sent = [], admitted = [];
  const versions = { protocolVersion: LOBBY_PROTOCOL_VERSION, clientVersion: CLIENT_VERSION };
  const app = {
    mpRole: 'host', _shareSelf: 'host', _snapshotHost: new SnapshotHost('game', 1),
    _shareLobby: versions,
    _shareGuestSessions: new Map([['guest', 'active']]),
    _sharePublish: packet => sent.push(packet),
    _acceptShareGuest: packet => admitted.push(packet),
  };
  const replacement = { t:'join', from:'guest', session:'new', ...versions };
  receive.call(app, replacement);
  assert.equal(app._shareGuestSessions.get('guest'), 'active');
  assert.deepEqual(sent, [{t:'reject', to:'guest', session:'new', reason:'incompatible'}]);
  assert.equal(admitted.length, 0);
  receive.call(app, { ...replacement, hostSnapshots:1 });
  assert.equal(admitted.length, 1);
  assert.equal(app._shareGuestSessions.get('guest'), 'new');
});

function battlefield(levelId, mode) {
  const level = levelById(levelId);
  const terrain = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  return new Game(terrain, 'normal', ['scott', 'alexander', 'draco'], null, level.id, mode, { rngSeed: 11 });
}

function applyState(host, view, guest, frame) {
  guest.queue({ frame, ack: 0, snap: JSON.parse(JSON.stringify(host.snapshot())), events: [], messages: [] });
  const now = frame * 1000 / 30;
  guest.advance(view, now);
  guest.advance(view, now + 200);
  assert.equal(guest.frame, frame);
  assert.equal(stateHash(view), stateHash(host));
  assert.deepEqual(view.map.elev, host.map.elev, 'only grade the ground when the settlement is first built');
  assert.deepEqual(view.map.tiles, host.map.tiles);
  assert.deepEqual(view.occ, host.occ);
}

for (const [id, mode] of [[CAULDRON_ID, 'survival'], [1, 'campaign']]) {
  test('successive snapshots preserve terrain and update buildings on ' + levelById(id).name, () => {
    const host = battlefield(id, mode), view = battlefield(id, mode);
    const guest = new SnapshotGuest(1, { epoch: 'hold' });
    if (mode === 'campaign') host.foundCity(0);
    applyState(host, view, guest, 6);
    assert.ok(view.hq);
    if (mode === 'campaign') assert.equal(view.events.filter(e => e.type === 'founded').length, 1);
    view.events.length = 0;
    host._damageBuilding(host.hq, 20);
    applyState(host, view, guest, 12);
    assert.equal(view.hq.hp, host.hq.hp);
    assert.equal(view.events.some(e => e.type === 'founded'), false);
    applyState(host, view, guest, 18);
  });
}

test('the second commander can found another base after the first snapshot', () => {
  enableLocalCastleTrial();
  const host = battlefield(CASTLE_FLAGSHIP_ID, 'campaign'), view = battlefield(CASTLE_FLAGSHIP_ID, 'campaign');
  const guest = new SnapshotGuest(1, { epoch: 'castle' });
  host.zombies = [];
  for (const [seat, name] of [[1, 'P13'], [0, 'P26']]) {
    const site = host.map.sites.find(s => s.referenceId === name);
    Object.assign(host.heroes[seat], { x: site.x, z: site.z + 3 });
    tickOccupation(host, 15);
    assert.ok(host.hqFor(seat));
    applyState(host, view, guest, guest.frame + 6);
    assert.equal(view.hqFor(seat).id, host.hqFor(seat).id);
  }
  assert.ok(view.hqFor(1));
  assert.equal(new Set(view.plots.map(plot => plot.id)).size, host.plots.length);
});

test('a full input window preserves the last direction change until space opens', () => {
  const host = new SnapshotHost('boot', 1), guest = new SnapshotGuest(1, host.cursor(0));
  const live = game(2), view = game(2), up = link();
  for (let i = 0; i < 64; i++) guest.issue({ ...dir(1), p: 1 }, i, up);
  guest.issue({ ...dir(-1), p: 1 }, 70, up);
  guest.issue({ ...dir(0), p: 1 }, 80, up);
  assert.equal(guest.pending.length, 64);
  host.receive(0, up.sent.at(-1), live);
  host.step(live, []);
  assert.equal(live.heroes[1].mx, 1);
  guest.queue({ frame: 1, ack: host.cursor(0).ack, snap: live.snapshot(), events: [], messages: [] });
  guest.advance(view, 220, up);
  assert.equal(view.heroes[1].mx, 0, 'release affects local prediction');
  guest.advance(view, 360, up);
  host.receive(0, up.sent.at(-1), live);
  host.step(live, []);
  assert.equal(live.heroes[1].mx, 0, 'release reaches the host');
  assert.equal(host.cursor(0).ack, 65);
});

test('a guest can request the final frame after missing all scheduled retries', async t => {
  const host = new SnapshotHost('boot', 2), guest = new SnapshotGuest(1, host.cursor(0));
  const live = game(3), view = game(3), up = link(), a = link(), b = link();
  const retries = [];
  t.mock.method(globalThis, 'setTimeout', fn => retries.push(fn));
  live._gameOver(false);
  await host.publish(live, 67, [a, b]);
  for (const retry of retries) retry();
  a.sent.length = b.sent.length = 0;
  const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const start = source.indexOf('  _sendGuestResync(');
  const end = source.indexOf('  _canAskForSnapshot(', start);
  const resend = new Function('return ({' + source.slice(start, end) + '})._sendGuestResync')();
  const app = { peers: [a,b], game: live, netMode: true, _snapshotHost: host };
  resend.call(app, 0);
  const count = a.sent.length;
  assert.ok(count > 0);
  resend.call(app, 0);
  assert.equal(a.sent.length, count, 'coalesce duplicate requests');
  assert.equal(b.sent.length, 0, 'only reply to the requesting seat');
  for (const piece of a.sent) await guest.receive(piece);
  guest.advance(view, 5000, up);
  assert.equal(view.over, true);
  assert.equal(view.won, false);
  assert.equal(guest.frame, 67);
  host.receive(0, up.sent.at(-1), live);
  a._resyncAt = 0;
  resend.call(app, 0);
  assert.equal(a.sent.length, count, 'stop after acknowledgment');
});
