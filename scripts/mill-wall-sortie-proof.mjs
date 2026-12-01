import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/mill-sortie';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await b.newPage({viewport:{width:1100,height:650}}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180));});
 await page.addInitScript(()=>window.__castleThreeSeatPreview=true);await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui,null,{timeout:160000});
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Long Siege');await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click();
 await page.waitForFunction(()=>__app.game?.levelId===1000003&&!__app._loadingZoom,null,{timeout:240000});
 const frame=async(n=3)=>{const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f,f+n,{timeout:120000});};
 await page.evaluate(()=>{
 const a=__app,g=a.game,i=a.map.sites.findIndex(s=>s.referenceId==='P09'),s=a.map.sites[i],h=a.myHero();a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();h.x=s.x+.5;h.z=s.z+3.5;g.exec({t:'found',s:i,p:0});h.x=127.5;h.z=146.5;
 a.controlMode='fight';a.camYaw=1.22;a.focus.set(122,0,148);a._recenter=false;a._cameraPinned=false;a.camDist=a._camDistTarget=27;
 window.qa={shots:[],climb:false,towers:0};const emit=g.emit.bind(g);g.emit=e=>{if(e.type==='shot'){if(e.buildingId)qa.towers++;const u=g.units.find(o=>o.id===e.fromId);if(u?.deck?.climb===1)qa.shots.push({...e,step:g.steps});}emit(e);};
 });await frame();await page.screenshot({path:out+'/before.jpg'});console.log('before');
 await page.evaluate(()=>{
 const a=__app,g=a.game,can=a.renderer.domElement,stream=can.captureStream(20),buf=[],rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3500000});rec.ondataavailable=e=>buf.push(e.data);window.stopProof=()=>new Promise(resolve=>{rec.onstop=async()=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(new Blob(buf,{type:'video/webm'}));};rec.stop();});rec.start(250);
 const p=g.plots.find(p=>p.name==='Haul Road Tollgate');g._construct(p,true);g.setStance('defend',0);
 });await page.waitForFunction(()=>__app.game.units.filter(u=>u.deck?.climb===1).length>=2,null,{timeout:180000});console.log('deployed');
 await page.evaluate(()=>{const g=__app.game;for(let j=0;j<10;j++)g._spawnZombie('walker',119.2-(j%2)*.65,147.8+Math.floor(j/2)*.27,true,true);});
 await page.waitForFunction(()=>qa.shots.length>=2,null,{timeout:90000});await frame(8);await page.screenshot({path:out+'/after.jpg'});const data=await page.evaluate(()=>stopProof());writeFileSync(out+'/sortie.webm',Buffer.from(data,'base64'));
 const report=await page.evaluate(()=>({shots:qa.shots,towers:qa.towers,decks:__app.game.units.filter(o=>o.deck).map(o=>({id:o.id,key:o.key,climb:o.deck.climb,xyz:[o.x,o.deck.climb*o.deck.height,o.z]}))}));writeFileSync(out+'/report.json',JSON.stringify({errors,...report},null,2));assert.deepEqual(errors,[]);assert.equal(report.towers,0);console.log('complete',report.shots.length);
}finally{await b.close();await server.close();}
