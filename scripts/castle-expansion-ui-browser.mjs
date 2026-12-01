// Rendered, accelerated occupation and raid fixture. Fresh two-player simulation;
// position fixtures replace travel. All captures, damage, timers and rewards use
// the normal command/simulation paths; no enemy HP, attack stats or wallets edited.
import {startReviewServer} from './playability-static-server.mjs';
import {chromium} from 'playwright';import {mkdirSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT??'/tmp/castle-expansion-ui';mkdirSync(out,{recursive:true});
const s=await startReviewServer(),b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [tag,width,height] of [['laptop',1280,800],['phone',390,844]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:tag==='phone'});p.setDefaultTimeout(90000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>window.__castleThreeSeatPreview=true);await p.goto(s.url);await p.waitForFunction(()=>window.__app?.ui);
 const start=await p.evaluate(async()=>{
 const a=__app;await a.startGame('normal',null,{heroes:['scott','alexander'],myPlayer:1,role:'guest',level:1000003,mode:'battle-or-ally',match:{seed:999}});
 a.mpRole=null;a.netMode=false;a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();a.ui.closeGameChat();a.ui.setWaiting(false);
 const g=a.game,s=g.map.sites;
 // Hold wall clock: the test explicitly advances normal 30Hz sim ticks so screenshot latency never fills a timer.
 a.paused=true; const move=(seat,i,dx=.5,dz=.5)=>{const site=s[i];const [x,z]=g._reseat(site.x+dx,site.z+dz);Object.assign(g.heroes[seat],{x,z});};
 const advance=n=>{for(let i=0;i<n;i++)g.update(1/30);a.ui.update(g,a.myPlayer);};window.qa={move,advance};
 const clean=(site,index)=>g.map.isWalkable(site.x,site.z)&&g.zombies.every(z=>z.dead||Math.hypot(z.x-site.x,z.z-site.z)>24);
 const safe=s.map((r,i)=>({r,i})).filter(({r,i})=>clean(r,i));
 const homeA=safe[0],homeB=safe.find(({r})=>Math.hypot(r.x-homeA.r.x,r.z-homeA.r.z)>75);
 move(0,homeA.i);move(1,homeB.i);advance(465);
 if(!g.hqFor(0)||!g.hqFor(1))throw Error('No starting Keeps '+JSON.stringify(g.heroes.map((_,p)=>g.captureStatus(p))));
 for(const c of g.commanderBases)if(c.crew)c.crew.paused=true;
 const annex=safe.find(({r,i})=>g.commanderBases.every(c=>Math.hypot(r.x-s[c.site].x,r.z-s[c.site].z)>45));qa.site=annex.i;qa.homeB=homeB.i;
 move(1,annex.i);advance(90);a.focus.set(annex.r.x,0,annex.r.z);a._recenter=true;a._cameraPinned=true;
 return {site:qa.site,read:g.captureStatus(1),base:g.hqFor(1).id};});
 const box=p.locator('#site-capture'),proof={start};
 async function shot(key){await p.screenshot({path:out+'/'+tag+'-'+key+'.jpg',quality:82});proof[key]=await box.innerText();}
 assert.equal(start.read.state,'capturing');await shot('01-hold');assert.equal(await box.locator('button:visible').count(),0);
 const contested=await p.evaluate(()=>{const g=__app.game;qa.move(0,qa.site,3,.5);const t=g.captureStatus(1).progress;qa.advance(60);return {t,read:g.captureStatus(1)};});assert.equal(contested.read.state,'contested');assert.equal(contested.read.progress,contested.t);await shot('02-contested');
 const before=await p.evaluate(async()=>{const a=__app,g=a.game;qa.move(0,g.commanderBases[0].site);qa.advance(390);const hall=g.buildings.find(b=>b.expansionHall&&b.ownerSeat===1);
 if(!hall)throw Error('No hall '+JSON.stringify(g.captureStatus(1)));
 qa.move(1,qa.homeB,4,0);qa.move(0,qa.site,4,2);a.myPlayer=0;(await import('/src/fog-of-war.js')).setFogViewer(g,0);a.ui.initHUD(g,0);a.ui.update(g,0);return {hall:hall.hp,max:hall.maxHp,read:g.captureStatus(0)};});
 assert.equal(before.hall,before.max);assert.equal(before.read.state,'enemy');proof.before=before;await shot('03-raid');await box.getByRole('button',{name:'Attack defenses'}).click();
 const raid=await p.evaluate(()=>{const a=__app,g=a.game,h=g.heroes[0],site=qa.site,started=h.raidSeat,t0=g.time;let hit=false;
 for(let i=0;i<30*170&&!g.over&&g.expansionAt(site).state==='held';i++){g.update(1/30);if(g.buildings.some(b=>b.expansionSite===site&&b.hp<b.maxHp))hit=true;}
 qa.advance(60);return {started,hit,post:g.expansionAt(site),read:g.captureStatus(0),elapsed:g.time-t0,hall:g.buildings.find(b=>b.expansionSite===site&&b.expansionHall)?.hp};});proof.raid=raid;console.log(tag,'raid',JSON.stringify(raid));assert.equal(raid.started,1);assert.ok(raid.hit);assert.equal(raid.post.state,'ruined');assert.equal(raid.read.state,'capturing');
 await shot('04-retake');assert.equal(await box.locator('button:visible').count(),0);
 proof.after=await p.evaluate(()=>{const g=__app.game;qa.advance(450);return {post:g.expansionAt(qa.site),read:g.captureStatus(0),alive:g.castleRelations.alive,oldHome:g.hqFor(1)?.hp};});
 assert.equal(proof.after.post.ownerSeat,0);assert.equal(proof.after.post.lastOwner,1);assert.ok(proof.after.oldHome>0);await shot('05-captured');assert.deepEqual(errors,[]);writeFileSync(out+'/'+tag+'.json',JSON.stringify(proof,null,2));console.log(tag,'passed');await p.close();}
}finally{await b.close();await s.close();}
