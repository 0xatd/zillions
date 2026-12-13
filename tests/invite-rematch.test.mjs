import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clearGuestReady, clearShareLocation, publicShareLobby, createLobby, markStarted, seatGuest, shareClientMatch } from '../src/share-link.js';

const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
function fixture(role) {
  const storage = new Map();
  const state = { reloads: 0, stopped: 0, storage };
  const deps = { clearGuestReady, clearShareLocation, publicShareLobby, shareClientMatch, location: { reload() { state.reloads++; } },
    localStorage: { setItem(k, v) { storage.set(k, v); } }, sessionStorage: { setItem(k, v) { storage.set(k, v); } } };
  const methods = source.slice(source.indexOf('  _canInviteRematch('), source.indexOf('  _canRematchSiege('));
  const receive = source.slice(source.indexOf('  _onShareLobby('), source.indexOf('  async _acceptShareGuest('));
  const teardown = source.slice(source.indexOf('  _teardownShare('), source.indexOf('  async _onGuestMsg('));
  const join = source.slice(source.indexOf('  _joinShareLink('), source.indexOf('  _bindShareTransport('));
  const reload = source.slice(source.indexOf('  _reloadAfterMatch('), source.indexOf('  async _leaveOnlineMatch('));
  Object.assign(deps, { loadShareIceServers: async () => [], setInterval: () => 1, clearTimeout: () => {}, history: { replaceState() {} } });
  deps.location.href = 'https://example.test/?coop=abc2345678';
  const App = new Function(...Object.keys(deps), 'return class App { ' + methods + receive + teardown + join + reload + ' }')(...Object.values(deps));
  const now = Date.now() - 30000;
  let room = createLobby({ code: 'abc2345678', hostId: '11111111', hero: 'tynor', level: 3, custom: true, difficulty: 'brutal', now });
  room = seatGuest(room, { id: '22222222', hero: 'draco', ready: true }, now).lobby;
  Object.assign(room.seats[1], { session: 'old', linked: true, transport: 'relay' });
  const app = Object.assign(new App(), {
    game: { over: true }, mpRole: role, netMode: true, _customBattle: true,
    _shareLobby: markStarted(room, now), _shareCode: room.code, _shareSelf: role === 'host' ? '11111111' : '22222222',
    ui: { _lastScreen: 'results', showBanner() {} }, _stopShareHeartbeat() { state.stopped++; },
  });
  return { app, state, deps };
}

test('host keeps the invite lifetime and seats while clearing previous connections and Ready', () => {
  const { app, state } = fixture('host');
  const original = app._shareLobby;
  assert.equal(app._inviteRematch(), true);
  assert.equal(state.reloads, 1);
  assert.equal(state.stopped, 1);
  assert.equal(state.storage.get('zillions.share.host'), original.code);
  const { lobby } = JSON.parse(state.storage.get('zillions.share.' + original.code));
  assert.equal(lobby.started, false);
  assert.equal(lobby.expiresAt, original.expiresAt);
  assert.equal(lobby.level, 3);
  assert.equal(lobby.difficulty, 'brutal');
  assert.deepEqual(lobby.seats.map(s => [s.hero, s.ready, s.linked, s.session, s.transport]),
    [['tynor', true, true, '', ''], ['draco', false, false, '', '']]);
  assert.equal(app._inviteRematch(), false);
  assert.equal(state.reloads, 1);
});

test('guest stays on results until both players opt in, in either order', () => {
  for (const guestFirst of [false, true]) {
    const { app, state } = fixture('guest');
    const next = { ...app._shareLobby, started: false, createdAt: Date.now() };
    if (guestFirst) app._inviteRematch();
    app._onShareLobby({ ...next, hostId: 'someone-else' });
    app._onShareLobby({ ...next, createdAt: app._shareLobby.createdAt });
    app._onShareLobby({ ...next, closed: true });
    assert.equal(state.reloads, 0);
    app._onShareLobby(next);
    assert.equal(state.reloads, guestFirst ? 1 : 0);
    if (!guestFirst) app._inviteRematch();
    assert.equal(state.reloads, 1);
    assert.equal(state.storage.size, 0);
  }
});

test('active, expired, closed, spectator, unseated, account and solo sessions cannot reopen an invite', () => {
  for (const patch of [{ game: { over: false } }, { mpRole: 'spectator' }, { _shareSelf: 'stranger' },
    { onlineMode: true }, { lobby: { game: {} } }, { netMode: false }, { _customBattle: false }, { replay: {} }]) {
    const { app } = fixture('host');
    assert.equal(Object.assign(app, patch)._canInviteRematch(), false);
  }
  for (const patch of [{ expiresAt: 1 }, { closed: true }, { started: false }]) {
    const { app } = fixture('guest');
    Object.assign(app._shareLobby, patch);
    assert.equal(app._canInviteRematch(), false);
  }
});

test('storage refusal leaves the results and heartbeat available', () => {
  const { app, state, deps } = fixture('host');
  deps.localStorage.setItem = () => { throw Error('blocked'); };
  assert.equal(app._inviteRematch(), false);
  assert.equal(state.reloads + state.stopped, 0);
  assert.equal(app._shareLobby.started, true);
});

test('Back, teardown and opening a second invite discard previous rematch intent', () => {
  const { app, state } = fixture('guest');
  assert.equal(app._inviteRematch(), true);
  app._reloadAfterMatch();
  assert.equal(app._awaitInviteRematch, false);
  assert.equal(state.reloads, 1);
  app._onShareLobby({ ...app._shareLobby, started: false, createdAt: Date.now() });
  assert.equal(state.reloads, 1, 'late room update must not redirect a guest leaving the match');
  app._awaitInviteRematch = true;
  app._teardownShare();
  assert.equal(app._nextInvite, false);
  assert.equal(app._awaitInviteRematch, false);
  Object.assign(app, {
    _nextInvite: true, _awaitInviteRematch: true, _shareSelfId: () => '22222222',
    _bindShareTransport() {}, _startShareHeartbeat() {},
  });
  app.ui.showShareNotice = () => {};
  app._joinShareLink('def2345678');
  assert.equal(app._nextInvite, false);
  assert.equal(app._awaitInviteRematch, false);
  app._shareLobby = { ...fixture('guest').app._shareLobby, code: 'def2345678' };
  app._onShareLobby({ ...app._shareLobby, started: false, createdAt: Date.now() });
  assert.equal(state.reloads, 1, 'new invite requires its own opt-in');
});

test('a replayed join and Ready from a finished match cannot reclaim or approve a reopened seat', () => {
  const { app, state } = fixture('host');
  app._inviteRematch();
  const retired = JSON.parse(state.storage.get('zillions.share.retired'));
  assert.equal(retired.code, app._shareCode);
  assert.deepEqual(retired.sessions, ['old']);
  app._retiredShareSessions = new Set(retired.sessions);
  app._shareGuestSessions = new Map([['22222222', '']]);
  const joins = [];
  app._acceptShareGuest = msg => joins.push(msg.session);
  const sourceBody = source.slice(source.indexOf('  _onShareMessage('), source.indexOf('  _onShareLobby('));
  const receive = new Function('shareClientMatch', 'return ({' + sourceBody + '})._onShareMessage')(shareClientMatch);
  const { protocolVersion, clientVersion } = app._shareLobby;
  const old = { from: '22222222', session: 'old', protocolVersion, clientVersion };
  receive.call(app, { ...old, t: 'join' });
  receive.call(app, { ...old, t: 'ready', ready: true });
  assert.equal(app._shareLobby.seats[1].ready, false);
  receive.call(app, { ...old, session: 'fresh', t: 'join' });
  receive.call(app, { ...old, t: 'join' });
  assert.deepEqual(joins, ['fresh']);
  assert.equal(app._shareGuestSessions.get(old.from), 'fresh');
});
