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
 const p=await ctx.newPage();p.setDefaultTimeout(35000);await p.goto(url,{waitUntil:'domcontentloaded'});await wait(p,()=>window.__app?.ui);await p.evaluate(()=>{__app.renderer.render=()=>{}});pages.push(p);return p;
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
 const indices=await h.evaluate(()=>{const g=__app.game,used=new Set();return g.heroes.map(hero=>{const result=g.map.sites.map((site,i)=>({i,d:Math.hypot(hero.x-site.x,hero.z-site.z)})).filter(o=>!used.has(o.i)).sort((a,b)=>a.d-b.d||a.i-b.i)[0];used.add(result.i);return result.i;});});
 // Ordinary input orders only: move each commander to a different ruin, claim, then confirm all clients see all Keep owners.
 await Promise.all(pages.map((page,i)=>page.evaluate(s=>{const a=__app,b=a.map.sites[s];a.issue({t:'horder',p:a.myPlayer,k:'move',x:b.x+.5,z:b.z+.5});},indices[i])));
 await Promise.all(pages.map((page,i)=>wait(page,idx=>{const a=__app,h=a.myHero(),s=a.map.sites[idx];return a.game.commanderBases[a.myPlayer].site===idx || a.game.captureStatus(a.myPlayer)?.site===idx;},indices[i])));
 await Promise.all(indices.map((idx,i)=>wait(h,([i,idx])=>__app.game.commanderBases?.[i].site===idx,[i,idx])));
 const checkBases=async p=>{await wait(p,()=>__app.game.commanderBases.filter(b=>b.site>=0).length===4);assert.deepEqual(await p.evaluate(()=>__app.game.commanderBases.map(b=>b.site)),indices);assert.equal(await p.evaluate(()=>__app.game.mode),'battle-or-ally');};
 await Promise.all(pages.map(checkBases));console.log('All four clients see four owners and four claimed ruins',indices);
 const offer=async(from,to)=>{const p=pages[from];await p.evaluate(()=>document.querySelector('#siege-orders').open=true);await p.locator('#siege-diplomacy button').filter({hasText:'Seat '+(to+1)+' ·'}).click();};
 await offer(0,1);await wait(pages[1],()=>__app.game.castleRelations?.offers[0]&2);await offer(1,0);
 await Promise.all(pages.map(p=>wait(p,()=>__app.game.castleRelations.sides[0]===__app.game.castleRelations.sides[1]&&__app.game.castleRelations.sides[1]!==__app.game.castleRelations.sides[2])));
 await pages[2].reload({waitUntil:'domcontentloaded'});await check(pages[2],2);await checkBases(pages[2]);assert.deepEqual(await pages[2].evaluate(()=>__app.game.castleRelations.sides),[0,0,2,3]);await order(2,'stop');
 console.log('PASS four seats independently moved/claimed, bilateral alliance replicated, guest reconnect restored ownership and sides');

}catch(error){for(const p of pages){console.error(await p.evaluate(()=>({step:__app.game?.steps,paused:__app.paused,barrier:__app.startBarrier,hero:__app.myPlayer,orders:__app.game?.heroes.map(h=>[h.key,h.orderKind]),intro:!!__app.missionIntro,wait:document.querySelector('#waitind')?.textContent})).catch(()=>null));}throw error;}finally{await browser.close();await site.close();mail.server.closeAllConnections();mail.server.close();}
