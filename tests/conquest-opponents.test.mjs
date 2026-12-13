import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { fieldTeam, guestPlayer } from '../src/briarford.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { buildShareReplay, replayShare, replayViewer, shareReplayPath, withGuestRecording } from '../src/share-replay.js';
import { replayPageHtml, replayPageModel } from '../api/replay-page.js';
import { calledPost } from '../src/conquest-calls.js';
import { admitGuest, applyShareReady, createLobby, markStarted, publicShareLobby, releaseGuest,
  seatGuest, setShareOpponents, shareLaunchReady, shareOpponents, shareReadySetup } from '../src/share-link.js';

const host = '11111111', friend = '22222222', another = '33333333';
const room = opts => createLobby({ code:'abc2345678', hostId:host, hero:'sniper',
  level:CONQUEST_ID, custom:true, now:100, ...opts });
const join = (r, id=friend) => seatGuest(r, { id, hero:'sven' }, 120).lobby;
const vote = r => ({ from:friend, ready:true, setup:shareReadySetup(publicShareLobby(r), friend) });
const ready = r => shareLaunchReady(r, new Set([friend])).ready;

test('the private pair is opt-in and needs exactly two people, with no third seat or silent solo start', () => {
  const ordinary = room();
  assert.ok(!shareOpponents(ordinary));
  assert.ok(ready(ordinary));
  const open = setShareOpponents(ordinary,true,110);
  assert.ok(!ready(open));
  assert.equal(publicShareLobby(open).maxPlayers,2);
  const seated = join(open);
  assert.equal(admitGuest(seated,{id:another},130).reason,'full');
  assert.ok(!ready(seated));
  const pair = applyShareReady(seated,vote(seated),140);
  assert.ok(ready(pair));
  assert.ok(!shareLaunchReady(pair).ready);
  assert.equal(admitGuest(pair,{id:friend},141).rejoining,true);
  const live = markStarted(pair,142);
  assert.ok(admitGuest(live,{id:friend},143).seated);
  assert.equal(admitGuest(live,{id:friend,claim:true,protocolVersion:1},143).reason,'incompatible');
  assert.equal(admitGuest(live,{id:another},143).reason,'started');
  assert.equal(setShareOpponents(live,false,145),live);
  const solo = releaseGuest(pair, friend,145);
  assert.ok(!ready(solo));
  assert.ok(ready(setShareOpponents(solo,false,146)));
  for (const outside of [room({level:1}),room({custom:false}),join(join(room()),another)]) {
    assert.equal(setShareOpponents(outside,true,150),outside);
  }
});

test('switching sides and switching back each require fresh Ready even if an old packet arrives', () => {
  let r = join(room());
  const original = vote(r);
  r = applyShareReady(r,original,125);
  assert.ok(ready(r));
  r = setShareOpponents(r,true,130);
  assert.equal(publicShareLobby(r).opponents,true);
  assert.ok(!ready(applyShareReady(r,original,131)));
  const east = vote(r);
  r = applyShareReady(r,east,132);
  assert.ok(ready(r));
  r = setShareOpponents(r,false,135);
  assert.equal(publicShareLobby(r).maxPlayers,4);
  assert.ok(!ready(applyShareReady(r,original,136)));
  assert.ok(!ready(applyShareReady(r,east,137)));
  assert.ok(ready(applyShareReady(r,vote(r),138)));
  assert.ok(admitGuest(r,{id:another},140).ok);
});

test('Watch keeps the requested human seat in Conquest only, including canonical and social links', () => {
  const leaders = fieldTeam(['sniper','sven'],'normal',true);
  const origin = 'https://example.test', id = 'C4stL9Ab';
  const page = (seat,level_id=CONQUEST_ID) => replayPageModel({id,origin,seat,row:{level_id,seed:911}});
  assert.equal(replayViewer(CONQUEST_ID,'3',leaders),2);
  const url = origin+shareReplayPath(id,2);
  assert.equal(url,origin+'/r/'+id+'?seat=3');
  assert.equal(page('3').url,url);
  const html = replayPageHtml(page('3'));
  assert.ok(html.includes('rel="canonical" href="'+url+'"'));
  assert.ok(html.includes('property="og:url" content="'+url+'"'));
  for (const bad of [null,'0','-1','5','03','3&seat=1','3.0']) {
    assert.equal(replayViewer(CONQUEST_ID,bad,leaders),0);
    assert.equal(page(bad).url,origin+shareReplayPath(id));
  }
  assert.equal(replayViewer(CONQUEST_ID,'2',leaders),0);
  assert.equal(replayViewer(CONQUEST_ID,'4',leaders),0);
  assert.equal(replayViewer(1,'3',leaders),0);
  assert.equal(page('3',1).url,origin+shareReplayPath(id));
  assert.equal(shareReplayPath('attack/xyz',2),null);
});

test('Conquest recovery carries only a complete, bounded input history with room for the snapshot', () => {
  const packet = {t:'resync',snap:{steps:180},recent:[[179,[{t:'hhalt',p:2,k:'hold'}]]]};
  const entries = [[0,{t:'hhalt',p:2,k:'hold'}],[12,{t:'callPost',p:2,site:0}]];
  const game = { conquest:{}, inputLog:entries.slice(), ticket:'private', messages:['private chat'] };
  const relay = {relay:true};
  const recovery = withGuestRecording(packet,game,relay);
  game.inputLog.push([182,{t:'callPost',p:2,site:1}]);
  assert.deepEqual(recovery,{...packet,recording:entries});
  assert.equal(withGuestRecording(packet,game,{pc:{sctp:{maxMessageSize:65}}}),packet);
  assert.ok(withGuestRecording(packet,game,{pc:{sctp:{maxMessageSize:65536}}}).recording);
  for (const opts of [{conquest:null}, {inputLog:null}, {inputLog:Array(2000).fill(entries[0])}]) {
    assert.equal(withGuestRecording(packet,{...game,...opts},relay),packet);
  }
  assert.deepEqual(withGuestRecording(packet,{...game,inputLog:[]},relay).recording,[]);
});

test('the transport slot can only control East, before and after a snapshot, and replays verify', () => {
  const people = [{ k:'sniper' },{ k:'sven',team:0,computer:undefined,camp:{level:42} }];
  const together = fieldTeam(people,'brutal');
  assert.equal(guestPlayer(0,together),1);
  assert.equal(guestPlayer(0),1);
  assert.equal(guestPlayer(2,fieldTeam([...people,'danny','tiger'],'normal')),3);
  const level = levelById(CONQUEST_ID);
  const map = new TerrainField(level.seed,level.theme,level);
  for (const difficulty of ['casual','normal','brutal']) {
    const lineup = fieldTeam(people,difficulty,true);
    assert.equal(guestPlayer(0,lineup),2);
    assert.equal(guestPlayer(1,lineup),-1);
    assert.equal(lineup[2].camp,null);
    assert.equal(lineup[2].team,1);
    const start = snap => new Game(map,difficulty,lineup,snap,level.id,'campaign',{rngSeed:911});
    const g = start();
    g.inputLog = [];
    assert.deepEqual(g.computerSeats,{ 1:difficulty, 3:difficulty });
    const accept = (cmd,game=g) => guestCommand(cmd,guestPlayer(0,game.heroSetups),4,game);
    for (const p of [0,1,3]) assert.equal(accept({t:'hhalt',p,k:'stop'}),null);
    g.exec(accept({ t:'callKeep', p:2, attack:true }));
    assert.equal(calledPost(g,0),null);
    assert.equal(calledPost(g,3).id,-2);
    g.exec(accept({t:'horder',k:'move',x:42,z:35}));
    for(let i=0;i<45;i++) g.update(SIM_DT);
    assert.ok(g.heroes[2].x<60);
    assert.equal(g.heroes[0].orderKind,null);
    const restored=start(g.snapshot());
    for (const game of [g,restored]) {
      assert.equal(guestPlayer(0,game.heroSetups),2);
      game.exec(accept({ t:'hhalt',p:2,k:'hold' },game));
      for(let i=0;i<60;i++) game.update(SIM_DT);
    }
    assert.equal(stateHash(restored),stateHash(g));
    const replay=buildShareReplay(g);
    assert.ok(replay);
    assert.deepEqual(replay.log.map(([,cmd])=>cmd.p),[2,2,2]);
    assert.equal(replayShare(replay).status,'verified');
  }
});
