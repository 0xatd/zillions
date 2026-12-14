import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createBrowserHub,createSupabaseHub,createShareRelayPeer} from '../src/share-bus.js';
import * as links from '../src/share-link.js';
import { CLIENT_VERSION, LOBBY_PROTOCOL_VERSION } from '../src/online.js';
import { CONQUEST_ID } from '../src/config.js';
import { replayIdFromLocation } from '../src/share-replay.js';
import { createTabSession } from '../src/tab-session.js';
const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
function method(name,next,bindings={}) {
 const code=source.slice(source.indexOf(`  ${name}(`),source.indexOf(`  ${next}(`));
 return new Function(...Object.keys(bindings),`return ({${code}}).${name.replace(/^async /, '')}`)(...Object.values(bindings));
}
test('Watch and private invites are exclusive, and in-game Back stops a later refresh from rejoining', async () => {
 const location=new URL('https://test.invalid/r/C4stL9Ab?seat=3&coop=abc2345678&custom=1&quality=high#field');
 const routeState={page:'current'};
 const history={state:routeState,replaceState(state,_,url){this.state=state;location.href=url.href}};
 const events=[];
 const bindings={...links,location,history,window:{},replayIdFromLocation,
  replayReadRequest:async id=>({ok:true,replay:{id,log:[]}}),sessionStorage:{removeItem(){}},chapterFounder:()=>true};
 const app={
  ui:{showReplayGate(){},noteGuestSession(){},_showScreen(){}},
  startReplay(replay,seat){events.push(['watch',replay.id,seat])},
  _enterShare(code){events.push(['join',code])}, _sharePublish(){}, _sharePublishLobby(){}, _teardownShare(){},
  _consumeShareLink:method('_consumeShareLink','async _enterShare',bindings),
 };
 const boot=method('async _bootFromLink','async startReplay',bindings);
 const back=method('_leaveShareLink','_onShareLinkLost',bindings);
 await boot.call(app);
 assert.deepEqual(events,[['watch','C4stL9Ab','3']]);
 assert.equal(location.href,'https://test.invalid/r/C4stL9Ab?seat=3&quality=high#field');
 const invite='https://test.invalid/?coop=abc2345678&custom=1&quality=high#field';
 for (const role of ['guest','host',null]) {
  events.length=0;
  location.href=invite;
  await boot.call(app);
  assert.deepEqual(events,[['join','abc2345678']]);
  assert.equal(location.href,invite,'normal reload can recover the existing seat');
  Object.assign(app,{mpRole:role,_shareCode:role?'abc2345678':null});
  back.call(app);
  assert.equal(location.href,'https://test.invalid/?quality=high#field');
  assert.equal(history.state,routeState);
  await boot.call(app);
  assert.equal(events.length,1,'a refresh after leaving cannot claim a seat');
 }
});

test('leaving closes signaling resources instead of leaking channels',()=>{
 let closed=0,removed=0;
 class Channel {close(){closed++} postMessage(){}}
 const local=createBrowserHub({storage:null,Channel});
 const stop=local.subscribe('abc',()=>{});stop();assert.equal(closed,1);
 const channel={on(){return this},subscribe(){return this},send(){return Promise.resolve()}};
 const relay=createSupabaseHub({channel:()=>channel,removeChannel(c){assert.equal(c,channel);removed++;}});
 relay.subscribe('abc',()=>{})();assert.equal(removed,1);
});
test('a guest sees subsequent host difficulty and mission changes',()=>{
 const id='22222222-2222-4222-8222-222222222222';
 let room=links.createLobby({code:'abc2345678',hostId:'11111111-1111-4111-8111-111111111111',hostName:'Host',hero:'scott',now:Date.now()});
 room=links.seatGuest(room,{id,name:'Guest'},Date.now()).lobby;
 let settings,rendered;
 const app={_shareCode:room.code,_shareSelf:id,_shareAnnounced:true,_shareGuestShown:true,net:{open:true},ui:{setRoomSettings(s){settings=s},showShareGuest(s){rendered=s}}};
 method('_onShareLobby','async _acceptShareGuest',{...links}).call(app,{...room,level:2,difficulty:'hard'});
 assert.equal(settings.level,2);assert.equal(settings.difficulty,'hard');
 method('_onShareLobby','async _acceptShareGuest',{...links}).call(app,{...room,level:2,difficulty:'brutal'});
 assert.equal(rendered.difficulty,'brutal','difficulty-only update must refresh the visible room summary');
});
test('a stale private rejoin leaves the live session and transport intact', () => {
 const id='22222222', now=Date.now();
 const room=links.createLobby({code:'abc2345678',hostId:'11111111',hero:'scott',now});
 const lobby=links.markStarted(links.seatGuest(room,{id,name:'Guest'},now).lobby,now);
 const send=[], joins=[], pings=[];
 const app={
  mpRole:'host', _shareLobby:lobby, _shareSelf:lobby.hostId,
  _shareGuestSessions:new Map([[id,'active']]), _snapshotCapabilities:new Map([[id,'active']]),
  _sharePublish:m=>send.push(m), _acceptShareGuest:m=>joins.push(m.session),
  _shareGuestLabel:()=> 'Guest', _shareKickLink:m=>pings.push(m.session),
 };
 const receive=method('_onShareMessage','_onShareLobby',links);
 const join={t:'join',from:id,session:'replacement',rejoin:true,hostSnapshots:1,
  protocolVersion:room.protocolVersion,clientVersion:room.clientVersion};
 receive.call(app,{...join,protocolVersion:room.protocolVersion-1});
 receive.call(app,{...join,session:'older',clientVersion:undefined});
 receive.call(app,{...join,session:undefined});
 assert.deepEqual(send, ['replacement','older'].map(session=>({t:'reject',to:id,session,reason:'incompatible'})));
 assert.equal(app._shareGuestSessions.get(id),'active');
 assert.equal(app._snapshotCapabilities.get(id),'active');
 assert.deepEqual(joins,[], 'no transport replacement');
 receive.call(app,{t:'here',from:id,session:'active'});
 assert.deepEqual(pings,['active'], 'unversioned heartbeat for the existing page is still accepted');
 receive.call(app,join);
 assert.deepEqual(joins,['replacement']);
 assert.equal(app._shareGuestSessions.get(id),'replacement');
});

test('a repeated join from a live relay page preserves its input receipts and current hero', async () => {
 const id='22222222', now=Date.now();
 const room=links.createLobby({code:'abc2345678',hostId:'11111111',hero:'scott',now});
 const lobby=links.markStarted(links.seatGuest(room,{id,name:'Guest',hero:'tynor'},now).lobby,now);
 Object.assign(lobby.seats[1],{session:'current',transport:'relay',linked:true});
 const peer=createShareRelayPeer(id), guest=createShareRelayPeer(room.hostId);
 const actions=[], published=[];
 peer.onMessage=m=>actions.push(m.c.site);
 peer._emit=m=>guest.deliver(m);
 guest._emit=m=>peer.deliver(m);
 peer.markOpen();
 guest.markOpen();
 const app={
  mpRole:'host', _shareLobby:lobby, _shareHands:new Map([[id,peer]]), peers:[peer],
  _shareGuestLabel:()=> 'Guest', _sharePublishLobby(){published.push(this._shareLobby);},
  _dropShareHand(){assert.fail('same page lost its open relay');},
 };
 guest.send({t:'cmd', c:{t:'callPost',p:1,site:0}});
 peer.sendFast({t:'w',w:0,c:[],p:[]});
 const join=method('async _acceptShareGuest','_canRestoreSharePeer',links);
 await join.call(app,{from:id,session:'current',rejoin:true,hero:'scott',
  protocolVersion:room.protocolVersion,clientVersion:room.clientVersion});
 assert.equal(published.length,1);
 assert.equal(published[0].seats[1].hero,'tynor');
 assert.equal(published[0].seats[1].transport,'relay');
 guest.send({t:'cmd', c:{t:'callPost',p:1,site:1}});
 assert.deepEqual(actions,[0,1]);
});

test('removing a guest retires that page, preserves the seat on real retries and accepts a new page', async () => {
 const guest='22222222', host='11111111', code='abc2345678', now=Date.now();
 const data = new Map();
 const storage = { getItem:k=>data.get(k), setItem:(k,v)=>data.set(k,v), removeItem:k=>data.delete(k) };
 const sent=[], linksOpened=[], renders=[];
 class Peer {
  constructor() { linksOpened.push(this); }
  hostTrickle() { return Promise.resolve('offer'); }
  destroy() { this.closed=true; }
 }
 const env = { ...links, CLIENT_VERSION, LOBBY_PROTOCOL_VERSION, NetSession:Peer,
  localStorage:storage, sessionStorage:storage, location:{reload(){},origin:'https://test.invalid'} };
 const room=links.createLobby({code,hostId:host,hero:'scott',now,level:CONQUEST_ID,custom:true});
 const app={
  mpRole:'host', _shareCode:code, _shareSelf:host, _shareLobby:room, _shareHands:new Map(),
  peers:[], guestNames:[], guestHeroes:[], guestCmdQueues:[], peerUserIds:[],
  _sharePublish:m=>sent.push(m), _sharePublishLobby(){}, _shareSendPing(){}, _shareGuestLabel:()=> 'Guest',
  _shareSelfId:()=>host, _attachNetDiagnostics(){}, _cancelShareBegin(){},
  _renderShareHost(){
   renders.push([this._shareLobby.seats[1]?.session,links.shareLaunchReady(this._shareLobby).ready]);
  },
  _tabSession:()=>({claimLease:()=>({ok:true})}),
  _stopShareHeartbeat(){}, _startShareHeartbeat(){}, _rememberShareHost(){}, _bindShareTransport(){},
  ui:{_lastScreen:'results',preselectHero(){},showSetup(){},setRoomSettings(){}},
 };
 for (const name of ['_onShareMessage','_shareKickLink','_acceptShareGuest','_retireSharePage','_dropShareGuest',
  '_removeRoomPlayer','_dropShareHand','_canInviteRematch','_inviteRematch','_resumeShareHost','_teardownShare']) {
  const start=source.search(new RegExp('^  (?:async )?'+name+'\\(','m'));
  const body=source.slice(start,source.indexOf('\n  }',start)+4);
  app[name]=new Function(...Object.keys(env),'return ({'+body+'}).'+name)(...Object.values(env));
 }
 const join=session=>app._onShareMessage({from:guest,session,t:'join',hero:'john',
  protocolVersion:LOBBY_PROTOCOL_VERSION,clientVersion:CLIENT_VERSION});
 const here=session=>app._onShareMessage({from:guest,session,t:'here',name:'Guest'});
 let finish;
 app._shareIcePromise=new Promise(resolve=>{finish=resolve});
 join('first');
 assert.equal(app._shareLobby.seats.length,2);
 assert.deepEqual(renders.at(-1),['first',false],'retire the solo Start button before waiting on ICE');
 await app._removeRoomPlayer(guest);
 assert.ok(sent.some(m=>m.t==='reject'&&m.reason==='removed'&&m.to===guest));
 assert.equal(app._shareLobby.seats.length,1);
 here('first');
 join('first');
 assert.equal(app._shareLobby.seats.length,1);
 join('second');
 assert.deepEqual(renders.at(-1),['second',false],'a new session needs its own Ready');
 finish([]);
 await new Promise(setImmediate);
 assert.equal(linksOpened.length,1,'late ICE lookup cannot reopen the removed page');
 assert.equal(app._shareLobby.seats[1].session,'second');
 assert.equal(app._shareLobby.seats[1].ready,false);
 app._shareOfferAt.set(guest,now-20000);
 here('second');
 await new Promise(setImmediate);
 assert.equal(linksOpened.length,2,'a heartbeat can retry a stalled handshake for its own seat');
 assert.equal(app._shareLobby.seats[1].hero,'john');
 app._onShareMessage({from:guest,session:'second',t:'ready',ready:true,
  setup:links.shareReadySetup(links.publicShareLobby(app._shareLobby),guest)});
 assert.equal(app._shareLobby.seats[1].ready,true);
 join('third');
 await new Promise(setImmediate);
 assert.equal(app._shareLobby.seats[1].ready,false,'a new page cannot inherit the old page’s Ready vote');
 join('second');
 assert.equal(app._shareLobby.seats[1].session,'third','a superseded page cannot reclaim the connection');
 Object.assign(app,{_shareLobby:links.markStarted(app._shareLobby,now),netMode:true,_customBattle:true,game:{over:true}});
 assert.ok(app._inviteRematch());
 Object.assign(app,{netMode:false,game:null,_retiredShareSessions:null});
 app._resumeShareHost(code);
 for (const session of ['first','second','third']) join(session);
 assert.equal(app._shareLobby.seats[1].session,'','earlier pages stay retired after host reload');
 join('fourth');
 await new Promise(setImmediate);
 assert.equal(app._shareLobby.seats[1].session,'fourth');
 app._teardownShare();
 assert.equal(app._shareGuestSessions.size,0);
 assert.equal(data.has('zillions.share.retired'),false);
});

test('an old host cannot start a guest recovery or replace a current live roster', () => {
 const id='22222222', now=Date.now();
 const room=links.createLobby({code:'abc2345678',hostId:'11111111',hero:'scott',now});
 const lobby=links.markStarted(links.seatGuest(room,{id},now).lobby,now);
 const old={...links.publicShareLobby(lobby),protocolVersion:lobby.protocolVersion-1};
 const failures=[];
 const app={_shareSelf:id,_shareCode:lobby.code,_failShare:r=>failures.push(r)};
 const receive=method('_onShareLobby','async _acceptShareGuest',links);
 receive.call(app,old);
 assert.deepEqual(failures,['incompatible']);
 Object.assign(app,{netMode:true,_shareLobby:lobby});
 receive.call(app,old);
 assert.equal(app._shareLobby,lobby);
 assert.deepEqual(failures,['incompatible']);
});

test('an unacked guest blocks the start and the host keeps resending',()=>{
 const launch=source.slice(source.indexOf('  async _launchHostMatch('),source.indexOf('  _sharedMatchFields('));
 const waitAt=launch.indexOf('if (seated.length)');
 const sealAt=launch.indexOf('this._sealShareLobby()');
 assert.ok(waitAt>0&&sealAt>waitAt,'the lobby is sealed only after a share guest is not waiting');
 const poll=source.slice(source.indexOf('  _sharePollBegin('),source.indexOf('  async _acceptShareBegin('));
 assert.ok(poll.lastIndexOf('this._shareFanBegin()')>poll.indexOf('did not enter the match'));
 const calls=[];
 const app={
  _shareBeginNeed:new Set(['guest-1']),
  _shareBegan:new Set(),
  _shareBeginFinished:false,
  _shareBeginAt:Date.now()-21000,
  _shareBeginReminded:false,
  _shareLobby:{seats:[{id:'guest-1',name:'Guest ABCD',host:false}]},
  _shareFanBegin(){calls.push('fan')},
  _renderShareHost(){calls.push('render')},
  ui:{showBanner(){calls.push('banner')}},
 };
 method('_sharePollBegin','async _acceptShareBegin').call(app);
 assert.ok(calls.includes('fan'));
 assert.ok(calls.includes('banner'));
 assert.equal(app._shareBeginFinished,false);
 assert.equal(app.startBarrier,undefined);
});

test('repeated begin waits for battlefield loading before acknowledging',async()=>{
 const start=source.indexOf('  async _acceptShareBegin('),end=source.indexOf('  _shareSendCatchup(',start);
 const accept=new Function(`return ({${source.slice(start,end)}})._acceptShareBegin`)();
 let finish,loads=0;const sent=[];
 const app={mpRole:'guest',_sharedMatch:m=>m,ui:{setWaiting(){},showBanner(){}},_sharePublish:m=>sent.push(m),net:{open:true,send:m=>sent.push(m)},startGame(){loads++;this.game={};this.netMode=true;return new Promise(r=>finish=r);}};
 const first=accept.call(app,{d:'normal'});
 await accept.call(app,{d:'normal'});
 assert.equal(loads,1);assert.deepEqual(sent,[],'a retry must not release the host while shaders load');
 finish();await first;assert.equal(sent.filter(m=>m.t==='began').length,1);
 await accept.call(app,{d:'normal'});assert.equal(loads,1);assert.equal(sent.filter(m=>m.t==='began').length,2,'loaded guest can repeat a lost acknowledgment');
});

test('stale host presence ends the waiting relay lobby instead of waiting forever',()=>{
 let tick,failure;
 const heartbeat=method('_startShareHeartbeat','_stopShareHeartbeat',{...links,Worker:class{constructor(){throw Error('no worker')}},setInterval:fn=>{tick=fn;return 1;}});
 const id='22222222-2222-4222-8222-222222222222';
 const room=links.createLobby({code:'abc2345678',hostId:'11111111-1111-4111-8111-111111111111',hostName:'Host',hero:'scott',now:Date.now()-120000});
 const app={mpRole:'guest',_shareSelf:id,_shareLobby:room,net:{open:true,relay:true},_stopShareHeartbeat(){},_tabSession:()=>({touch(){}}),_retryShareReady(){},_shareSendCatchup(){},_shareDisplayName:()=>'Guest',_shareLiveness:()=>({receivedAt:Date.now()-120000,hostPresent:false}),_failShare:r=>{failure=r},_sharePublish(){},_shareTrackPresence(){}};
 heartbeat.call(app);tick();assert.equal(failure,'host_left');
});

test('a host reload reclaims the lease and copied tabs cannot replace the invite or its roster',async()=>{
 const storage=(entries=[])=>{
  const data=new Map(entries);
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),copy:()=>storage(data)};
 };
 const localStorage=storage(), session=storage(), code='abc2345678', key='zillions.share.'+code;
 const hostId='11111111', now=Date.now();
 session.setItem('zillions.tab',hostId);
 session.setItem('zillions.share.host',code);
 const base=links.createLobby({code,hostId,custom:true,hero:'scott',level:CONQUEST_ID,now});
 const room=links.seatGuest(base,{id:'22222222',hero:'john'},now).lobby;
 const saved=JSON.stringify({lobby:links.publicShareLobby(room)});
 localStorage.setItem(key,saved);
 const boot=async sessionStorage=>{
  const env={...links,localStorage,sessionStorage,location:{origin:'https://test.invalid',search:'?coop='+code+'&custom=1'}};
  const tab=createTabSession({local:localStorage,session:sessionStorage});
  const app={
   tab, _tabSession:()=>tab, _shareSelfId:method('_shareSelfId','_shareLiveness',env),
   _resumeShareHost:method('_resumeShareHost','async _requestShareInvite',env),
   _joinShareLink(invite){this.joining=invite}, _bindShareTransport(){this.bound=true},
   _startShareHeartbeat(){}, _renderShareHost(){}, _rememberShareHost(){},
   ui:{preselectHero(){},showSetup(){},setRoomSettings(){},showShareNotice({copy}){app.warning=copy}},
  };
  await method('async _enterShare','_rememberShareHost',env).call(app,code);
  return app;
 };
 const owner=await boot(session);
 assert.equal(owner.mpRole,'host');
 assert.ok(owner.tab.ownsLease());
 assert.deepEqual(owner._shareLobby.seats.map(s=>s.hero),['scott','john']);
 const duplicate=await boot(session.copy());
 assert.notEqual(duplicate.tab.id,hostId);
 assert.match(duplicate.warning,/another tab/);
 assert.ok(!duplicate.bound && !duplicate.joining);
 assert.ok(owner.tab.ownsLease());
 assert.equal(localStorage.getItem(key),saved);
 const guestSession=storage(), guest=await boot(guestSession);
 assert.equal(guest.joining,code);
 assert.notEqual(guest.tab.id,hostId);
 guest.tab.release();
 const guestReload=await boot(guestSession);
 assert.equal(guestReload.joining,code);
 assert.equal(guestReload.tab.id,guest.tab.id);
 owner.tab.release();
 assert.ok(duplicate.tab.claimLease({kind:'room'}).ok);
 const busy=await boot(session);
 assert.equal(busy.tab.id,hostId);
 assert.match(busy.warning,/another tab/);
 assert.ok(!busy.bound && duplicate.tab.ownsLease());
 busy.tab.release();
 duplicate.tab.release();
 const refreshed=await boot(session);
 assert.equal(refreshed.mpRole,'host');
 assert.ok(refreshed.tab.ownsLease());
 refreshed.tab.release();
 for (const record of [null,'{',{...room,closed:true},{...room,expiresAt:now-1},{...room,seats:[]}]) {
  const value=typeof record==='string'?record:JSON.stringify({lobby:record});
  localStorage.setItem(key,value);
  const stale=await boot(session);
  assert.match(stale.warning,/unavailable/);
  assert.ok(!stale.bound && !stale.joining && !stale.tab.ownsLease());
  assert.equal(localStorage.getItem(key),value);
  stale.tab.release();
 }
});

test('refreshing a started invite closes its stale lobby and leaves saved-game recovery accessible',()=>{
 const hostId='11111111-1111-4111-8111-111111111111',code='abc2345678';
 const lobby={...links.createLobby({code,hostId,hostName:'Host',hero:'scott',now:Date.now()}),started:true};
 const storage=new Map([[`zillions.share.${code}`,JSON.stringify({lobby})],['zillions_save','original-save']]);
 let heartbeat=false,published,screen;
 const bindings={...links,localStorage:{getItem:k=>storage.get(k)},sessionStorage:{removeItem(){}},history:{replaceState(){}},location:{origin:'https://game.invalid',pathname:'/'},chapterFounder:()=>true};
 const app={_shareSelfId:()=>hostId,profile:{},ui:{showSetup(){},setRoomSettings(){},showBanner(){},_showScreen:s=>{screen=s}},_bindShareTransport(){},_sharePublishLobby(){published=this._shareLobby},_startShareHeartbeat(){heartbeat=true},_renderShareHost(){},_rememberShareHost(){},_teardownShare(){this._shareLobby=null;this._shareCode=null;},_openShareLobby(){throw Error('must not create a new room silently')}};
 app._tabSession=()=>({claimLease:()=>({ok:true})});
 app._leaveShareLink=method('_leaveShareLink','_onShareLinkLost',bindings);
 method('_resumeShareHost','async _requestShareInvite',bindings).call(app,code);
 assert.equal(heartbeat,false,'dead host cannot advertise a live match');
 assert.equal(published?.closed,true);assert.equal(app.mpRole,null);assert.equal(screen,'main');
 assert.equal(storage.get('zillions_save'),'original-save');
 let full=links.createLobby({code,hostId,hero:'john',level:CONQUEST_ID,custom:true,now:Date.now()});
 for(const id of ['22222222','33333333','44444444']) full=links.seatGuest(full,{id},Date.now()).lobby;
 storage.set(`zillions.share.${code}`,JSON.stringify({lobby:{...full,started:true,expiresAt:Date.now()-1}}));
 app.ui.preselectHero=()=>{};
 published=null;
 method('_resumeShareHost','async _requestShareInvite',bindings).call(app,code);
 assert.equal(published?.closed,true,'even an expired active room is closed by its original host');
 assert.equal(published.seats.length,4);
 assert.equal(app.mpRole,null);
 const stale={...lobby,started:false,protocolVersion:lobby.protocolVersion-1};
 storage.set(`zillions.share.${code}`,JSON.stringify({lobby:stale}));
 let warning;
 app.ui.showBanner=text=>{warning=text};
 published=null;
 method('_resumeShareHost','async _requestShareInvite',bindings).call(app,code);
 assert.equal(heartbeat,false,'a refreshed host cannot advertise a previous build');
 assert.equal(published?.closed,true);
 assert.match(warning,/different game version/);
 assert.equal(storage.get('zillions_save'),'original-save');
});

test('one departed guest cancels the entire pending launch and clears Ready for remaining guests',()=>{
 const calls=[];const app={_shareBeginNeed:new Set(['first','second']),_shareBeginPayload:{attempt:'old',heroes:['host','first','second']},_shareBegan:new Set(['second']),startBarrier:true,_shareLobby:{seats:[{id:'host',host:true},{id:'second',ready:true}]},_sharePublishLobby(){calls.push('publish')},_renderShareHost(){},ui:{showBanner(){}},_shareFinishBegin(){calls.push('started')},_shareFanBegin(){}};
 if(source.includes('  _cancelShareBegin('))app._cancelShareBegin=method('_cancelShareBegin','_sharePollBegin',{...links});
 method('_sharePollBegin','async _acceptShareBegin').call(app);
 assert.ok(!calls.includes('started'));assert.equal(app._shareBeginNeed,null);assert.equal(app._shareBeginPayload,null);assert.equal(app.startBarrier,false);
 assert.equal(app._shareLobby.seats[1].ready,false);assert.equal(links.publicShareLobby(app._shareLobby).cancelledStart,'old');
});

test('cancellation survives lost broadcasts, reloads an in-flight guest and rejects stale launch acknowledgments',async()=>{
 let reloaded=0,started=0;
 const app={_shareCode:'abc2345678',_shareStartAttempt:'old',_shareBeginLoading:true};
 const receive=method('_onShareLobby','async _acceptShareGuest',{...links,location:{reload(){reloaded++;}}});
 receive.call(app,{code:app._shareCode,cancelledStart:'old'});assert.equal(reloaded,1);
 const host={_shareBeginPayload:{attempt:'new'},_shareBeginNeed:new Set(['guest']),_shareBegan:new Set(),_shareFinishBegin(){started++}};
 const ack=method('_shareNoteBegan','async _shareFinishBegin');
 ack.call(host,'guest','old');assert.equal(started,0);
 ack.call(host,'guest','new');assert.equal(started,1);
 const start=source.indexOf('  async _acceptShareBegin('),end=source.indexOf('  _shareSendCatchup(',start);
 const begin=new Function(`return ({${source.slice(start,end)}})._acceptShareBegin`)();
 await begin.call({mpRole:'guest',_shareLobby:{cancelledStart:'old'},startGame(){throw Error('stale begin restarted loading')}},{attempt:'old'});
});

test('late WebRTC candidates and replies leave both sides on the open share relay', () => {
 const id='22222222', host='11111111', session='current', now=Date.now();
 const room=links.createLobby({code:'abc2345678',hostId:host,hero:'scott',now});
 const lobby=links.seatGuest(room,{id,name:'Guest'},now).lobby;
 const peer=createShareRelayPeer(id), guest=createShareRelayPeer(host);
 const receive=method('_onShareMessage','_onShareLobby',links);
 const both={_shareLobby:lobby,_acceptShareIce:method('_acceptShareIce','_retireSharePage')};
 const west={...both,mpRole:'host',_shareSelf:host,_shareHands:new Map([[id,peer]]),
  _shareGuestSessions:new Map([[id,session]]),_acceptShareAnswer:method('_acceptShareAnswer','_acceptShareIce')};
 const east={...both,mpRole:'guest',_shareSelf:id,_shareSession:session,net:guest};
 const actions=[];
 peer.onMessage=m=>actions.push(m.c.site);
 guest._emit=m=>peer.deliver(m);
 peer.markOpen();
 guest.markOpen();
 const toHost={from:id,to:host,session}, toGuest={from:host,to:id,session};
 for (const cand of [{candidate:'delayed'},null]) {
  receive.call(east,{...toGuest,t:'ice',cand});
  receive.call(west,{...toHost,t:'ice',cand});
 }
 receive.call(west,{...toHost,t:'answer',sdp:'late'});
 east.net.send({t:'cmd',c:{t:'callPost',site:1}});
 assert.deepEqual(actions,[1]);
});

test('a guest that switched to relay while awaiting ICE settings keeps its connection', async () => {
 const id='22222222', host='11111111';
 const app={_shareSelf:id,_shareSession:'current',_shareLobby:{hostId:host},_shareIcePromise:Promise.resolve([])};
 const offer=method('async _acceptShareOffer','_acceptShareAnswer',{
  NetSession:class { constructor(){assert.fail('replacing the open relay');} },
 });
 const waiting=offer.call(app,{to:id,from:host,session:'current',id:'offer'});
 const relay=createShareRelayPeer(host);
 app.net=relay;
 relay.markOpen();
 await waiting;
 assert.equal(app.net,relay);
});

test('the direct connection still receives answers and ICE including the final null candidate', () => {
 const calls=[];
 const peer={async acceptReply(sdp){calls.push(sdp);},async addIce(cand){calls.push(cand);}};
 const app={mpRole:'host',_shareSelf:'a',_shareHands:new Map([['b',peer]])};
 const accept=method('_acceptShareIce','_retireSharePage');
 method('_acceptShareAnswer','_acceptShareIce').call(app,{to:'a',from:'b',sdp:'reply'});
 accept.call(app,{to:'a',from:'b',cand:'first'});
 accept.call({mpRole:'guest',_shareSelf:'b',net:peer},{to:'b',from:'a',cand:null});
 assert.deepEqual(calls,['reply','first',null]);
});
