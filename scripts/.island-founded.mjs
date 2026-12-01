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
 await page.evaluate(()=>__app.game.exec({t:'found',s:__app.map.sites.findIndex(s=>s.referenceId==='P01'),p:0}));
 for(const s of await page.evaluate(()=>__app.map.sites.map(({referenceId,x,z})=>({id:referenceId,x,z})))){
 if(s.id!=="P01")continue;
 await page.evaluate(({x,z})=>{let a=__app,h=a.myHero();h.x=x+.5;h.z=z+3.5;a.focus.set(x,0,z);a._recenter=false;a._cameraPinned=false;a.camDist=a._camDistTarget=52},s);
 const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f+5,f);
 await page.mouse.move(7,7);await page.screenshot({path:out+'/'+s.id+'.jpg',quality:87});
 await page.evaluate(()=>{const a=__app,h=a.myHero(),s=a.map.sites.find(s=>s.referenceId==='P01');a.focus.set(s.x,0,s.z+6);a.camDist=a._camDistTarget=66;});
 const g=await page.evaluate(()=>__app.renderer.info.render.frame); await page.waitForFunction(g=>__app.renderer.info.render.frame>g+7,g);
 await page.screenshot({path:out+'/ford.jpg',quality:90});console.log(s.id);
 }
}finally{await browser.close();await server.close()}
