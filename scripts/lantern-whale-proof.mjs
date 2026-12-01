import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/lantern-whale-proof';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await b.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180));});
 await page.addInitScript(()=>window.__castleThreeSeatPreview=true);await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui,null,{timeout:160000});
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Long Siege');await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click({timeout:180000,noWaitAfter:true});
 await page.waitForFunction(()=>__app.game?.levelId===1000003&&!__app._loadingZoom,null,{timeout:240000});
 const frame=async(n=1)=>{const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f,f+n,{timeout:120000});};

 const drive=async(x,z)=>page.evaluate(({x,z})=>{
 const a=__app,g=a.game,h=a.myHero();a.issue({t:'horder',p:0,k:'move',x,z});let n=0;
 while(Math.hypot(h.x-x,h.z-z)>1.2&&n++<5000&&!g.over)g.update(1/30);
 return {x:h.x,z:h.z,n,dist:Math.hypot(h.x-x,h.z-z)};
 },{x,z});
 const site=await page.evaluate(()=>{const a=__app;a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();return a.map.sites.find(s=>s.referenceId==='P19');});
 const origin=await page.evaluate(()=>[__app.myHero().x,__app.myHero().z]);console.log('start',origin,site.x,site.z);
 const arrived=await drive(site.x+.5,site.z+.5);console.log('arrived',arrived);assert.ok(arrived.dist<8);
 const camera=async(x=279.4,z=298.8,d=87,yaw=.26)=>page.evaluate(({x,z,d,yaw})=>{const a=__app;a.camYaw=d<40?(x<93?1.45:.04):yaw;a.focus.set(x,0,z);a.camDist=a._camDistTarget=d;a._recenter=false;a._cameraPinned=false;},{x,z,d,yaw});
 await drive(277.2,295.2);await camera();await frame(5);await page.waitForFunction(()=>!__app.ui.banner.classList.contains('location'));await frame();await page.screenshot({path:out+'/01-scouting.jpg'});
 await camera(283.4,299.5,93,-.67);await frame(2);await page.screenshot({path:out+'/01-scouting-east.jpg'});
 await drive(297.4,299.1);await camera(298.2,299.7,63,-.61);await frame(4);await page.screenshot({path:out+'/06-eastern-scout.jpg'});
 await drive(site.x+.5,site.z+.5);await page.evaluate(()=>__app._tryFound());await page.waitForFunction(()=>__app.game.phase==='live');await frame();
 const names=await page.evaluate(()=>__app.game.plots.filter(p=>p.ruinSection).sort((a,b)=>a.id-b.id).map(p=>[p.name,p.cx,p.cz,p.id]));
 assert.equal(names.length,30);const receipts=[];
 for(const [name,x,z,id]of names){
  await page.evaluate(id=>{const g=__app.game,p=g.plots.find(p=>p.id===id),cost=g.tierDef(p,1).cost;let n=0;while(g.gold<cost&&n++<1600&&!g.over)g.update(1/30);},id);const pos=await drive(x,z);assert.ok(pos.dist<4);
  if(process.env.QA_QUICK_PAIR&&receipts.length){const r=await page.evaluate(id=>{const g=__app.game,p=g.plots.find(v=>v.id===id),spent=g.stats.spent;g.exec({t:'restoreRuin',id,p:0});return {id,tier:p.tier,cost:g.tierDef(p,1).cost,spent:g.stats.spent-spent,command:true};},id);assert.equal(r.tier,1);assert.ok(Math.abs(r.spent-r.cost)<1e-8);receipts.push(r);continue;}
  await camera(x,z+2,27);await frame();
  await page.evaluate(id=>{const g=__app.game,c=g.tierDef(g.plots.find(p=>p.id===id),1).cost;let i=0;while(!g.over&&g.gold<c&&i++<20000)g.update(1/30);},id);
  let hit;for(const idx of [1,2,0]){hit=await page.evaluate(async({id,idx})=>{const a=__app,s=a.terrain.userData.lanternWhale.children.find(s=>s.userData.plotId===id);
   if(!s?.visible)return null;const b=s.children[Math.min(idx,s.children.length-1)],v=b.getWorldPosition(b.position.clone());v.y+=.08;v.project(a.camera);const T=await import("three"),ray=new T.Raycaster();ray.setFromCamera(v,a.camera);if(ray.intersectObjects(a.terrain.userData.lanternWhale.children.filter(n=>n.visible&&n.userData.plotId!=null),true)[0]?.object.parent!==s)return null;const r=a.renderer.domElement.getBoundingClientRect();return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2,gold:a.game.gold,spent:a.game.stats.spent};},{id,idx});
  if(!hit)continue;await page.mouse.click(hit.x,hit.y);await frame();if(await page.evaluate(id=>__app.game.plots.find(p=>p.id===id).tier,id))break;}
  assert.ok(hit,'visible click target '+name);const receipt=await page.evaluate(id=>{const g=__app.game;return {id,tier:g.plots.find(p=>p.id===id).tier,gold:g.gold,spent:g.stats.spent,cost:g.tierDef(g.plots.find(p=>p.id===id),1).cost,remaining:g.plots.filter(p=>p.ruinSection&&!p.tier).length};},id);
  console.log(name,hit,receipt);receipts.push(receipt);assert.equal(receipt.tier,1);assert.equal(receipt.remaining,names.length-receipts.length);assert.ok(Math.abs(receipt.spent-hit.spent-receipt.cost)<1e-8);
  if(receipts.length===1){await page.screenshot({path:out+'/02-partial.jpg'});const started=await page.evaluate(()=>{const g=__app.game,h=__app.myHero(),p=g.plots.find(p=>p.kind==='mill');g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});let n=0;while(g.buildTargetFor(h)?.plot!==p&&n++<1250)g.update(1/30);g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});while(!p.tier&&n++<1850)g.update(1/30);return p.tier;});assert.equal(started,1);}
 }
 await camera();await frame();await page.screenshot({path:out+'/03-restored-perimeter.jpg'});
 writeFileSync(out+'/receipts.json',JSON.stringify(receipts,null,2));
 const built=await page.evaluate(()=>{
 const a=__app,g=a.game,h=a.myHero(),logs=[];g.exec({t:'stance',s:'defend',p:0});
 function tick(n){while(n--&&!g.over)g.update(1/30);}
 const targets=g.plots.filter(p=>!p.ruinSection&&!p.tier).sort((a,b)=>({mill:0,tower:1,farm:2,house:3}[a.kind]??4)-({mill:0,tower:1,farm:2,house:3}[b.kind]??4));
 for(const p of targets){
 const cost=g.tierDef(p,1)?.cost;if(!cost)continue;
 let wait=0;while(g.gold<cost+.01&&wait++<12000&&!g.over)tick(1);
 if(g.over)break;
 g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});
 let n=0;while(g.buildTargetFor(h)?.plot!==p&&n++<900&&!g.over)tick(1);
 if(g.buildTargetFor(h)?.plot!==p){logs.push({id:p.id,kind:p.kind,reason:'unreached'});continue;}
 g.exec({t:'hhalt',k:'stop',p:0});g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});
 n=0;while(!p.tier&&n++<600&&!g.over)tick(1);
 logs.push({id:p.id,kind:p.kind,tier:p.tier});
 }
 const repairs=[];
 for(let pass=0;pass<3;pass++){const ruins=g.plots.filter(p=>p.ruined);if(!ruins.length)break;
 for(const p of ruins){const cost=g.plotAction(p)?.cost;if(!cost)continue;let n=0;
 while(g.gold<cost&&n++<3600&&!g.over)tick(1);
 g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});n=0;
 if(p.ruinSection){while(Math.hypot(h.x-p.cx,h.z-p.cz)>4.5&&n++<1200&&!g.over)tick(1);g.exec({t:'restoreRuin',p:0,id:p.id});}
 else {while(g.buildTargetFor(h)?.plot!==p&&n++<1200&&!g.over)tick(1);g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});n=0;while(p.ruined&&n++<600&&!g.over)tick(1);}
 repairs.push({id:p.id,cost,restored:!p.ruined});}}
 return {logs,repairs,t:g.time,over:g.over,staged:false,missing:g.plots.filter(p=>!p.tier||p.ruined).map(p=>p.id),deck:g.units.filter(u=>u.deck?.climb===1).map(u=>u.id)};
 });writeFileSync(out+'/built.json',JSON.stringify(built,null,2));console.log('full',built);await drive(277.2,295.2);await camera();await frame(6);await page.screenshot({path:out+'/04-colony.jpg'});
 await camera(283.4,299.5,93,-.67);await frame(2);await page.screenshot({path:out+'/04-colony-east.jpg'});
 await drive(297.4,299.1);await camera(298.2,299.7,63,-.61);await frame(4);await page.screenshot({path:out+'/07-eastern-colony.jpg'});
 const outer=await drive(310.5,305.5);assert.ok(outer.dist<1.3);await camera(301.6,301.2,60,-.46);await frame(3);await page.screenshot({path:out+'/05-amber-dig.jpg'});
 await drive(277.2,295.2);await page.setViewportSize({width:844,height:390});await camera(280,297.3,86);await frame(4);await page.screenshot({path:out+'/05-phone-landscape.jpg'});
 writeFileSync(out+'/report.json',JSON.stringify({origin,arrived,receipts,built,errors},null,2));assert.deepEqual(errors,[]);assert.deepEqual(built.missing,[]);
}finally{await b.close();await server.close();}
