import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createShareRelayPeer} from '../src/share-bus.js';
import {guestCommand} from '../src/multiplayer-command.js';
import {HeroPad} from '../src/hero-pad.js';
import {Game} from '../src/game.js';
import {TerrainField} from '../src/terrain.js';
import {guestPlayer,fieldTeam} from '../src/briarford.js';
import {withGuestRecording,buildShareReplay,replayShare} from '../src/share-replay.js';
import {levelById,SIM_DT,CONQUEST_ID} from '../src/config.js';
import {stateHash} from '../src/lockstep-hash.js';
import {hostWindowCommands} from '../src/multiplayer-windows.js';
import {adaptiveWindowTarget,consecutiveWindowCount,hasConsecutiveWindowBuffer,rememberWindow} from '../src/multiplayer-pacing.js';

// Execute the production App methods with transport/renderer boundaries
// replaced. No source-string assertions: real Game snapshots and commands run.
const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
let clock=1000;
class Peer {
 constructor(ice){this.ice=ice;this.open=false;this.sent=[];}
 async host(){return 'offer';}
 async connect(){}
 send(packet){this.sent.push(structuredClone(packet));this.deliver?.(structuredClone(packet));}
 destroy(){this.open=false;this.onClose?.();}
}
const deps={hostWindowCommands,guestPlayer,withGuestRecording,NetSession:Peer,RoomRelay:Peer,setInterval:()=>0,SIM_DT,NET_STEP:2,NET_REDUNDANCY:4,NET_HISTORY:64,NET_SPECTATOR_BUFFER:1024,NET_PACE_SLOW:.94,NET_PACE_FAST:1.06,performance:{now:()=>clock},setTimeout:()=>0,clearTimeout:()=>{},adaptiveWindowTarget,consecutiveWindowCount,hasConsecutiveWindowBuffer,rememberWindow};
function method(name){
 const start=source.search(new RegExp(`^  (?:async )?${name}\\(`,'m'));assert.ok(start>=0,`method ${name} exists`);
 const rest=source.slice(start+1),next=rest.search(/\n  (?:async )?[A-Za-z_]\w*\(/);
 const body=source.slice(start,next<0?source.length:start+1+next);
 return new Function(...Object.keys(deps),`return ({${body}
}).${name}`)(...Object.values(deps));
}
function game(snap=null){const l=levelById(1);const g=new Game(new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),'normal','scott',snap,1);if(!snap){g.foundCity(0,0);for(let i=0;i<60;i++)g.update(SIM_DT);}return g;}
function app(role,g=game()){
 const a={mpRole:role,netMode:true,game:g,paused:false,startBarrier:false,simFrame:0,acc:0,_netClockLast:clock,outbox:[],guestCmdQueues:[],peers:[],spectators:[],pendingSpectators:[],onlinePending:new Map(),inbox:new Map(),_recentWindows:[],_windowHistory:new Map(),hashes:{local:new Map()},netPrimed:true,netBufferTarget:1,netStallT:0,netDiagnostics:{},ui:{setWaiting(){},showBanner(){},setNetworkDiagnostics(){}},lobby:{iceServers:[{urls:'turn:qa.invalid'}],async signal(){}},_refreshDiagnosticsUI(){},_attachNetDiagnostics(){},_stateHash(){return stateHash(this.game);}};
 for(const name of ['_acceptSpectator','_broadcastSpectators','_advanceNetSim','_windowsBuffered','_broadcastFast','_requestMissingWindow','_showGuestWait','_canRetryGuestSync','_canAskForSnapshot','_askForSnapshot','issue'])a[name]=method(name);
 // This hook only exists after the production regression is fixed.
 if(source.includes('  _startPendingSpectators('))a._startPendingSpectators=method('_startPendingSpectators');
 return a;
}
function step(a,windows=1){for(let i=0;i<windows;i++){a.acc=SIM_DT*2+.000001;a._netClockLast=clock;a._advanceNetSim();}}
async function connect(host){await host._acceptSpectator({from:'qa-watcher',name:'QA'});const p=host.onlinePending.get('qa-watcher');p.open=true;p.onOpen();return p;}

test('the Conquest host sends, records and recovers the same ordered input window', () => {
  const level = levelById(CONQUEST_ID);
  const roster = fieldTeam(['sniper', 'sven'], 'normal', true);
  const game = new Game(new TerrainField(level.seed, level.theme, level), 'normal',
    roster, null, level.id, 'campaign', { rngSeed: 911 });
  game.inputLog = [];
  const host = app('host', game);
  const guests = [], watchers = [];
  host._broadcastFast = packet => guests.push(packet);
  host._broadcastSpectators = packet => watchers.push(packet);
  host.guestCmdQueues = [[]];
  for (let w = 0; w < 4; w++) {
    host.issue({ t: 'hhalt', p: 0, k: 'stop' });
    host.guestCmdQueues[0].push({ t: 'hhalt', p: 2, k: 'hold' });
    step(host);
    const sent = guests[w].c;
    assert.deepEqual(sent.map(c => c.p), w % 2 ? [2, 0] : [0, 2]);
    assert.deepEqual(host.guestCmdQueues, [[]]);
    assert.deepEqual(host.outbox, []);
    assert.deepEqual(sent, watchers[w].c);
    assert.deepEqual(sent, host._windowHistory.get(w));
    assert.deepEqual(sent, game.inputLog.filter(([step]) => step === w * 2).map(([, cmd]) => cmd));
    if (w) assert.deepEqual(guests[w].p.at(-1), [w - 1, guests[w - 1].c]);
  }
  assert.equal(replayShare(buildShareReplay(game)).status, 'verified');
});

function fieldPlayer(role, game) {
  return Object.assign(app(role,game), {
    _releaseBattleInput:method('_releaseBattleInput'), _cancelAim(){}, _paintSelectBox(){},
    myPlayer:role === 'host' ? 0 : 2, keys:new Set(['d']), lastDir:{x:1,z:0,s:true},
  });
}
function crossing() {
  const level = levelById(CONQUEST_ID);
  const roster = fieldTeam(['rowan','iska'], 'normal', true);
  const g = new Game(new TerrainField(level.seed,level.theme,level), 'normal',
    roster, null, level.id, 'campaign', {rngSeed:36447});
  g.inputLog = [];
  return g;
}

test('the Conquest heartbeat recovers a lost march before any host receipt arrives', () => {
  const game = crossing(), host = fieldPlayer('host',game), guest = fieldPlayer('guest',crossing());
  const queue = [];
  host.guestCmdQueues = [queue];
  let time = 0;
  const sender = guest.net = createShareRelayPeer('host', () => time);
  const receiver = createShareRelayPeer('guest', () => time);
  sender.markOpen();
  receiver.markOpen();
  const packets = [];
  sender._emit = packet => { if (packet.t === 'cmd') packets.push(structuredClone(packet)); };
  receiver.onMessage = m => queue.push(guestCommand(m.c,2,4,game));
  const north = {t:'horder',p:2,k:'attack',x:40,z:23.5};
  guest._recoveryId = method('_recoveryId');
  guest._heroRoute = { issued() {} };
  guest.issue(north);
  assert.equal(packets.length,1);
  // Drop the first packet and withhold all windows. Multiple render and
  // worker ticks inside the same interval must not flood the relay.
  time = 140;
  step(guest);
  assert.equal(packets.length,1);
  time = 160;
  step(guest,2);
  assert.equal(packets.length,2);
  receiver.deliver(packets[1]);
  receiver.deliver(packets[0]);
  assert.deepEqual(queue,[north]);
  step(host);
  assert.equal(game.inputLog.filter(([,c]) => c.t === 'horder').length,1);
  time = 2001;
  step(guest);
  assert.equal(packets.length,2,'an expired click must not be sent by the heartbeat');
  receiver._emit = window => sender.deliver(window);
  receiver.sendFast({t:'w',w:0,c:[north]});
  assert.equal(replayShare(buildShareReplay(game)).status,'verified');
});

test('Conquest blur releases both sides on the worker clock without another draw', () => {
  const game = crossing(), host = fieldPlayer('host',game), guest = fieldPlayer('guest',crossing());
  host.guestCmdQueues = [[]];
  const sender = guest.net = createShareRelayPeer('east'), receiver = createShareRelayPeer('west');
  sender.markOpen();
  receiver.markOpen();
  sender._emit = packet => receiver.deliver(packet);
  receiver.onMessage = m => host.guestCmdQueues[0].push(guestCommand(m.c,2,4,game));
  for (const player of [host,guest]) player.issue({ t:'hdir', p:player.myPlayer, ...player.lastDir });
  step(host);
  // A repair can reset the guest's local input before the host receipt.
  guest.lastDir = { x:0, z:0, s:false };
  const actors = [game.heroes[0], game.heroes[2]];
  const positions = actors.map(h => h.x);
  for (const player of [host,guest]) {
    player._heroPad = new HeroPad();
    player._heroPad.armed = true;
    player._releaseBattleInput();
    assert.equal(player._heroPad.armed,false, 'a held stick must return to center after focus changes');
    player._releaseBattleInput(); // blur and visibilitychange may both fire
    assert.equal(player.keys.size,0);
    assert.deepEqual(player.lastDir,{x:0,z:0,s:false});
  }
  assert.deepEqual(sender.pendingDirection,{x:0,z:0,s:false});
  assert.ok(actors.every(h => h.mx === 1), 'only the host window may change simulation input');
  step(host,15);
  assert.deepEqual(actors.map(h => h.x),positions);
  assert.ok(actors.every(h => !h.mx && !h.mz && !h.sprint));
  assert.deepEqual(game.inputLog.map(([tick,c]) => [tick,c.p,c.x]),[[0,0,1],[0,2,1],[2,2,0],[2,0,0]]);
  assert.equal(replayShare(buildShareReplay(game)).status,'verified');
});

test('losing focus leaves a click march intact and a closed guest ready to release on repair', () => {
  const game = crossing(), host = fieldPlayer('host',game), guest = fieldPlayer('guest',game);
  const command = { t:'horder', p:0, x:35, z:39, k:'move' };
  host.outbox.push(command);
  host._releaseBattleInput();
  step(host);
  assert.equal(game.hero.orderKind,'move');
  assert.equal(game.hero.orderX,command.x);
  const sent = [];
  guest._releaseBattleInput(); // no transport during replacement
  assert.equal(guest.lastDir.x,1);
  guest.net = { open:false, send:packet => sent.push(packet) };
  guest._releaseBattleInput();
  assert.equal(guest.lastDir.x,1);
  guest.net.open = true;
  guest.net.send = () => { throw new DOMException('closing','InvalidStateError'); };
  guest._releaseBattleInput();
  assert.equal(guest.lastDir.x,1);
  guest.net.send = packet => sent.push(packet);
  guest._releaseBattleInput();
  assert.deepEqual(sent,[{t:'cmd', c:{t:'hdir', p:2, x:0, z:0, s:false}}]);
});

test('blur never adds a worker command to practice, Watch, finished games or other modes', () => {
  for (const extra of [
    {netMode:false, _practice:{waiting:true}}, {mpRole:'spectator'}, {replay:{}},
    {game:{conquest:{},over:true}}, {game:{}},
  ]) {
    const player = Object.assign(fieldPlayer('host',{conquest:{}}), extra);
    player.issue = () => assert.fail('unexpected order');
    player._releaseBattleInput();
    assert.equal(player.keys.size,0);
  }
});

test('Watch receives a boundary snapshot then all buffered/live command windows without a player seat',async()=>{
 const host=app('host');host.simFrame=1;const peer=await connect(host);
 host.acc=SIM_DT+.000001;host._advanceNetSim();assert.equal(peer.sent.length,0,'snapshot must not freeze halfway through a command window');
 host.outbox=[{t:'hdir',p:0,x:1,z:0,s:false}];step(host);
 const start=peer.sent.find(p=>p.t==='spectateStart');assert.ok(start,'open spectator must receive its initial snapshot');assert.equal(start.frame,2);assert.deepEqual(peer.ice,host.lobby.iceServers);
 assert.equal(peer.sent.filter(p=>p.t==='w').length,0,'windows bank while assets load');step(host,4);
 const watcher=app('spectator',game(start.snap));watcher.simFrame=start.frame;watcher.net={send(){}};
 peer.deliver=p=>{if(p.t==='w')watcher.inbox.set(p.w,p.c);};
 peer.onMessage({t:'cmd',c:{t:'hdir',p:0,x:-1,z:0,s:false}});
 peer.onMessage({t:'spectateReady',frame:start.frame-2});assert.equal(host.spectators.length,0,'stale ready cannot activate stream');
 peer.onMessage({t:'spectateReady',frame:start.frame});assert.equal(host.spectators.length,1);assert.equal(host.peers.length,0);assert.equal(host.guestCmdQueues.length,0);
 step(host,3);while(watcher.simFrame<host.simFrame)step(watcher);
 assert.deepEqual(watcher.game.snapshot(),host.game.snapshot(),'snapshot and each command window apply exactly once');
 const before=watcher.game.snapshot();watcher.issue({t:'hdir',p:0,x:-1,z:0,s:false});assert.deepEqual(watcher.game.snapshot(),before,'watch controls cannot change gameplay');
 peer.destroy();assert.equal(host.spectators.length,0);assert.equal(host.pendingSpectators.length,0);
});

test('slow Watch loading is bounded and retries only after the old restore acknowledges',async()=>{
 const host=app('host'),peer=await connect(host);step(host);
 const original=peer.sent[0],rec=host.pendingSpectators[0];
 for(let w=1;w<=deps.NET_SPECTATOR_BUFFER+5;w++)host._broadcastSpectators({t:'w',w,c:[],p:[]});
 assert.ok(rec.overflow);assert.ok(rec.buffer.length<=deps.NET_SPECTATOR_BUFFER);
 assert.equal(peer.sent.filter(p=>p.t==='spectateStart').length,1,'do not start concurrent snapshot restores');
 peer.onMessage({t:'spectateReady',frame:original.frame});assert.equal(host.spectators.length,0);
 step(host);const retry=peer.sent.filter(p=>p.t==='spectateStart').at(-1);assert.ok(retry.frame>original.frame);assert.equal(rec.overflow,false);
 peer.onMessage({t:'spectateReady',frame:original.frame});assert.equal(host.spectators.length,0);
 peer.onMessage({t:'spectateReady',frame:retry.frame});assert.equal(host.spectators.length,1);
 const last=peer.sent.length;peer.onMessage({t:'needWindow',w:retry.frame/2});assert.equal(peer.sent.length,last+1);assert.equal(peer.sent.at(-1).w,retry.frame/2);
});

test('spectator startup restores the snapshot frame before requesting buffered windows',async()=>{
 const watcher=app('spectator');watcher._onGuestMsg=method('_onGuestMsg');
 let complete;const loading=new Promise(resolve=>{complete=resolve;});let ready=null;
 watcher.startGame=async(diff,key,mp,snap)=>{assert.equal(mp.role,'spectator');await loading;watcher.game=game(snap);watcher.simFrame=0;watcher.inbox=new Map();};
 watcher.net={send:m=>{ready=m;}};
 const start={t:'spectateStart',snap:game().snapshot(),frame:48};
 const pending=watcher._onGuestMsg(start);assert.equal(ready,null);
 complete();await pending;assert.equal(watcher.simFrame,48);assert.deepEqual(ready,{t:'spectateReady',frame:48});
 await watcher._onGuestMsg({t:'w',w:24,c:[{t:'cast',p:0}],p:[]});assert.equal(watcher.inbox.get(24)[0].t,'cast');
});

test('guest pacing preserves jitter behavior and counts only consecutive windows', () => {
  for (const [windows, rate] of [[2, .94], [3, 1], [5, 1.06], [11, 1.4], [20, 2], [35, 3]]) {
    const guest = app('guest', { exec() {}, update() {} });
    guest.netBufferTarget = 3;
    // Later windows beyond a hole must never accelerate the simulation.
    for (let w = 0; w < 100; w++) if (w !== windows) guest.inbox.set(w, []);
    clock += SIM_DT * 1000;
    guest._advanceNetSim();
    const advanced = guest.simFrame + guest.acc / SIM_DT;
    assert.ok(Math.abs(advanced - rate) < 1e-6, `${windows} banked windows step at ${rate}x, got ${advanced}`);
  }
});

test('a short final buffer drains after jitter grace without skipping missing windows or overshooting the result', () => {
  for (const role of ['guest','spectator']) {
    const commands=[], requests=[];
    let hp=80;
    const game={
      over:false, exec(c){ commands.push(c.id); },
      update(){ hp-=20; if (!hp) this.over=true; },
    };
    const client=app(role,game);
    client._recoveryId=method('_recoveryId');
    Object.assign(client,{net:{send:m=>requests.push(m)},simFrame:7040,netPrimed:false,netBufferTarget:3});
    client.inbox.set(3520,[{id:1}]);
    client.inbox.set(3522,[{id:3}]); // future traffic cannot fill the hole at 3521
    clock+=100;
    client._advanceNetSim();
    assert.equal(hp,80,'still buffering during ordinary jitter');
    clock+=2000;
    client._advanceNetSim();
    assert.equal(client.simFrame,7042,'execute only the available input');
    assert.equal(hp,40);
    assert.ok(requests.some(m=>m.t==='needWindow' && m.w===3521));
    client.inbox.set(3521,[{id:2}]);
    clock+=100;
    client._advanceNetSim();
    clock+=2000;
    client._advanceNetSim();
    assert.equal(client.simFrame,7044);
    assert.equal(hp,0);
    assert.deepEqual(commands,[1,2]);
  }
});

test('a long restore backlog executes every command, tick and hash within the pump cap', () => {
  let ticks = 0;
  const commands = [], hashes = [];
  const guest = app('guest', {
    exec(command) { commands.push([ticks, command.id]); },
    update(dt) { assert.equal(dt, SIM_DT); ticks++; },
  });
  guest.net = { send(message) { if (message.t === 'h') hashes.push([message.w, message.h]); } };
  guest._stateHash = () => ticks;
  guest.netBufferTarget = 3;
  // 64 seconds queued. A 10 FPS guest must repay most of it within 35s.
  const windows = 960;
  for (let w = 0; w < windows; w++) guest.inbox.set(w, [{ id: w }]);
  for (let frame = 0; frame < 350; frame++) {
    for (let w = windows + Math.floor(frame * 1.5); w < windows + Math.floor((frame + 1) * 1.5); w++) {
      guest.inbox.set(w, [{ id: w }]);
    }
    const previous = ticks;
    // One late pump at the start would otherwise run more than ten ticks.
    clock += frame === 0 ? 160 : frame === 1 ? 40 : 100;
    guest._advanceNetSim();
    if (frame === 0) assert.equal(ticks, 10);
    assert.ok(ticks - previous <= 10, 'at most ten fixed ticks per pump');
  }
  const gap = windows * 2 + 35 * 30 - ticks;
  assert.ok(gap >= 0 && gap <= 45, `guest is still ${gap} frames behind`);
  assert.equal(ticks, guest.simFrame);
  assert.deepEqual(commands, Array.from({ length: Math.ceil(ticks / 2) }, (_, i) => [i * 2, i]));
  assert.deepEqual(hashes, Array.from({ length: Math.floor((ticks - 1) / 60) }, (_, i) => [(i + 1) * 30, (i + 1) * 60]));
});

test('reloaded guest drains a loading backlog promptly without skipping commands or diverging',()=>{
 const host=app('host');const guest=app('guest',game(host.game.snapshot()));
 guest.net={send(){}};guest.netBufferTarget=3;guest.netPrimed=false;
 host.peers=[{sendFast(packet){guest.inbox.set(packet.w,structuredClone(packet.c));}}];
 const advance=()=>{clock+=1000/30;host._advanceNetSim();};
 // Snapshot reconstruction takes ten seconds while the host keeps playing.
 for(let i=0;i<300;i++){
  if(i===150)host.outbox.push({t:'hdir',p:0,x:1,z:0,s:false});
  advance();
 }
 guest._netClockLast=clock;
 for(let i=0;i<900;i++){advance();guest._advanceNetSim();}
 assert.ok(host.simFrame-guest.simFrame<=45,`rejoin still ${host.simFrame-guest.simFrame} frames behind after 30 seconds`);
 const hostHashes=new Map(host._hashLog);
 const shared=guest._hashLog.filter(([frame])=>hostHashes.has(frame));
 assert.ok(shared.length>=3,'compare multiple actual simulation boundaries');
 for(const [frame,hash] of shared)assert.equal(hash,hostHashes.get(frame),`state diverged at ${frame}`);
 assert.ok(guest.simFrame<=host.simFrame,'catch-up cannot overtake the host');
});


test('an established guest can ask its peer for a snapshot without a share link', () => {
 const guest = app('guest');
 const sent = [];
 guest.net = { open: true, send: message => sent.push(message) };
 assert.equal(guest._askForSnapshot(false), true);
 assert.deepEqual(sent, [{ t: 'snap' }]);
 assert.equal(guest._askForSnapshot(false), false, 'automatic retries are throttled');
 guest._resyncing = true;
 guest._preparingBattlefield = true;
 assert.equal(guest._askForSnapshot(true, { manual: true }), false, 'an in-flight restore keeps its window buffer');
 assert.equal(sent.length, 1);
});

test('A public room reports the final seat on disconnect and ignores an obsolete relay', async () => {
  const { seatConquestGuests } = await import('../src/briarford.js');
  const messages = [];
  const host = app('host', { msg: message => messages.push(message) });
  Object.assign(host, {
    netMode: false, guestHeroes: [], guestNames: [], peerUserIds: [],
    _onKnock: method('_onKnock'), _roomRosterFromGame() {}, _syncSetupRoster() {},
  });
  const players = ['a','b','c'].map((user_id, index) => ({ user_id, seat: index + 2 }));
  Object.assign(host.lobby, {
    me: { id: 'host' }, game: { id: 'room', _players: players },
    async refreshCurrentGameBounded() {}, touchGame() {},
  });
  host.ui.onlineStatus = () => {};
  for (const from of ['c','a','b']) {
    await host._onKnock({ from });
    await host.onlinePending.get(from).onOpen();
  }
  const peer = host.peers[0];
  seatConquestGuests(host);
  host.netMode = host.startBarrier = true;
  host.startReadyGuests = new Set([0, 1, 2]);
  peer.destroy();
  assert.deepEqual([...host.startReadyGuests], [0, 1]);
  assert.match(messages[0], /Player 4 disconnected/);
  host.peers[2] = new Peer();
  host.startReadyGuests.add(2);
  peer.destroy();
  assert.equal(messages.length, 1);
  assert.equal(host.startReadyGuests.size, 3);

  // Restore the occupant of P4 through the real public relay handshake.
  const level = levelById(CONQUEST_ID);
  const roster = fieldTeam(['sniper','john','tiger','sven'],'normal');
  const game = new Game(new TerrainField(level.seed,level.theme,level),'normal',
    roster,null,level.id,'campaign',{rngSeed:3451});
  game.inputLog = [];
  game.exec({t:'horder',p:3,k:'attack',x:40,z:40.5});
  for (let i=0;i<90;i++) game.update(SIM_DT);
  Object.assign(host,{game,simFrame:game.steps,_guestPlayer:method('_guestPlayer'),_sharedMatchFields:()=>({})});
  host.peers[2] = peer;
  await host._onKnock({from:'c'});
  const link=host.onlinePending.get('c');
  await link.onOpen();
  assert.equal(host.startReadyGuests.size,3,'replacing the relay must not fire a second disconnect');
  const [packet]=link.sent;
  assert.equal(packet.you,3);
  assert.equal(packet.awaitStart,true);
  assert.equal(packet.frame,90);
  assert.deepEqual(packet.recording,game.inputLog);
  const copy = new Game(new TerrainField(level.seed,level.theme,level),'normal',
    roster,packet.snap,level.id,'campaign',{rngSeed:3451});
  copy.inputLog=packet.recording;
  assert.equal(stateHash(copy),stateHash(game));
  assert.equal(replayShare(buildShareReplay(copy)).status,'verified');
});

for (const delay of [450, 750, 1000]) test(`guest drains batched heartbeats after ${delay}ms renders`, () => {
  const inputs = [];
  const guest = app('guest', { exec(c){inputs.push(c.w);}, update(){} });
  guest.net = { send(){} };
  guest.netBufferTarget = 3;
  guest._stateHash = () => guest.simFrame;
  // Thirty-three seconds of history, then the host sends 15 windows/s.
  // Slow draws group worker heartbeats, even on the same wall clock tick.
  let sent = 0;
  for (let batch = 1; batch * delay <= 90000; batch++) {
    const target = 496 + Math.floor(batch * delay / 1000 * 15);
    while (sent < target) {
      guest.inbox.set(sent,[{w:sent}]);
      sent++;
    }
    clock += delay;
    for (let pump = 0; pump < Math.floor(delay / 67); pump++) {
      const previous = guest.simFrame;
      guest._advanceNetSim();
      assert.ok(guest.simFrame - previous <= 10);
    }
  }
  const gap = sent * 2 - guest.simFrame;
  assert.ok(gap >= 0 && gap <= 45, `a delayed guest is still ${gap} ticks behind`);
  assert.deepEqual(inputs,Array.from({length:Math.ceil(guest.simFrame/2)},(_,i)=>i));
});
