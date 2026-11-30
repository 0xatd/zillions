import {chromium} from 'playwright';import {startReviewServer} from './playability-static-server.mjs';import {readFileSync,writeFileSync} from 'node:fs';
const o=process.env.QA_OUTPUT,s=await startReviewServer(),browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const page=await browser.newPage({viewport:{width:1280,height:800}});
await page.addInitScript(()=>window.__castleThreeSeatPreview=true);await page.goto(s.url);await page.waitForFunction(()=>window.__app?.ui);await page.evaluate(async snap=>{const a=__app;await a.startGame('normal',null,null,snap);},JSON.parse(readFileSync(o+'/'+(process.env.SADDLE_STAGE==='scout'?'scout-save':'paid-save')+'.json')));
await page.waitForFunction(()=>__app.game?.levelId===1000003&&!__app._loadingZoom,null,{timeout:180000});
const f=await page.evaluate(()=>{const a=__app,s=a.map.sites.find(s=>s.referenceId==='defended-west-cove');a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();a.camYaw=-.26;a.focus.set(s.x-.6,0,s.z+5.4);a.camDist=a._camDistTarget=66;a.paused=true;a._recenter=false;a._cameraPinned=false;return a.renderer.info.render.frame});
await page.waitForFunction(f=>__app.renderer.info.render.frame>f+2,f,{timeout:120000});
await page.waitForTimeout(6200);await page.screenshot({path:o+'/'+(process.env.SADDLE_STAGE==='scout'?'approach':'paid-colony')+'.jpg',quality:93,timeout:115000});
}finally{await browser.close();await s.close()}
