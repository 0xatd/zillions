import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import { fieldTeam, guestPlayer } from '../src/briarford.js';
import { castleSideResult } from '../src/castle-relations.js';
import { buildShareReplay, replayShare, withGuestRecording } from '../src/share-replay.js';
import { applyHeroPad, readHeroPad } from '../src/hero-pad.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { isHeld, normalizeBinds } from '../src/keybinds.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { createShareRelayPeer } from '../src/share-bus.js';
const src=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
function endpoints(){
 let now=50000;
 const clock={now:()=>now},tick=ms=>now+=ms;
 function method(name){
  const begin=src.search(new RegExp('^  (?:async )?'+name+'\\(','m'));
  const tail=src.slice(begin+1),end=tail.search(/\n  (?:async )?[A-Za-z_]\w*\(/);
  const deps = { Date:clock, performance:clock, NET_STEP:2, guestPlayer, withGuestRecording, guestCommand, castleSideResult, isHeld, readHeroPad, applyHeroPad, document:{} };
  return new Function(...Object.keys(deps),'return ({'+src.slice(begin,begin+1+end)+'\n}).'+name)(...Object.values(deps));
 }
 const guestPackets=[],share=[],hostPackets=[];
 const peer={send:m=>hostPackets.push(m),sendFast:m=>hostPackets.push(m)};
 const host={peers:[peer],netMode:true,game:{snapshot:()=>({diff:'normal'})},_windowHistory:new Map(),simFrame:180,_sharedMatchFields:()=>({})};
 const guest={_sharedMatch:m=>m,mpRole:'guest',_shareCode:'abc',net:{send:m=>guestPackets.push(m)},_sharePublish:m=>share.push(m),ui:{setWaiting(){},showBanner(){}},loads:0,async startGame(){this.loads++}};
 for(const n of ['_guestPlayer','_onHostMsg','_sendGuestResync'])host[n]=method(n);
 for(const n of ['_onGuestMsg','_shareSendCatchup','_teardownShare','_cancelGuestRestore','_leaveOnlineRoom','_handleRoomClosed','_requestMissingWindow','_canAskForSnapshot','_askForSnapshot','_finishRecovery','_recoveryId'])guest[n]=method(n);
 return {host,guest,guestPackets,hostPackets,share,tick,method};
}
test('a returning Conquest guest can recover the last tick after the Keep falls', async () => {
  const {host,guest,hostPackets,tick,method} = endpoints();
  const level = levelById(CONQUEST_ID);
  const roster = fieldTeam(['tynor','scott'], 'normal');
  const make = snap => new Game(new TerrainField(level.seed, level.theme, level),
    'normal', roster, snap, level.id, 'campaign', { rngSeed: 991 });
  const game = make();
  game.inputLog = [];
  const {x,z} = game.conquest.sites[1];
  for (const p of [0,1]) game.exec({ t:'horder', p, k:'attack', x, z });
  while (!game.over && game.steps < 10000) game.update(SIM_DT);
  assert.equal(game.over, true);
  const id = '22222222', from = { from:id, session:'current', t:'catchup' };
  const lobby = { hostId:'11111111', code:'abc2345678', started:true, custom:true, expiresAt:120000,
    seats:[{host:true,id:'11111111'}, {id}] };
  Object.assign(host, { game, simFrame:game.steps, mpRole:'host', _customBattle:true,
    _shareSelf:lobby.hostId, _shareCode:lobby.code, _shareLobby:lobby, _shareGuestSessions:new Map([[id,from.session]]),
    guestCmdQueues:[[]], guestNames:['Guest'], ui:{showBanner(){}},
  });
  for (const name of ['_canRestoreSharePeer','_canInviteRematch','_onShareMessage','_bindSharePeer']) {
    host[name] = method(name);
  }
  const peer = { ...host.peers[0], shareId:id, relay:true, open:true };
  host.peers[0].shareId = id;
  assert.equal(host._canRestoreSharePeer('stranger'), false);
  host._onShareMessage({ ...from, session:'retired' });
  lobby.closed = true;
  host._onShareMessage(from);
  lobby.closed = false;
  assert.equal(hostPackets.length, 0);
  host._bindSharePeer(peer, id);
  assert.equal(host.peers[0], peer);
  const lost = hostPackets.shift();
  assert.equal(lost.frame, game.steps);
  // Miss the packet on bind, then ask on the existing session after loading.
  tick(2000);
  host._onShareMessage(from);
  host._onShareMessage(from);
  assert.equal(hostPackets.length, 1);
  Object.assign(guest, { _shareLobby:lobby, _customBattle:true,
    async startGame(diff, key, mp, snap) {
      this.loads++;
      this.myPlayer = mp.myPlayer;
      this.game = make(snap);
      this.game.inputLog = mp.recording;
    },
  });
  await guest._onGuestMsg(JSON.parse(JSON.stringify(hostPackets[0])));
  await new Promise(setImmediate);
  assert.equal(guest.myPlayer, 1);
  assert.equal(guest.inbox.size, 0);
  assert.deepEqual(guest.game.inputLog, game.inputLog);
  assert.equal(guest.simFrame, game.steps);
  assert.equal(guest.game.over, true);
  assert.equal(guest.game.won, game.won);
  assert.equal(guest.game.events.filter(e => e.type === (game.won ? 'victory' : 'defeat')).length, 1);
  assert.deepEqual(buildShareReplay(guest.game), buildShareReplay(game));
  assert.equal(replayShare(buildShareReplay(guest.game)).status, 'verified');
  await guest._onGuestMsg(lost);
  assert.equal(guest.loads, 1, 'a late packet cannot restart the result');
});

test('rejoining compares keys with the restored guest movement, without canceling click orders', async () => {
  const level = levelById(CONQUEST_ID);
  const binds = normalizeBinds();
  for (const [players, opponents] of [[2,false], [3,false], [4,false], [2,true]]) {
    const idx = players - 2, p = opponents ? 2 : players - 1;
    const roster = fieldTeam(['sniper','tiger','sven','danny'].slice(0, players), 'normal', opponents);
    const make = snap => new Game(new TerrainField(level.seed, level.theme, level),
      'normal', roster, snap, level.id, 'campaign', { rngSeed: 911 });
    for (const input of ['released', 'held', 'click']) {
      const {host, guest, hostPackets, guestPackets, method} = endpoints();
      host.game = make();
      host.game.inputLog = [];
      host.peers[idx] = host.peers[0];
      host.guestCmdQueues = Array.from({length: players - 1}, () => []);
      host.game.exec(input === 'click' ? {t:'horder', p, k:'move', x:40, z:40}
        : {t:'hdir', p, x:-1, z:0, s:true});
      host.game.update(SIM_DT);
      host.simFrame = host.game.steps;
      host._sendGuestResync(idx);
      assert.equal(hostPackets[0].you, p);
      Object.assign(guest, {
        _customBattle:true, netMode:true, lastDir:{x:0,z:0,s:false},
        binds:() => binds, keys:new Set(input === 'held' ? [binds.move_left, binds.sprint] : []),
        issue:method('issue'), _updateHeroInput:method('_updateHeroInput'),
        async startGame(diff, key, mp, snap) { this.myPlayer = mp.myPlayer; this.game = make(snap); },
      });
      await guest._onGuestMsg(hostPackets[0]);
      await new Promise(setImmediate);
      guest._updateHeroInput();
      guest._updateHeroInput();
      if (input === 'click') {
        assert.deepEqual(guestPackets, []);
        assert.equal(guest.game.heroes[p].orderKind, 'move');
        continue;
      }
      if (input === 'held') {
        assert.deepEqual(guestPackets, [], 'still holding the same direction needs no fresh command');
        guest.keys.clear();
        guest._updateHeroInput();
        guest._updateHeroInput();
      }
      assert.deepEqual(guestPackets, [{t:'cmd', c:{t:'hdir', p, x:0, z:0, s:false}}]);
      assert.equal(guest.game.heroes[p].mx, -1, 'only a host window may change movement');
      host._onHostMsg(idx, guestPackets[0]);
      const [release] = host.guestCmdQueues[idx];
      host.game.exec(release);
      host.game.update(SIM_DT);
      assert.equal(host.game.heroes[p].mx, 0);
      assert.equal(host.game.heroes[p].sprint, false);
      assert.equal(replayShare(buildShareReplay(host.game)).status, 'verified');
    }
  }
});
for (const receipt of ['before','during','after']) {
  test(`a key released during repair stops a direction acknowledged ${receipt} the restore`, async () => {
    const { host, guest, method } = endpoints();
    const level = levelById(CONQUEST_ID);
    const roster = fieldTeam(['sniper', 'tiger'], 'normal', false);
    const make = snap => new Game(new TerrainField(level.seed, level.theme, level),
      'normal', roster, snap, level.id, 'campaign', { rngSeed:911 });
    host.game = make();
    host.guestCmdQueues = [[]];
    const peer = createShareRelayPeer('guest'), net = createShareRelayPeer('host');
    peer.onMessage = m => host._onHostMsg(0, m);
    peer.markOpen();
    net.markOpen();
    const packets = [];
    net._emit = packet => packets.push(packet);
    Object.assign(guest, {
      _customBattle:true, net, netMode:true, myPlayer:1, game:make(), lastDir:{ x:0, z:0, s:false },
      binds:() => normalizeBinds(), keys:new Set([normalizeBinds().move_left]),
      issue:method('issue'), _updateHeroInput:method('_updateHeroInput'),
      async startGame(diff, key, mp, snap) {
        this.game = make(snap);
        this.lastDir = { x:0, z:0, s:false };
        this.keys.clear();
        if (receipt === 'during') acknowledge();
      },
    });
    guest._updateHeroInput();
    const snap = host.game.snapshot();
    peer.deliver(packets[0]);
    const acknowledge = () => net.deliver({ t:'w', w:0, c:[], p:[], cmdAck:1 });
    if (receipt === 'before') acknowledge();
    await guest._onGuestMsg({ t:'resync', frame:0, you:1, snap });
    await new Promise(setImmediate);
    if (receipt === 'after') acknowledge();
    guest._updateHeroInput();
    guest._updateHeroInput();
    assert.equal(packets.length, 2);
    peer.deliver(packets[1]);
    assert.deepEqual(host.guestCmdQueues[0].map(c => c.x), [-1,0]);
    for (const c of host.guestCmdQueues[0]) host.game.exec(c);
    assert.equal(host.game.heroes[1].mx, 0);
  });
}

test('a numbered catch-up restores the East human and passes the complete recording through once',async()=>{
 const {host,guest,hostPackets}=endpoints();
 const inputLog=[[82,{t:'callPost',p:2,site:1}]];
 Object.assign(host.game,{inputLog,conquest:{},heroSetups:[{}, {computer:'normal'}, {human:true}, {computer:'normal'}]});
 guest._pendingRecovery='11111111-2222-3333-4444-555555555555';
 host._sendGuestResync(0,guest._pendingRecovery);
 assert.equal(hostPackets[0].you,2);
 let restores=0;
 guest.startGame=async (diff,key,mp)=>{ restores++; assert.deepEqual(mp.recording,inputLog); };
 await guest._onGuestMsg(hostPackets[0]); await new Promise(setImmediate);
 await guest._onGuestMsg(hostPackets[0]);
 assert.equal(restores,1);
});
test('lost request/response retry without duplicate costly rebuilds; lost ACK is safe',async()=>{
 const {host,guest,guestPackets,hostPackets,share,tick}=endpoints();
 guest._requestMissingWindow(0);const missing=guestPackets.pop(),id=missing.recovery;assert.ok(id);
 // Lose the first needWindow request. Later fallback is one ID on both transports.
 guest._askForSnapshot(false);assert.equal(share.at(-1).recovery,id);assert.equal(guestPackets.at(-1).recovery,id);
 host._onHostMsg(0,guestPackets.at(-1));host._sendGuestResync(0,share.at(-1).recovery);assert.equal(hostPackets.length,1);
 tick(5999);host._onHostMsg(0,missing);assert.equal(hostPackets.length,1);
 // Lose first response entirely. Repeated window-gap request at TTL returns a fresh response.
 tick(1);host._onHostMsg(0,missing);assert.equal(hostPackets.length,2);const good=hostPackets[1];assert.equal(good.recovery,id);
 await guest._onGuestMsg(good);await new Promise(setImmediate);assert.equal(guest.loads,1);assert.equal(guest.simFrame,180);
 const ack=guestPackets.at(-1);assert.deepEqual(ack,{t:'snapDone',recovery:id});
 // Lost ACK permits a later resend, but guest no longer accepts it.
 tick(6000);host._onHostMsg(0,missing);assert.equal(hostPackets.length,3);
 await guest._onGuestMsg(hostPackets[2]);assert.equal(guest.loads,1);
 host._onHostMsg(0,ack);tick(6000);host._onHostMsg(0,missing);assert.equal(hostPackets.length,3);
 guest._requestMissingWindow(96);assert.notEqual(guest._pendingRecovery,id);
 await guest._onGuestMsg(hostPackets[0]);assert.equal(guest.loads,1,'superseded response cannot overwrite a newer recovery');
});
test('untagged fresh-page catchup still restores; old page tagged reply does not',async()=>{
 const {host,guest,hostPackets}=endpoints();
 await guest._onGuestMsg({t:'resync',recovery:crypto.randomUUID()});assert.equal(guest.loads,0);
 host._sendGuestResync(0);await guest._onGuestMsg(hostPackets[0]);await new Promise(setImmediate);
 assert.equal(guest.loads,1);assert.equal(guest.simFrame,180);
});

test('a slow reload banks windows without restarting the battlefield on a catch-up response', async () => {
  const { guest, tick, share } = endpoints();
  guest._shareSelf = 'guest';
  guest._shareLobby = { started: true, seats: [{ id: 'guest' }] };
  let finish;
  guest.startGame = () => {
    guest.loads++;
    return new Promise(resolve => { finish = resolve; });
  };
  const snapshot = { t: 'resync', snap: { diff: 'normal' }, you: 1, frame: 180 };
  await guest._onGuestMsg(snapshot);
  await guest._onGuestMsg({ t: 'w', w: 90, c: [{ t: 'stance', s: 'follow' }] });
  tick(11000); // A cold page still fetching assets after the ordinary repair timeout.
  guest._shareSendCatchup();
  assert.equal(share.length, 0, 'do not request another snapshot during loading');
  await guest._onGuestMsg({ ...snapshot, frame: 510 });
  assert.equal(guest.loads, 1, 'a second in-flight reply cannot restart loading');
  finish();
  await new Promise(setImmediate);
  assert.equal(guest.simFrame, 180);
  assert.deepEqual(guest.inbox.get(90), [{ t: 'stance', s: 'follow' }]);
  assert.equal(guest._resyncing, false);
});

test('a stalled reload can still request another snapshot after the loading deadline', async () => {
  const { guest, tick, share } = endpoints();
  guest._shareSelf = 'guest';
  guest._shareLobby = { started: true, seats: [{ id: 'guest' }] };
  guest.startGame = () => new Promise(() => {});
  await guest._onGuestMsg({ t: 'resync', snap: { diff: 'normal' }, you: 1, frame: 180 });
  tick(91000);
  guest._shareSendCatchup();
  assert.deepEqual(share, [{ t: 'catchup' }]);
});

test('a timed-out warm repair cannot clear its replacement’s window buffer', async () => {
  const { guest, tick } = endpoints();
  const loads = [];
  guest.game = {};
  guest.startGame = () => new Promise(resolve => loads.push(resolve));
  const snapshot = { t: 'resync', snap: { diff: 'normal' }, you: 1, frame: 180 };
  await guest._onGuestMsg(snapshot);
  tick(8100);
  await guest._onGuestMsg({ ...snapshot, frame: 420 });
  assert.equal(loads.length, 2);
  await guest._onGuestMsg({ t: 'w', w: 210, c: [] });
  loads[0]();
  await new Promise(setImmediate);
  assert.equal(guest._resyncing, true);
  assert.equal(guest._resyncBuffer.has(210), true);
  loads[1]();
  await new Promise(setImmediate);
  assert.equal(guest.simFrame, 420);
  assert.deepEqual(guest.inbox.get(210), []);
});

test('an expired asset fetch cannot mount its old map or dismiss a newer load', async () => {
  const start = src.indexOf('  async startGame(');
  const end = src.indexOf('  _mountMatchView(', start);
  const startGame = new Function('isCompatibleSnapshot', 'levelById', 'inboxForMatchStart',
    'return ({' + src.slice(start, end) + '}).startGame')(() => true, () => ({}), () => new Map());
  const loading = [];
  const guideChanges = [];
  let finish;
  const app = {
    _resyncBuffer: new Map(),
    _setMatchGuide: enabled => guideChanges.push(enabled),
    _isCustomBattle: () => true,
    _cancelAim() {},
    _finishMissionIntro() {},
    _ensurePresentation() {},
    ui: { setDeploymentLoading: visible => loading.push(visible) },
    audio: { init() {} },
    _loadArt: () => new Promise(resolve => { finish = resolve; }),
  };
  const old = startGame.call(app, 'normal', null,
    { role: 'guest', myPlayer: 1, resyncBuffer: app._resyncBuffer }, { level: 1 });
  app._resyncBuffer = new Map();
  app._preparingBattlefield = true;
  finish();
  await old;
  assert.equal(app._preparingBattlefield, true);
  assert.equal(loading.at(-1), true);
  assert.deepEqual(guideChanges, [false], 'guest recovery clears the solo guide before loading');
  assert.equal(app.game, undefined);
});

test('leaving an invite during a cold load discards the old restore', async () => {
  const { guest } = endpoints();
  let finish;
  let loadVisible = true;
  guest.ui.setDeploymentLoading = on => { loadVisible = on; };
  guest._stopShareHeartbeat = () => {};
  guest.startGame = () => new Promise(resolve => { finish = resolve; });
  await guest._onGuestMsg({ t: 'resync', snap: { diff: 'normal' }, you: 1, frame: 180 });
  guest._teardownShare();
  finish();
  await new Promise(setImmediate);
  assert.equal(guest.simFrame, undefined, 'an abandoned snapshot cannot advance the guest');
  assert.equal(guest._resyncing, false);
  assert.equal(guest._resyncBuffer, null);
  assert.equal(loadVisible, false);
});

test('the established host can end an invitation while the guest is reloading it', async () => {
  const { guest, guestPackets } = endpoints();
  let reloads = 0;
  guest._customBattle = true;
  guest._reloadAfterMatch = () => { reloads++; };
  guest._stopShareHeartbeat = () => {};
  guest.ui.setDeploymentLoading = () => {};
  guest.startGame = () => new Promise(() => {});
  await guest._onGuestMsg({ t: 'resync', snap: { diff: 'normal' }, you: 1, frame: 180 });
  await guest._onGuestMsg({ t: 'customHostEnded', code: 'other' });
  assert.equal(reloads, 0);
  await guest._onGuestMsg({ t: 'customHostEnded', code: 'abc' });
  assert.equal(reloads, 1);
  assert.deepEqual(guestPackets, [{ t: 'customHostEndedAck' }]);
  assert.equal(guest._resyncBuffer, null);
});

test('account room closure and canceled rejoin both retire the pending snapshot', async () => {
  for (const action of ['close', 'leave', 'staging']) {
    const { guest } = endpoints();
    const calls = [];
    guest._shareCode = null;
    guest.peers = [];
    guest.lobby = {
      game: { status: action === 'staging' ? 'open' : 'in_game' },
      _clearRoomState: () => calls.push('clear'),
      leaveRoom: async () => calls.push('delete'),
      endGame: async () => calls.push('offline'),
    };
    guest._releaseRoomLease = () => {};
    Object.assign(guest.ui, { setDeploymentLoading() {}, showLobby() {}, onlineStatus() {} });
    let finish;
    if (action !== 'staging') {
      guest.startGame = () => new Promise(resolve => { finish = resolve; });
      await guest._onGuestMsg({ t: 'resync', snap: { diff: 'normal' }, you: 1, frame: 180 });
    }
    if (action === 'close') guest._handleRoomClosed();
    else await guest._leaveOnlineRoom();
    finish?.();
    await new Promise(setImmediate);
    assert.deepEqual(calls, [action === 'close' ? 'clear' : action === 'leave' ? 'offline' : 'delete']);
    assert.equal(guest.mpRole, null);
    assert.equal(guest.simFrame, undefined);
    assert.ok(!guest._resyncing);
  }
});
