import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/north-bay-tide-gate';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await b.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>window.__castleThreeSeatPreview=true);await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui);
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Long Siege');await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click();
 await page.waitForFunction(()=>__app.game?.levelId===1000003&&!__app._loadingZoom,null,{timeout:180000});
 const report=await page.evaluate(record=>{
 const a=__app,g=a.game,m=a.map,h=a.myHero(),i=m.sites.findIndex(s=>s.referenceId==='P01'),s=m.sites[i];a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();h.x=s.x+.5;h.z=s.z+3.5;g.exec({t:'found',s:i,p:0});
 const ps=[g.plots.find(p=>p.coastalLock),...(record?[g.plots.find(p=>p.kind==='camp_ranger')]:g.plots.filter(p=>p.kind==='tower').slice(0,2))];for(const p of ps)g._construct(p,true);
 h.x=ps[0].cx;h.z=ps[0].cz-2;
 a.focus.set(ps[0].cx,0,ps[0].cz-1);a._recenter=false;a._cameraPinned=false;a.camDist=a._camDistTarget=36;
 if(record){h.x=s.x+.5;h.z=s.z+3.5;a.paused=true;window.__clipShots=[];const orig=g.emit.bind(g);g.emit=e=>{if(e.type==='shot'&&e.fy>2&&g.units.find(u=>u.id===e.fromId)?.deck?.climb===1)__clipShots.push(e);orig(e)};}
 return ps.map(p=>({id:p.id,name:p.name||p.kind,tier:p.tier,x:p.cx,z:p.cz,tiles:p.tiles}));},!!process.env.QA_TROOPS);
 if(process.env.QA_TROOPS){
 await page.setViewportSize({width:960,height:540});mkdirSync(out+'/frames',{recursive:true});
 for(let i=0;i<75;i++){
 const f=await page.evaluate(i=>{const a=__app,g=a.game,w=g.plots.find(p=>p.coastalLock);
 if(i===35){const u=g.units.find(u=>u.deck?.climb===1);if(!u)throw Error('ranger not on wall at arrival');const z=g._spawnZombie('brute',u.x,w.cz+4,true,true);window.__tideTarget=z;window.__beforeHp=z.hp;}
 for(let t=0;t<8;t++)g.update(1/30);a.focus.set(w.cx,0,w.cz+3.4);a.camDist=a._camDistTarget=31;a._recenter=false;return a.renderer.info.render.frame;},i);
 await page.waitForFunction(f=>__app.renderer.info.render.frame>f+1,f,{timeout:120000});await page.screenshot({path:out+'/frames/'+String(i).padStart(3,'0')+'.jpg',quality:87});}
 const proof=await page.evaluate(()=>({shots:__clipShots.length,damage:__beforeHp-__tideTarget.hp,towers:__app.game.buildings.filter(b=>b.kind==='tower').length}));
 assert.ok(proof.shots>0&&proof.damage>0&&!proof.towers);writeFileSync(out+'/troop-proof.json',JSON.stringify(proof));}
 for(const [name,w,h] of [['laptop',1366,768],['landscape',844,390]]){
 await page.setViewportSize({width:w,height:h});const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f+20,f,{timeout:90000});await page.screenshot({path:out+'/'+name+'.jpg',quality:92});}
 assert.deepEqual(errors,[]);writeFileSync(out+'/report.json',JSON.stringify({report,errors,fixture:'Free construction for capture; no geometry or fog overrides.'},null,2));
}finally{await b.close();await server.close();}
