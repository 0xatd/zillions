import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
const out=process.env.QA_OUTPUT??'/tmp/iron-rain-rival-ui';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [tag,width,height] of [['laptop',1280,800],['phone',390,844]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:tag==='phone'}),errors=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>window.__castleThreeSeatPreview=true);await p.goto(server.url);await p.waitForFunction(()=>window.__app?.ui);
 await p.evaluate(()=>{__app.ui._showScreen('custom');__app.ui.showCustomBrowser({offline:true});});
 await p.locator('#cu-search').fill('Battle or Ally');await p.locator('.custom-map-row').click();await p.screenshot({path:out+'/'+tag+'-custom.jpg',quality:76});
 await p.getByRole('combobox',{name:'Iron Rain rules'}).selectOption('battle-or-ally');await p.locator('#cu-stage').click();assert.deepEqual(await p.evaluate(()=>[__app.ui.selectedMode,__app.ui.selectedLevel]),['battle-or-ally',1000003]);await p.screenshot({path:out+'/'+tag+'-setup.jpg',quality:76});
 // UI fixture: four-seat sim, seat 1, with a first founder and a guest still scouting.
 await p.evaluate(async()=>{const a=__app;await a.startGame('normal',null,{heroes:['scott','danny','alexander','scott'],myPlayer:1,role:'guest',level:1000003,mode:'battle-or-ally',match:{seed:999}});
 const g=a.game,s=g.map.sites;const safe=s.filter(x=>g.map.isWalkable(x.x,x.z)&&g.zombies.every(z=>z.dead||Math.hypot(x.x-z.x,x.z-z.z)>24));
 const x=safe[0],y=safe.find(y=>Math.hypot(y.x-x.x,y.z-x.z)>75);
 for(const [p,r]of [[0,x],[1,y]])Object.assign(g.heroes[p],{x:r.x+.5,z:r.z+.5});
 a.paused=true;a.missionIntro=null;a.mpRole=null;a.netMode=false;a.ui.setWaiting(false);a.ui.closeGameChat();a.ui.hideMissionIntro();a.ui.hideCoach();
 for(let i=0;i<75;i++)g.update(1/30);a.ui.update(g,1);});
 assert.match(await p.locator('#site-capture').innerText(),/Hold the site/);await p.screenshot({path:out+'/'+tag+'-claim.jpg',quality:76});
 await p.evaluate(()=>{const a=__app,g=a.game;for(let i=0;i<430;i++)g.update(1/30);if(!g.hqFor(1))throw Error('No Keep');g.commanderBases[1].gold=767;document.querySelector('#siege-orders').open=true;a.ui.update(g,1);});
 assert.match(await p.locator('#r-gold').innerText(),/767/);
 assert.equal(await p.locator('#siege-diplomacy button').filter({hasText:/Offer alliance|Awaiting Keeps/}).count(),3);
 await p.screenshot({path:out+'/'+tag+'-diplomacy.jpg',quality:76});
 const data=await p.evaluate(()=>({gold:document.querySelector('#r-gold').innerText,buttons:[...document.querySelectorAll('#siege-diplomacy button')].map(b=>b.innerText),panel:document.querySelector('#siege-orders section').getBoundingClientRect().toJSON()}));assert.ok(data.panel.left>=0 && data.panel.right<=width+1);
 assert.deepEqual(errors,[]);writeFileSync(out+'/'+tag+'.json',JSON.stringify(data));console.log(tag,data);await p.close();
}}finally{await browser.close();await server.close();}
