import {chromium} from 'playwright';import {startReviewServer} from './playability-static-server.mjs';import {readFileSync} from 'node:fs';
const o=process.env.QA_OUTPUT,s=await startReviewServer(),browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const page=await browser.newPage({viewport:{width:1366,height:768}});
await page.addInitScript(()=>window.__castleThreeSeatPreview=true);await page.goto(s.url);await page.waitForFunction(()=>window.__app?.ui);await page.evaluate(async snap=>{const a=__app;await a.startGame('normal',null,null,snap);},JSON.parse(readFileSync(o+'/sortie-save.json')));
await page.waitForFunction(()=>__app.game?.site>=0&&!__app._loadingZoom,null,{timeout:180000});
const f=await page.evaluate(()=>{const a=__app,s=a.map.sites[a.game.site];a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();a.camYaw=-.38;a.focus.set(337,0,357.5);a.camDist=a._camDistTarget=28;a.paused=true;a._recenter=false;a._cameraPinned=false;return a.renderer.info.render.frame});
await page.waitForFunction(f=>__app.renderer.info.render.frame>f+6,f,{timeout:120000});
await page.screenshot({path:o+'/wall-defense.jpg',quality:93,timeout:115000});
}finally{await browser.close();await s.close()}
