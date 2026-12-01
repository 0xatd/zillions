// Local browser proof. Actual founding, actual paid tower through the regular hold-to-build payment path;
// camera placement only; no reveal, shader changes, or injected ruin meshes.
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {startReviewServer} from './playability-static-server.mjs';
const out=process.env.QA_OUTPUT||'/tmp/north-bay-pair';mkdirSync(out,{recursive:true});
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
 const site=await page.evaluate(()=>__app.map.sites.find(s=>s.referenceId==='P01'));
 async function capture(stage,where=site){
  await page.evaluate(({x,z})=>{const a=__app;a.focus.set(x,0,z+8.5);a._recenter=false;a._cameraPinned=false;a.camDist=a._camDistTarget=58;},where);
  const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f+6,f);
  await page.screenshot({path:out+'/'+stage+'.jpg',quality:93});log.push(await page.evaluate(stage=>({stage,level:__app.game.levelId,phase:__app.game.phase,site:__app.game.site,keep:__app.game.hq?.hp,coins:__app.game.gold,steps:__app.game.steps}),stage));
 }
 await page.evaluate(s=>{const a=__app,h=a.myHero();h.x=s.x+.5;h.z=s.z+3.5;a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();},site);
 await capture('approach');
 await page.evaluate(()=>{const a=__app;a.game.exec({t:'found',s:a.map.sites.findIndex(s=>s.referenceId==='P01'),p:0});});await capture('claim');
 const partial=await page.evaluate(()=>{const a=__app,g=a.game,p=g.plots.filter(p=>p.coastalLock).at(-2),h=a.myHero();h.x=p.cx;h.z=p.cz-1;a.focus.set(p.cx,0,p.cz);a.camDist=a._camDistTarget=32;return {id:p.id,before:g.stats.spent,cost:g.tierDef(p,1).cost};});
 await page.waitForTimeout(1000);
 const target=await page.evaluate(id=>{const a=__app,s=a.terrain.userData.coastalRuins.userData.lockFootings.children.find(f=>f.userData.plotId===id),m=s.children.at(-1),v=m.getWorldPosition(m.position.clone()).project(a.camera),r=a.renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)*r.width/2,r.top+(1-v.y)*r.height/2];},partial.id);
 await page.mouse.click(...target);await page.waitForFunction(id=>__app.game.plots.find(p=>p.id===id)?.tier===1,partial.id);
 const receipt=await page.evaluate(()=>({spent:__app.game.stats.spent,remaining:__app.game.plots.filter(p=>p.coastalLock&&!p.tier).length}));
 assert.equal(receipt.remaining,6);assert.equal(receipt.spent-partial.before,partial.cost);await capture('one-section');
 const built=await page.evaluate(()=>{
  const a=__app,g=a.game,h=a.myHero(),p=g.plots.find(p=>p.kind==='tower');
  let found=false;
  for(let dz=-1;dz<=p.size;dz++)for(let dx=-1;dx<=p.size;dx++){
   const X=p.x+dx,Z=p.z+dz;if(found||!g.map.isWalkable(X,Z)||g.occ[g.map.idx(X,Z)])continue;
   h.x=X+.5;h.z=Z+.5;if(g.buildTargetFor(h)?.plot.id===p.id)found=true;
  }
  if(!found)throw new Error('No legal interaction apron for the watchtower');
  const old=g.gold;g.exec({t:'raise',p:0,id:p.id});
  for(let i=0;i<600&&p.tier===0;i++)g._updatePlots(1/30);
  return {spent:old-g.gold,tier:p.tier,gold:g.gold};
 });
 assert.ok(built.spent>0&&built.tier===1,JSON.stringify(built));await capture('restore');
 // A fully built comparison, deliberately staged rather than presented as a full playthrough.
 const full=await page.evaluate(()=>{const g=__app.game;
 for(const p of [...g.plots])if(!p.tier)g._construct(p,true);
 g.setStance('defend',0);
 return g.plots.map(({kind,tier})=>({kind,tier}));});
 await capture('full-staged');
 assert.deepEqual(errors,[]);writeFileSync(out+'/proof.json',JSON.stringify({errors,log,partial,receipt,built,full,staged:true},null,2));
}finally{await browser.close();await server.close()}
