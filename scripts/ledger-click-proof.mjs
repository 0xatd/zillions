import {chromium} from 'playwright';import {startReviewServer} from './playability-static-server.mjs';import {readFileSync,writeFileSync} from 'node:fs';
const o=process.env.QA_OUTPUT,s=await startReviewServer(),browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const page=await browser.newPage({viewport:{width:1024,height:680}});
await page.addInitScript(()=>window.__castleThreeSeatPreview=true);await page.goto(s.url);await page.waitForFunction(()=>window.__app?.ui);await page.evaluate(async snap=>{const a=__app;await a.startGame('normal',null,null,snap);},JSON.parse(readFileSync(o+'/first-mill-save.json')));
await page.waitForFunction(()=>__app.game?.site>=0&&!__app._loadingZoom,null,{timeout:180000});
const id=await page.evaluate(()=>{const a=__app,g=a.game,p=g.plots.find(p=>p.ruinSection&&!p.tier&&!p.gate),h=a.myHero();h.x=p.cx+1;h.z=p.cz;
 a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();a.camYaw=-.24;a.focus.set(p.cx,0,p.cz+1.1);a.camDist=a._camDistTarget=26;a._recenter=false;a._cameraPinned=false;return p.id;});
 const frame=async()=>{let f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f+1,f,{timeout:180000});};await frame();
 await page.screenshot({path:o+'/before-click.jpg',quality:93});
 const before=await page.evaluate(()=>__app.game.stats.spent);
 for(const idx of [3,1,0,2]){
 const t=await page.evaluate(({id,idx})=>{const a=__app,s=a.terrain.userData.ledger.children.find(s=>s.userData.plotId===id),m=s.children[idx],v=m.getWorldPosition(m.position.clone()),r=a.renderer.domElement.getBoundingClientRect();v.y+=.2;v.project(a.camera);const x=r.left+(v.x+1)*r.width/2,y=r.top+(1-v.y)*r.height/2;return {x,y,visible:s.visible,element:document.elementFromPoint(x,y)?.tagName};},{id,idx});console.log(t);
 await page.mouse.click(t.x,t.y);await frame();
 if(await page.evaluate(id=>__app.game.plots.find(p=>p.id===id)?.tier===1,id))break;
 }
 const result=await page.evaluate(id=>{const g=__app.game;return {tier:g.plots.find(p=>p.id===id)?.tier,spent:g.stats.spent,remaining:g.plots.filter(p=>p.ruinSection&&!p.tier).length};},id);
 console.log(result,before);if(result.tier!==1||result.spent-before!==1||result.remaining!==13)throw Error('West lock repair not verified');
 await page.screenshot({path:o+'/west-lock-click.jpg',quality:93});writeFileSync(o+'/west-lock-click.json',JSON.stringify({id,before,result,fixture:'twenty-gold western paper mill purchased with all fourteen ruin sections initially unrestored'},null,2));
}finally{await browser.close();await s.close()}
