import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
const out=process.env.QA_OUTPUT??'/tmp/iron-rain-rival-ui';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [tag,width,height] of [['laptop',1280,800],['phone',390,844]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:tag==='phone'}),errors=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>window.__castleThreeSeatPreview=true);await p.goto(server.url);await p.waitForFunction(()=>window.__app?.ui);
 const snap=JSON.parse((await import('node:fs')).readFileSync(process.env.RAID_SNAPSHOT));
 const result=await p.evaluate(async snap=>{const a=__app;await a.startGame('normal',null,{heroes:snap.heroKeys,myPlayer:0,role:'guest',level:1000003,mode:'battle-or-ally',match:{seed:518}},snap);
 a.paused=true;a.missionIntro=null;a.mpRole=null;a.netMode=false;a.ui.setWaiting(false);a.ui.closeGameChat();a.ui.hideMissionIntro();a.ui.hideCoach();
 const g=a.game,b=g.buildings.find(b=>b.alive&&b.expansionHall);g.events.length=0;g._damageBuilding(b,1);g._damageBuilding(b,1);const events=g.events.filter(e=>e.type==='outpostAttack');if(events.length!==1)throw Error('missing or duplicated first-hit warning');
 a.myPlayer=2;a._consumeEvents();if(document.body.innerText.includes('The Last Grip is under attack!'))throw Error('enemy received alarm');
 a.renderer.render(a.scene,a.camera);a.renderer.render=()=>{};a.myPlayer=0;g.events.push(...events);a._consumeEvents();for(const id of a.ui._toastTimers.values())clearTimeout(id);return events;
 },snap);
 const toast=p.getByText('The Last Grip is under attack!',{exact:true});await toast.waitFor({state:'visible',timeout:3000});const box=await toast.boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1);
 await p.screenshot({path:out+'/'+tag+'.jpg',quality:78,timeout:60000});console.log(tag,JSON.stringify({box,result}));assert.deepEqual(errors,[]);await p.close();
}}finally{await browser.close();await server.close();}
