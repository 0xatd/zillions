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
 await page.waitForFunction(()=>__app.game?.levelId===1000001&&!__app._loadingZoom,null,{timeout:180000});
 if(await page.locator('#mission-intro-skip').isVisible())await page.locator('#mission-intro-skip').click();
 await page.evaluate(()=>{__app.ui.hideCoach();__app.ui.hideMissionIntro();__app.missionIntro=null});
 const site=await page.evaluate(()=>__app.map.sites.find(s=>s.referenceId==='P09'));
 async function photo(label,dist=52){
  await page.evaluate(({s,d})=>{const a=__app;a.focus.set(s.x,0,s.z);a._recenter=false;a._cameraPinned=false;a.camDist=a._camDistTarget=d;}, {s:site,d:dist});
  const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f+8,f,{timeout:120000});
  await page.screenshot({path:out+'/'+label+'.jpg',quality:93});console.log(label);
 }
 await page.evaluate(({x,z})=>{const a=__app,h=a.myHero();h.x=x+.5;h.z=z+3.5;},site);
 await photo('mill-abandoned');await photo('mill-abandoned-wide',65);
 await page.evaluate(()=>{const g=__app.game;g.exec({t:'found',s:g.map.sites.findIndex(s=>s.referenceId==='P09'),p:0});});
 await photo('mill-claimed');
 const rebuild=await page.evaluate(()=>{
 const g=__app.game,h=g.heroes[0],p=g.plots.find(p=>p.kind==='mill');
 const before=g.stats.spent,positions=[];let target;
 for(let dz=-1;dz<=p.size;dz++)for(let dx=-1;dx<=p.size;dx++){let x=p.x+dx+.5,z=p.z+dz+.5;if(g.map.isWalkable(x|0,z|0)&&!g.occ[g.map.idx(x|0,z|0)])positions.push([x,z]);}
 positions.sort((a,b)=>Math.hypot(a[0]-h.x,a[1]-h.z)-Math.hypot(b[0]-h.x,b[1]-h.z));
 for(const [x,z]of positions){g.exec({t:'horder',k:'move',x,z,p:0});
 for(let i=0;i<30*12;i++){g.update(1/30);if(g.buildTargetFor(h)?.plot.id===p.id){target=true;break;}}if(target)break;}
 if(!target)throw Error('could not approach mill');g.exec({t:'hhalt',k:'stop',p:0});g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});for(let i=0;i<30*12&&!p.tier;i++)g.update(1/30);
 return {p:p.id,tier:p.tier,cost:g.stats.spent-before,phase:g.phase,site:g.map.sites[g.site].referenceId,ruin:g.castleRuin,location:[h.x,h.z]};});assert.equal(rebuild.tier,1);
 await photo('mill-restored');await photo('mill-restored-wide',65);
 // Controlled short invasion (not a fresh full match). Track real walkers
 // from both exterior tracks; no HP, speed or pathing override.
 const approach=await page.evaluate(()=>{
 const g=__app.game;g._updateFlow(0);const at=[[118.5,146.5],[119.5,145.5],[132.5,168.5],[133.5,169.5]];
 const units=at.map(([x,z])=>g._spawnZombie('walker',x,z,true,true));
 const initial=units.map(u=>[u.x,u.z]);for(let n=0;n<45;n++)g.update(1/30);
 return {initial,moved:units.map(u=>[u.x,u.z]),fixture:'four injected walkers, 1.5 simulated seconds; all movement and attacks use live sim'};});
 assert.ok(approach.moved.every(([x,z],j)=>Math.hypot(x-approach.initial[j][0],z-approach.initial[j][1])>.2));
 await photo('mill-two-front-drill',58);writeFileSync(out+'/approach.json',JSON.stringify(approach,null,2));
 writeFileSync(out+'/build.json',JSON.stringify({rebuild,errors},null,2));assert.deepEqual(errors,[]);
}finally{await browser.close();await server.close()}
