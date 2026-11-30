import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/mill-sortie';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await b.newPage({viewport:{width:1100,height:650}}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180));});
 await page.addInitScript(()=>window.__castleThreeSeatPreview=true);await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui,null,{timeout:160000});
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Long Siege');await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click();
 await page.waitForFunction(()=>__app.game?.levelId===1000003&&!__app._loadingZoom,null,{timeout:240000});
 const frame=async(n=3)=>{const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f,f+n,{timeout:120000});};
 await page.evaluate(()=>{
 const a=__app,g=a.game,i=a.map.sites.findIndex(s=>s.referenceId==='P09'),s=a.map.sites[i],h=a.myHero();a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();h.x=s.x+.5;h.z=s.z+3.5;a.focus.set(s.x,0,s.z);a._recenter=false;a._cameraPinned=false;a.camDist=a._camDistTarget=52;
 });await frame(8);await page.screenshot({path:out+'/abandoned-overview.jpg'});
 await page.evaluate(()=>{const a=__app,g=a.game,i=g.map.sites.findIndex(s=>s.referenceId==='P09');g.exec({t:'found',s:i,p:0});for(const p of g.plots.filter(p=>p.kind==='wall'||p.kind==='tower'||p.kind==='mill'))g._construct(p,true);g.setStance('defend');a.controlMode='fight';a.camYaw=.55;a.focus.set(130,0,153);a.camDist=a._camDistTarget=49;a._recenter=false;});
 await frame(18);await page.screenshot({path:out+'/full-defense-overview.jpg'});await page.setViewportSize({width:844,height:390});await frame(6);await page.screenshot({path:out+'/full-defense-phone.jpg'});assert.deepEqual(errors,[]);
}finally{await b.close();await server.close();}
