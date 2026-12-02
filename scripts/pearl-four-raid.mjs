import {readFileSync} from 'node:fs';
import {portageRoutes} from '../src/castle-pearl-portage.js';
const fixture=JSON.parse(readFileSync(process.env.RAID_SNAPSHOT));
// Four isolated local Custom Battle players. No accounts, recruitment or production services.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {relay} from './coop-test-relay.mjs';
import {startReviewServer} from './playability-static-server.mjs';
const site=await startReviewServer(), mail=await relay(), browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const picks=['scott','alexander','danny','john'], pages=[];
const wait=(p,fn,arg)=>p.waitForFunction(fn,arg,{timeout:110000});
async function open(url){
 const ctx=await browser.newContext({viewport:{width:800,height:600}});
 await ctx.addInitScript(relay=>{window.__castleThreeSeatPreview=true;window.__zillionsProbeEnabled=true;window.__zillionsShareRelay=relay;window.RTCPeerConnection=function(){throw Error('test relay only')};},mail.url);
 const p=await ctx.newPage();p.setDefaultTimeout(35000);await p.goto(url,{waitUntil:'domcontentloaded'});await wait(p,()=>window.__app?.ui);await p.evaluate(()=>{__app.renderer.render=()=>{}});await p.evaluate(snap=>{const a=__app,orig=a.startGame;a.startGame=function(d,k,mp,s){return orig.call(this,d,k,mp,s||snap)}} ,fixture);pages.push(p);return p;
}
async function pick(p,key){
 console.log('selecting',key);const card=p.locator('#herorow .herocard[data-key="'+key+'"]');assert.ok(await card.isVisible()&&await card.isEnabled(),key+' unavailable in custom lobby');await card.click();
}
async function check(p,i){
 await wait(p,()=>__app.game?.levelId===1000003&&!__app._loadingZoom&&!__app.startBarrier);
 const state=await p.evaluate(()=>({keys:__app.game.heroKeys,local:__app.game.heroes[__app.myPlayer].key,slot:__app.myPlayer,fronts:__app.game.nests.length}));
 assert.deepEqual(state,{keys:picks,local:picks[i],slot:i,fronts:12});console.log(JSON.stringify(state));
}
async function order(i,goal){
 const p=pages[i];await p.evaluate(kind=>{__app.issue({t:'hhalt',k:kind,p:__app.myPlayer})},goal);
 await Promise.all(pages.map(q=>wait(q,([i,x])=>__app.game?.heroes[i]?.orderKind===x,[i,goal])));console.log('order acknowledged on all four:',i,picks[i],goal);
}
try{
 const h=await open(site.url);await h.locator('#a-play').click();await h.locator('#cu-search').fill('Battle or Ally');await h.locator('.custom-map-row').first().click();await h.getByRole('combobox',{name:'Iron Rain rules'}).selectOption('battle-or-ally');await h.locator('#cu-stage').click();
 await pick(h,picks[0]);await h.locator('#s-invite').click();await h.locator('#share-url').waitFor({state:'visible'});const invite=await h.locator('#share-url').inputValue();
 for(const key of picks.slice(1)){
   const g=await open(invite);await g.getByText(/You're in as /).waitFor();await pick(g,key);
   await wait(h,k=>__app._shareLobby.seats.some(s=>s.hero===k),key);
   await g.locator('#share-ready').click();
 }
 await wait(h,()=>__app._shareLobby.seats.length===4&&__app._shareLobby.seats.every(s=>s.ready)&&!document.querySelector('#s-start').disabled);
 assert.deepEqual(await h.evaluate(()=>__app._shareLobby.seats.map(s=>s.hero)),picks);console.log('lobby verified',picks);
 await h.locator('#s-start').click();await Promise.all(pages.map(check));

 const ann=14,sitePt=await h.evaluate(s=>__app.map.sites[s],ann);
 const move=async(p,x,z)=>pages[p].evaluate(([x,z])=>__app.issue({t:'horder',k:'move',p:__app.myPlayer,x,z}),[x,z]);
 const raider=pages[2],read=p=>p.evaluate(s=>{const g=__app.game,e=g.expansionAt(s),hall=g.buildings.find(b=>b.alive&&b.expansionHall&&b.expansionSite===s);return {t:g.time,e,hp:hall?.hp,gold:g.commanderBases.map((b,i)=>g.goldFor(i)),rates:g.commanderBases.map(b=>b.incomeRate),heroes:g.heroes.map(u=>[u.x,u.z,u.dead]),capture:g.captureStatus(2)}},ann);
 console.log('INITIAL',JSON.stringify(await read(h)));
 for(const [i,[x,z]] of portageRoutes.flank.slice(1).entries()){await move(2,x,z);await wait(raider,([x,z,r])=>{const u=__app.myHero();return !u.dead&&Math.hypot(u.x-x,u.z-z)<r;},[x,z,i===7?4:.7]);}
 const raid=()=>raider.evaluate(s=>{const g=__app.game,b=g.buildings.find(b=>b.expansionHall&&b.expansionSite===s&&b.alive);if(b)__app.issue({t:'horder',p:2,k:'attack',rival:0,site:s,x:b.cx,z:b.cz})},ann);
 await raid();await wait(raider,s=>__app.game.buildings.some(b=>b.expansionSite===s&&b.expansionHall&&b.hp<b.maxHp),ann);
 // Fourth scripted guest enters the capture circle while the old center stands, then withdraws.
 await move(3,sitePt.x+.5,sitePt.z+4);await wait(pages[3],s=>__app.game.captureStatus(3)?.site===s,ann);
 await wait(raider,s=>__app.game.expansionAt(s)?.state==='ruined',ann);await Promise.all(pages.map(p=>wait(p,s=>__app.game.captureStatus(2)?.state==='contested',ann)));
 console.log('CONTESTED',JSON.stringify(await read(h)));await move(3,102.5,246.5);
 await Promise.all(pages.map(p=>wait(p,s=>__app.game.expansionAt(s)?.ownerSeat===2,ann)));console.log('CAPTURED',JSON.stringify(await read(h)));const pre=await read(h);
 await Promise.all(pages.map(p=>wait(p,s=>{const g=__app.game;return g.time>g.expansionAt(s).activeAt+12},ann)));
 const post=await read(h);assert.ok(post.rates[2]>pre.rates[2] && post.gold[2]>pre.gold[2]);assert.equal(post.rates[0],pre.rates[0]);console.log('PRODUCING',JSON.stringify(post));
 await raider.reload({waitUntil:'domcontentloaded'});await check(raider,2);const restored=await read(raider);assert.equal(restored.e.ownerSeat,2);assert.equal(restored.rates[2],post.rates[2]);await order(2,'stop');console.log('PASS raid, contest, transfer, activation, payout, reconnect on four relay clients');
}catch(error){for(const p of pages){console.error(await p.evaluate(()=>({step:__app.game?.steps,paused:__app.paused,barrier:__app.startBarrier,hero:__app.myPlayer,orders:__app.game?.heroes.map(h=>[h.key,h.orderKind]),intro:!!__app.missionIntro,wait:document.querySelector('#waitind')?.textContent})).catch(()=>null));}throw error;}finally{await browser.close();await site.close();mail.server.closeAllConnections();mail.server.close();}
