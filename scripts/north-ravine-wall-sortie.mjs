import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/ravine-sortie';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await b.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180));});
 await page.addInitScript(()=>window.__castleThreeSeatPreview=true);await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui);
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Long Siege');await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click();
 await page.waitForFunction(()=>__app.game?.levelId===1000003&&!__app._loadingZoom,null,{timeout:240000});
 const frame=async(n=3)=>{const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f,f+n,{timeout:120000});};
 await page.evaluate(()=>{
 const a=__app,g=a.game,i=a.map.sites.findIndex(s=>s.referenceId==='P06'),s=a.map.sites[i],h=a.myHero();a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();h.x=s.x+.5;h.z=s.z+3.5;g.exec({t:'found',s:i,p:0});h.x=223.5;h.z=111.5;
 a.camYaw=1.23;a.focus.set(227,0,113);a._recenter=false;a._cameraPinned=false;a.camDist=a._camDistTarget=49;
 window.qa={shots:[],climb:false,towers:0};const emit=g.emit.bind(g);g.emit=e=>{if(e.type==='shot'){if(e.buildingId)qa.towers++;const u=g.units.find(o=>o.id===e.fromId);if(u?.deck?.climb===1)qa.shots.push({...e,step:g.steps});}emit(e);};
 });await frame();await page.screenshot({path:out+'/before.jpg'});console.log('before');
 await page.evaluate(()=>{
 const a=__app,g=a.game,can=a.renderer.domElement,stream=can.captureStream(20),buf=[],rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3500000});rec.ondataavailable=e=>buf.push(e.data);window.stopProof=()=>new Promise(resolve=>{rec.onstop=async()=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(new Blob(buf,{type:'video/webm'}));};rec.stop();});rec.start(250);
 const p=g.plots.find(p=>p.name==='Switchback Gate');const h=a.myHero(),gold=g.gold;let found=false;
 for(let j=-2;j<=2&&!found;j++)for(let i=-2;i<=2&&!found;i++){let X=p.x+i,Z=p.z+j;if(!g._safeTile(X+.5,Z+.5))continue;h.x=X+.5;h.z=Z+.5;found=g.buildTargetFor(h)?.plot.id===p.id;}
 if(!found)throw Error('gate payment unreachable');g.exec({t:'raise',p:0,id:p.id});for(let n=0;n<900&&!p.tier;n++)g._updatePlots(1/30);
 if(!p.tier||!(g.gold<gold))throw Error('payment failed');qa.spent=gold-g.gold;g.setStance('defend',0);
 });await page.waitForFunction(()=>__app.game.units.some(u=>u.deck?.climb===1),null,{timeout:180000});console.log('deployed');
 await page.evaluate(()=>{const g=__app.game;for(let j=0;j<6;j++)g._spawnZombie('walker',229.5,113.4+j*.31,true,true);});
 await page.waitForFunction(()=>qa.shots.length>=3,null,{timeout:120000});await frame(8);await page.screenshot({path:out+'/after.jpg'});const data=await page.evaluate(()=>stopProof());writeFileSync(out+'/sortie.webm',Buffer.from(data,'base64'));
 const report=await page.evaluate(()=>({spent:qa.spent,shots:qa.shots,towers:qa.towers,decks:__app.game.units.filter(o=>o.deck).map(o=>({id:o.id,key:o.key,climb:o.deck.climb,xyz:[o.x,o.deck.climb*o.deck.height,o.z]}))}));writeFileSync(out+'/report.json',JSON.stringify({errors,...report},null,2));assert.deepEqual(errors,[]);assert.equal(report.towers,0);console.log('complete',report.shots.length);
}finally{await b.close();await server.close();}
