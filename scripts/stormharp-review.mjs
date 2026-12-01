// Actual ruin click and paid-save restore. QA positions the hero for the camera and repair.
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {startReviewServer} from './playability-static-server.mjs';
const out=process.env.QA_OUTPUT||'/tmp/stormharp-pair';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[],log=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>window.__castleThreeSeatPreview=true);
 await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui);
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Long Siege');
 await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click();
 await page.waitForFunction(()=>__app.game?.levelId===1000003&&!__app._loadingZoom,null,{timeout:180000});
 if(await page.locator('#mission-intro-skip').isVisible())await page.locator('#mission-intro-skip').click();
 const site=await page.evaluate(()=>__app.map.sites.find(s=>s.referenceId==='P03'));
 async function capture(stage,where=site){
  await page.evaluate(({x,z})=>{const a=__app;a.camYaw=1.09;a.focus.set(x+1.4,0,z+1.8);a._recenter=false;a._cameraPinned=false;a.camDist=a._camDistTarget=54;},where);
  const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f+6,f,{timeout:180000});
  await page.screenshot({path:out+'/'+stage+'.jpg',quality:93});log.push(await page.evaluate(stage=>({stage,level:__app.game.levelId,phase:__app.game.phase,site:__app.game.site,keep:__app.game.hq?.hp,coins:__app.game.gold,steps:__app.game.steps}),stage));
 }
 await page.evaluate(s=>{const a=__app,h=a.myHero();h.x=s.x+.5;h.z=s.z+3.5;a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();},site);
 await capture('approach');
 await page.evaluate(()=>{const a=__app;a.game.exec({t:'found',s:a.map.sites.findIndex(s=>s.referenceId==='P03'),p:0});});await capture('claim');
 let partial=null,receipt=null;
 if(!process.env.PAIR_ONLY){
 partial=await page.evaluate(()=>{const a=__app,g=a.game,p=g.plots.find(p=>p.ruinSection&&!p.gate),h=a.myHero();h.x=p.cx;h.z=p.cz-1;a.focus.set(p.cx,0,p.cz);a.camDist=a._camDistTarget=32;return {id:p.id,before:g.stats.spent,cost:g.tierDef(p,1).cost};});
 await page.waitForTimeout(1000);
 const target=await page.evaluate(id=>{const a=__app,s=a.terrain.userData.harp.children.find(f=>f.userData.plotId===id),m=s.children.at(-1),v=m.getWorldPosition(m.position.clone()).project(a.camera),r=a.renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)*r.width/2,r.top+(1-v.y)*r.height/2];},partial.id);
 await page.mouse.click(...target);await page.waitForFunction(id=>__app.game.plots.find(p=>p.id===id)?.tier===1,partial.id);
 receipt=await page.evaluate(()=>({spent:__app.game.stats.spent,remaining:__app.game.plots.filter(p=>p.ruinSection&&!p.tier).length}));
 assert.equal(receipt.remaining,9);assert.equal(receipt.spent-partial.before,partial.cost);await capture('one-section');
 }
 await page.evaluate(async snap=>{await __app.startGame('normal',null,null,snap);},JSON.parse(readFileSync(out+'/paid-save.json')));
 await page.waitForFunction(()=>__app.game.phase==='live'&&!__app._loadingZoom,null,{timeout:180000});await capture('paid-colony');assert.deepEqual(errors,[]);
 writeFileSync(out+'/click.json',JSON.stringify({partial,receipt,errors,log},null,2));
}finally{await browser.close();await server.close()}
