// UI integration with a memory-only lobby transport. No accounts or published rooms.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {startReviewServer} from './playability-static-server.mjs';
const server=await startReviewServer(), out=process.env.QA_OUTPUT||'/tmp/zillions-custom-navigation';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
try {
 for(const role of ['host','guest','rejoin']){
  const p=await browser.newPage({viewport:{width:role==='host'?1366:390,height:role==='host'?768:844}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(server.url);await p.waitForFunction(()=>window.__app?.ui);
  await p.evaluate(async role=>{
   const a=window.__app,{roomCompatibility}=await import('/src/online.js');
   const room={id:'test',join_code:'ABC123',host_id:'host',host_name:'Host fixture',name:'Practice',status:'open',custom:true,visibility:'public',protocol_version:roomCompatibility({}).expected,protocol_compatible:true,mode:'campaign',mapName:'Greenfall Marches',level:1,players:1,max_players:4,
    _players:[{user_id:'host',display_name:'Host fixture',hero:'alexander',seat:1,ready:true}]};
   const guest={user_id:'guest',display_name:'Guest fixture',hero:'danny',seat:2,ready:false};
   if(role==='rejoin'){
    room.status='in_game';
    room.players=room.max_players=2;
    room._players.push(guest);
   }
   a.lobby={connected:true,me:{id:role==='rejoin'?'guest':role},refreshGames:async()=>{a._customGames=[room];},loadRoomChat:async()=>[],
    createGame:async opts=>{window.fixtureHostOptions=opts;room.visibility=opts.visibility;return a.lobby.game=room;},
    joinGame:async selected=>{
     window.joinedRoom=selected.id;
     if(role!=='rejoin'){room.players=2;room._players.push(guest);}
     a.lobby.game=room;
    },
    updateRoomPlayer:async opts=>{
     window.updatedPlayer=opts;
     Object.assign(role==='guest'?guest:room._players[0],opts);a._onRoomUpdate(room);
    },
    sendRoomChat:async()=>{}};
   a._openLobby=async()=>a.lobby;
   a.authStatus={ready:true,enabled:true,signedIn:true,needsUsername:false};
   // Do not connect to real peers.
   a._armLobbyConnectionWatchdog=()=>{};
  },role);
  await p.locator('#a-play').click();
  if(role==='host'){
   await p.evaluate(()=>{const a=__app;window.previousAuth=a.authStatus;a.authStatus={enabled:true,signedIn:false};window.banners=[];window.savedBanner=a.ui.showBanner;a.ui.showBanner=msg=>window.banners.push(msg);});
   await p.locator('#cu-create').click();
   assert.deepEqual(await p.evaluate(()=>window.banners),['Sign in from Account to host a lobby, or use Invite by link.']);
   assert.equal(await p.evaluate(()=>__app.lobby.game),undefined);
   await p.locator('#cu-rooms-view').click();
   assert.equal(await p.locator('#cu-note').innerText(),'Sign in to browse public lobbies.');
   await p.evaluate(()=>{__app.authStatus=window.previousAuth;__app.ui.showBanner=window.savedBanner;});
   await p.locator('#cu-maps-view').click();
   await p.locator('#cu-visibility').selectOption('private');await p.locator('#cu-create').click();
  }else{
   await p.locator('#cu-rooms-view').click();
   await p.locator('.custom-live-row').click();
   const join=p.locator('#cu-join-live');
   if(role==='rejoin'){
    assert.ok(await join.isVisible(), 'A full active lobby must let its previous guest rejoin');
    assert.equal(await join.textContent(),'Rejoin');
    for(const [id,compatible] of [['host',true],['stranger',true],['guest',false]]){
     await p.evaluate(([id,compatible])=>{
      __app.lobby.me.id=id;
      __app._customGames[0].protocol_compatible=compatible;
      __app._renderCustomBrowser();
     },[id,compatible]);
     assert.ok(await join.isDisabled() && await join.isHidden());
    }
    await p.evaluate(()=>{__app._customGames[0].protocol_compatible=true;__app._renderCustomBrowser();});
    await p.screenshot({path:out+'/rejoin-phone.png'});
   }
   await join.click();
  }
  await p.locator('#screen-setup.custom-room').waitFor();
  if(role==='rejoin'){
   await p.waitForFunction(()=>window.joinedRoom==='test' && __app.lobby.game?.status==='in_game');
   assert.equal(await p.evaluate(()=>__app.ui.selectedHero),'danny');
   assert.equal(await p.evaluate(()=>window.updatedPlayer),undefined);
   assert.ok(await p.locator('#match-options').isHidden());
   assert.ok(await p.locator('#room-ready').isHidden());
   assert.match(await p.locator('#s-start').textContent(),/rejoin/i);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('rejoin: previous guest only → full active room → original hero');
   continue;
  }
  assert.equal(await p.locator('#room-roster .roomslot').count(),4);
  assert.equal(await p.locator('#s-title').innerText(),'Greenfall Marches');
  const roster=await p.locator('#room-roster').boundingBox();
  const action=await p.locator(role==='host'?'#s-start':'#room-ready').boundingBox();
  assert.ok(roster.y<250 && action.y+action.height<=p.viewportSize().height,'lobby roster and primary action fit in the first view');
  await p.locator('#match-options summary').click();
  const picks=p.locator('#herorow .herocard:visible:enabled');
  assert.ok(await picks.count()>=11);
  const key=role==='host'?'axe':'sven';
  await p.locator('#herorow [data-key='+key+']').click();
  await p.waitForFunction(k=>__app.lobby.game._players.some(s=>s.user_id===__app.lobby.me.id && s.hero===k),key);
  assert.equal(await p.evaluate(()=>__app.profile.mmoCharacters.length),0);
  if(role==='host'){
   assert.equal(await p.evaluate(()=>window.fixtureHostOptions.visibility),'private');
   await p.evaluate(()=>{const a=__app;a.lobby.game.players=2;a.lobby.game._players.push({seat:2,user_id:'guest',display_name:'Guest fixture',hero:'danny',ready:false});a.peerUserIds=['guest'];a.peers=[{open:true,send(){}}];a._onRoomUpdate(a.lobby.game);});
   assert.ok(await p.locator('#s-start').isDisabled());
   await p.evaluate(()=>{__app.lobby.game._players[1].ready=true;__app._onRoomUpdate(__app.lobby.game);});
   assert.ok(await p.locator('#s-start').isEnabled());
   await p.screenshot({path:out+'/host-ready-laptop.png'});
   await p.locator('#s-start').click();await p.waitForFunction(()=>__app._launchCountdownActive);
  }else{
   await p.locator('#room-ready').click();await p.waitForFunction(()=>__app.lobby.game._players[1].ready);
   assert.ok(await p.locator('#s-start').isDisabled());
   await p.screenshot({path:out+'/guest-ready-phone.png'});
  }
  assert.deepEqual(errors,[]); console.log(role+': map/room → staging → readiness passed');await p.close();
 }
}finally{await browser.close();await server.close();}
