import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {startReviewServer} from './playability-static-server.mjs';
const out=process.env.QA_OUTPUT || '/tmp/castle-flagship-hud';
await mkdir(out,{recursive:true});
const server=await startReviewServer(),browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>window.__castleThreeSeatPreview=true);
 await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui);
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Long Siege');
 await page.locator('.custom-map-row').click();
 assert.match(await page.locator('#cu-detail').textContent(),/FULL SIEGE/);
 for(const [name,width,height] of [['laptop',1366,768],['phone',390,844]]){
  await page.setViewportSize({width,height});await page.screenshot({path:out+'/maps-'+name+'.jpg'});
 }
 await page.setViewportSize({width:1366,height:768});await page.locator('#cu-join').click();await page.locator('#s-start').click();
 await page.waitForFunction(()=>__app.game?.levelId===1000003&&!__app._loadingZoom,null,{timeout:180000});
 await page.evaluate(()=>{const a=__app;a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();a.game.exec({t:'found',s:0,p:0});a.paused=true;
 // UI-only fixture: render a live contract without waiting six minutes or playing an extra game.
 a.game.castleQuests={ops:[{id:'blackbox',stage:'field',x:a.game.heroes[0].x+9,z:a.game.heroes[0].z}]};a.ui.update(a.game);});
 const summary=page.locator('#siege-orders summary');await summary.click();await page.evaluate(()=>__app.ui.update(__app.game));
 assert.match(await page.locator('#siege-count').textContent(),/Spawns 0\/6/);
 assert.match(await page.locator('#siege-quests').textContent(),/Downlink Black Box/);
 for(const [name,width,height] of [['laptop',1366,768],['phone',390,844],['landscape',844,390]]){
  await page.setViewportSize({width,height});
  const box=await page.locator('#siege-orders section').boundingBox();
  assert.ok(box.x>=0 && box.x+box.width<=width+1 && box.y+box.height<=height,name+': orders fit viewport');
  await page.screenshot({path:out+'/orders-'+name+'.jpg'});
 }
 await page.locator('#siege-quests button').first().click();assert.equal(await page.locator('#siege-orders').getAttribute('open'),null);
 assert.deepEqual(errors,[]);console.log('Flagship selection, spawn progress, optional objective and locate passed.');
}finally{await browser.close();await server.close();}
