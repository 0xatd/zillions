import {startReviewServer} from './playability-static-server.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.QA_OUTPUT||'/tmp/zillions-castle-study';mkdirSync(out,{recursive:true});
const server=await startReviewServer();
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 for(const [name,width,height] of [['laptop',1366,768],['phone',390,844],['landscape',844,390]]){
  if(process.env.QA_VIEWPORT&&process.env.QA_VIEWPORT!==name)continue;
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui);
  await page.locator('#a-play').click();await page.locator('#cu-search').fill('Terrain Study');
  await page.locator('.custom-map-row').click();
  assert.ok(await page.locator('#cu-create').isDisabled());
  await page.screenshot({path:`${out}/maps-${name}.png`});
  await page.locator('#cu-join').click();
  assert.equal(await page.evaluate(()=>__app.ui.selectedLevel),1000001);
  assert.ok(await page.locator('#s-invite').isDisabled());
  await page.screenshot({path:`${out}/setup-${name}.png`});
  await page.locator('#s-start').click();
  await page.waitForFunction(()=>__app.game?.levelId===1000001&&!__app._loadingZoom,{timeout:120000});
  if(await page.locator('#mission-intro-skip').isVisible())await page.locator('#mission-intro-skip').click();
  await page.evaluate(site=>{__app.game.exec({t:'found',s:site,p:0});},Number(process.env.QA_SITE)||0);
  await page.waitForFunction(()=>__app.game.phase==='live');
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>Math.hypot(__app.focus.x-__app.myHero().x,__app.focus.z-__app.myHero().z)<.6,{timeout:60000});
  if(process.env.QA_CAMDIST)await page.evaluate(d=>{__app.camDist=d;__app._camDistTarget=d;},Number(process.env.QA_CAMDIST));
  const rendered=await page.evaluate(()=>__app.renderer.info.render.frame);
  await page.waitForFunction(frame=>__app.renderer.info.render.frame>frame+1,rendered,{timeout:60000});
  await page.screenshot({path:`${out}/terrain-${name}.png`});
  const status=await page.evaluate(()=>({site:__app.game.site,sites:__app.map.sites.length,plots:__app.game.plots.length,nests:__app.game.nests.length,level:__app.game.levelId}));
  assert.equal(status.nests,0);assert.ok(status.plots>10);assert.deepEqual(errors,[]);
  writeFileSync(`${out}/status-${name}.json`,JSON.stringify({status,errors},null,2));
  // A live-room setup must never offer the unsupported local-only level.
  await page.evaluate(()=>__app.ui.showSetup({mode:'campaign',online:{custom:true,join_code:'FIXTURE',max_players:4,players:[]},level:1}));
  assert.equal(await page.locator('#levelrow [data-level="1000001"]').count(),0);
  console.log(name,status);await page.close();
 }
}finally{await browser.close();await server.close();}
