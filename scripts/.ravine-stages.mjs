// Combined live-source quadrant review. No response overrides or global fog reveal.
import {startReviewServer} from './playability-static-server.mjs';
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/zillions-quadrant-review';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),browser=await chromium.launch({executablePath:"/usr/bin/google-chrome",headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 const page=await browser.newPage({viewport:process.env.QA_PHONE?{width:844,height:390}:{width:1366,height:768}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',msg=>{if(msg.type()==='error' && /shader error|error validating program|VALIDATE_STATUS/i.test(msg.text()))errors.push(msg.text());});
 await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui);
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Terrain Study');
 await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click();
 await page.waitForFunction(()=>__app.game?.levelId===1000001&&!__app._loadingZoom,{timeout:120000});
 if(await page.locator('#mission-intro-skip').isVisible())await page.locator('#mission-intro-skip').click();

 const s=await page.evaluate(()=>__app.map.sites.find(s=>s.referenceId==='P06'));
 for(const stage of ['before-claim','founded','first-tower']){
 if(stage==='founded')await page.evaluate(()=>{let a=__app;a.game.exec({t:'found',s:a.map.sites.findIndex(s=>s.referenceId==='P06'),p:0});});
 if(stage==='first-tower')await page.evaluate(()=>{let g=__app.game,p=g.plots.find(p=>p.kind==='tower');g._construct(p,true);});
 await page.evaluate(({x,z})=>{let a=__app,h=a.myHero();if(a.game.phase==='found'){h.x=x+.5;h.z=z+3.5;} a.focus.set(x,0,z);a._recenter=false;a._cameraPinned=false;a.camDist=a._camDistTarget=52;},s);
 const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f+8,f);
 await page.screenshot({path:out+'/'+stage+'.jpg',quality:92});
 console.log(stage,await page.evaluate(()=>({phase:__app.game.phase,camera:__app.camDist,keep:__app.game.hq?.hp,site:__app.game.site})));
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();await server.close()}
