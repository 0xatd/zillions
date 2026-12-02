// Three isolated local Custom Battle players. No accounts, recruitment or production services.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {relay} from './coop-test-relay.mjs';
import {startReviewServer} from './playability-static-server.mjs';
const site=await startReviewServer(), mail=await relay(), browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const picks=['scott','alexander','danny'], pages=[];
const wait=(p,fn,arg)=>p.waitForFunction(fn,arg,{timeout:110000});
async function open(url){
 const ctx=await browser.newContext({viewport:{width:800,height:600}});
 await ctx.addInitScript(relay=>{window.__castleThreeSeatPreview=true;window.__zillionsProbeEnabled=true;window.__zillionsShareRelay=relay;window.RTCPeerConnection=function(){throw Error('test relay only')};},mail.url);
 const p=await ctx.newPage();p.setDefaultTimeout(35000);await p.goto(url,{waitUntil:'domcontentloaded'});await wait(p,()=>window.__app?.ui);await p.evaluate(()=>{__app.renderer.render=()=>{}});pages.push(p);return p;
}
async function pick(p,key){
 const options=p.locator('#match-options');
 if(await options.isVisible() && !await options.evaluate(detail=>detail.open)) await options.locator('summary').click();
 console.log('selecting',key);const card=p.locator('#herorow .herocard[data-key="'+key+'"]');assert.ok(await card.isVisible()&&await card.isEnabled(),key+' unavailable in custom lobby');await card.click();
}
async function check(p,i){
 await wait(p,()=>__app.game?.levelId===1000003&&!__app._loadingZoom&&!__app.startBarrier);
 const state=await p.evaluate(()=>({keys:__app.game.heroKeys,local:__app.game.heroes[__app.myPlayer].key,slot:__app.myPlayer,fronts:__app.game.nests.length}));
 assert.deepEqual(state,{keys:picks,local:picks[i],slot:i,fronts:12});console.log(JSON.stringify(state));
}
async function order(i,goal){
 const p=pages[i];await p.evaluate(kind=>{__app.issue({t:'hhalt',k:kind,p:__app.myPlayer})},goal);
 await Promise.all(pages.map(q=>wait(q,([i,x])=>__app.game?.heroes[i]?.orderKind===x,[i,goal])));console.log('order acknowledged on all three:',i,picks[i],goal);
}
try{
 const h=await open(site.url);await h.locator('#a-play').click();await h.locator('#cu-search').fill('The Long Siege');await h.locator('.custom-map-row').first().click();await h.locator('#cu-invite').click();
 await pick(h,picks[0]);await h.locator('#share-url').waitFor({state:'visible'});const invite=await h.locator('#share-url').inputValue();
 const mapCard=h.locator('#levelrow [data-level="1000003"]');
 assert.equal(await mapCard.locator('.lvnum').count(),0,'the map card must not expose the internal ID');
 for(const key of picks.slice(1)){
   const g=await open(invite);await g.getByText(/You're in as /).waitFor();await pick(g,key);
   await wait(h,k=>__app._shareLobby.seats.some(s=>s.hero===k),key);
   await g.locator('#share-ready').click();
 }
 await wait(h,()=>__app._shareLobby.seats.length===3&&__app._shareLobby.seats.every(s=>s.ready)&&!document.querySelector('#s-start').disabled);
 assert.deepEqual(await h.evaluate(()=>__app._shareLobby.seats.map(s=>s.hero)),picks);console.log('lobby verified',picks);
 await h.locator('#s-start').click();await Promise.all(pages.map(check));for(let i=0;i<3;i++)await order(i,'hold');
 await pages[2].reload({waitUntil:'domcontentloaded'});await check(pages[2],2);await order(2,'stop');
 console.log('PASS: three custom picks, actual launch, individual orders, Danny refresh and post-refresh order');
}catch(error){for(const p of pages){console.error(await p.evaluate(()=>({step:__app.game?.steps,paused:__app.paused,barrier:__app.startBarrier,hero:__app.myPlayer,orders:__app.game?.heroes.map(h=>[h.key,h.orderKind]),intro:!!__app.missionIntro,wait:document.querySelector('#waitind')?.textContent})).catch(()=>null));}throw error;}finally{await browser.close();await site.close();mail.server.closeAllConnections();mail.server.close();}
