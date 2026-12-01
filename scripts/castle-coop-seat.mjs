// One independent operator per invocation, one browser and one writable order
// file. Commands go through the normal multiplayer input queue, not Game.exec.
import {chromium} from 'playwright';
import {readFileSync,existsSync,writeFileSync,appendFileSync,mkdirSync} from 'node:fs';
const dir=process.env.CCD_RUN_DIR,who=process.argv[2];if(!dir||!['host','guest2','guest3'].includes(who))throw Error('Expected CCD_RUN_DIR and host|guest2|guest3');
const host=who==='host',seatNo=host?0:who==='guest2'?1:2;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const file=s=>dir+'/'+s;const json=(name,data)=>writeFileSync(file(name),JSON.stringify(data,null,2));
const log=(data)=>appendFileSync(file(who+'-events.jsonl'),JSON.stringify({at:Date.now(),...data})+'\n');
const net=JSON.parse(readFileSync(file('network.json'),'utf8'));if(new URL(net.origin).hostname!=='127.0.0.1'||new URL(net.relay).hostname!=='127.0.0.1')throw Error('local-only');
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
if(host)mkdirSync(file('capture'),{recursive:true});
const context=await browser.newContext({viewport:host?{width:1152,height:648}:{width:640,height:360},...(host?{recordVideo:{dir:file('capture'),size:{width:1152,height:648}}}:{})});
await context.addInitScript(({endpoint})=>{window.__zillionsProbeEnabled=true;window.__zillionsShareRelay=endpoint;window.__castleThreeSeatPreview=true;window.RTCPeerConnection=function(){throw Error('local mailbox transport');};},{endpoint:net.relay});
const start=Date.now(),page=await context.newPage(),video=page.video();json(who+'-clock.json',{recordStart:start});page.on('pageerror',err=>log({pageerror:err.message}));page.setDefaultTimeout(120000);
try{
 let address=net.origin;
 if(!host){while(!existsSync(file('invite.json'))||(who==='guest3'&&!existsSync(file('guest2-joined.json'))))await wait(500);
  const invite=new URL(JSON.parse(readFileSync(file('invite.json'),'utf8')).invite);address=net.origin+invite.pathname+invite.search;}
 await page.goto(address,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__app?.ui);
 if(!host){await page.evaluate(()=>{const r=__app.renderer;if(r)r.render=()=>{};});}
 if(host){
  await page.locator('#a-play').click();await page.locator('#cu-search').fill('Castle Defense — Last Stand');
  await page.locator('.custom-map-row').first().click();await page.locator('#cu-join').click();if(process.env.CCD_DIFFICULTY){const d=page.locator('#diffseg .diffbtn').filter({hasText:/^Normal/});if(await d.isVisible())await d.click();}await page.locator('#s-invite').click();
  const field=page.locator('#share-url');await field.waitFor({state:'visible'});const invite=await field.inputValue();if(!new URL(invite).searchParams.get('coop'))throw Error('invite missing');
  json('invite.json',{invite,at:Date.now()});log({stage:'lobby'});
 }else{
  await page.getByText(/You're in as /).waitFor({timeout:170000});const hero=process.env.CCD_HERO;if(hero&&/^[a-z]+$/.test(hero)){const card=page.locator('#herorow .herocard[data-key="'+hero+'"]');
   if(await card.isVisible()&&await card.isEnabled()){await card.click();log({heroPicked:hero});}else log({heroUnavailable:hero});}
  await page.locator('#share-ready').click();json(who+'-joined.json',{at:Date.now(),self:(await page.evaluate(()=>__zillionsProbe())).self});log({stage:'guest-ready'});
 }
 if(host){
  await page.waitForFunction(()=>{const b=document.querySelector('#s-start'),r=__zillionsProbe()?.roster||[];return r.length===3&&r.every(x=>x.ready&&x.state==='connected')&&b&&!b.disabled&&/START/i.test(b.textContent)&&! /WAITING/i.test(b.textContent);},null,{timeout:300000});
  const lobby=await page.evaluate(()=>({self:__zillionsProbe().self,roster:__zillionsProbe().roster,level:__app._shareLobby.level}));json('three-seat-lobby.json',lobby);
  if(lobby.level!==1000002||new Set(lobby.roster.map(x=>x.id)).size!==3)throw Error('wrong real seat count or level: '+JSON.stringify(lobby));
  await page.locator('#s-start').click();
 }
 await page.waitForFunction(()=>__app.game?.levelId===1000002&&!__app._loadingZoom,null,{timeout:220000});
 if(await page.locator('#mission-intro-skip').isVisible())await page.locator('#mission-intro-skip').click();
 // Start and intro buttons disappear under the gameplay HUD. Move the real
 // pointer off the HUD and explicitly clear the menu tooltip before recording.
 await page.mouse.move(576,170);await page.evaluate(()=>{__app.ui._hideTip();});
 const identity=await page.evaluate(()=>({level:__app.game.level.name,difficulty:__app.game.diffKey,roster:__app.game.heroKeys,slot:__app.myPlayer,net:__app.netMode,role:__app.mpRole}));
 if(identity.slot!==seatNo||identity.roster.length!==3||!identity.net)throw Error('invalid seat '+JSON.stringify(identity));json(who+'-start.json',{...identity,at:Date.now(),recordStart:start});log({stage:'founding',...identity});
 let n=0,last='';const orders=file(who+'-orders.jsonl');
 for(;;){const state=await page.evaluate(()=>{const a=__app,g=a.game,h=g?.heroes?.[a.myPlayer];if(!g||!h)return null;
  const nearest=g.zombies.filter(z=>!z.dead&&Math.hypot(z.x-h.x,z.z-h.z)<50).map(z=>({id:z.id,x:+z.x.toFixed(2),z:+z.z.toFixed(2),type:z.key||z.type,d:Math.round(Math.hypot(z.x-h.x,z.z-h.z))})).sort((a,b)=>a.d-b.d).slice(0,5);
  return {p:a.myPlayer,step:g.steps,time:+g.time.toFixed(2),phase:g.phase,over:g.over,won:g.won,site:g.site,hero:{name:h.key,x:+h.x.toFixed(2),z:+h.z.toFixed(2),hp:Math.round(h.hp)},hq:g.hq&&{x:g.hq.cx,z:g.hq.cz,hp:Math.round(g.hq.hp)},gold:Math.floor(g.gold),kills:g.stats.kills,nearest,nests:g.nests.map(n=>({id:n.id,x:n.x,z:n.z,hp:n.hp,alive:n.alive})),boss:g.boss&&{id:g.boss.id,x:g.boss.x,z:g.boss.z,hp:g.boss.hp},prep:g.ironRain?.prep,
    ...(!g.hq?{sites:g.map.sites.map((s,i)=>({i,id:s.referenceId,name:s.name,x:s.x,z:s.z}))}:{plots:g.plots.filter(p=>p.kind==='tower'||p.kind==='camp_militia').slice(0,9).map(p=>({id:p.id,k:p.kind,x:p.cx,z:p.cz,t:p.tier}))})};});
  if(!state)throw Error('match disappeared');json(who+'-state.json',state);
  if(state.over){log({stage:'terminal',state});json(who+'-finish.json',{...state,at:Date.now(),recordStart:start});await wait(host?4500:1600);break;}
  if(existsSync(orders)){const items=readFileSync(orders,'utf8').split('\n');while(n<items.length-1){
   const input=JSON.parse(items[n++]);if(!['horder','cast','pay','builderOrder','builderPause','rally','stance','found','focus','heroUpgrade','hhalt'].includes(input.t))throw Error('unknown order');
   delete input.p;await page.evaluate(c=>__app.issue({...c,p:__app.myPlayer}),input);log({stage:'order',seat:seatNo,step:state.step,cmd:input});
  }}
  if(last!==state.phase||state.step%40<3){log({stage:'state',time:state.time,step:state.step,phase:state.phase,kills:state.kills,hq:state.hq});last=state.phase;}
  await wait(650);
 }
} catch(e){log({failure:e.message});await page.screenshot({path:file(who+'-failure.png'),timeout:12000}).catch(()=>{});throw e;}
finally{await context.close();if(video)json('capture-path.json',{path:await video.path(),recordStart:start});await browser.close();}
