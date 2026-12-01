import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/keel-proof';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await b.newPage({viewport:{width:1100,height:650}}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180));});
 await page.addInitScript(()=>window.__castleThreeSeatPreview=true);await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui,null,{timeout:160000});
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Long Siege');await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click({timeout:180000});
 await page.waitForFunction(()=>__app.game?.levelId===1000003&&!__app._loadingZoom,null,{timeout:240000});
 const frame=async(n=0)=>{const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f,f+n,{timeout:120000});};

 const drive=async(x,z)=>page.evaluate(({x,z})=>{
 const a=__app,g=a.game,h=a.myHero();a.issue({t:'horder',p:0,k:'move',x,z});let n=0;
 while(Math.hypot(h.x-x,h.z-z)>1.2&&n++<5000&&!g.over)g.update(1/30);
 return {x:h.x,z:h.z,n,dist:Math.hypot(h.x-x,h.z-z)};
 },{x,z});
 const site=await page.evaluate(()=>{const a=__app;a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();return a.map.sites.find(s=>s.referenceId==='P12');});
 const origin=await page.evaluate(()=>[__app.myHero().x,__app.myHero().z]);console.log('start',origin,site.x,site.z);
 const arrived=await drive(site.x+.5,site.z+.5);console.log('arrived',arrived);assert.ok(arrived.dist<8);
 const camera=async(x=148,z=221.5,d=74)=>page.evaluate(({x,z,d})=>{const a=__app;a.camYaw=2.76;a.focus.set(x,0,z);a.camDist=a._camDistTarget=d;a._recenter=false;a._cameraPinned=false;},{x,z,d});
 await camera();await frame(1);await page.waitForTimeout(6200);await page.waitForFunction(()=>!__app.ui.banner.classList.contains('show'));await frame();await page.screenshot({path:out+'/01-scouting.jpg'});
 await page.evaluate(()=>__app._tryFound());await page.waitForFunction(()=>__app.game.phase==='live');await frame();
 const names=await page.evaluate(()=>__app.game.plots.filter(p=>p.ruinSection).map(p=>[p.name,p.cx,p.cz,p.id]));
 const receipts=[];
 if(process.env.PAID_REPLAY==='1'){
 receipts.push(...await page.evaluate(orders=>{const a=__app,g=a.game,h=a.myHero(),rows=[];for(const [name,x,z,id]of orders){
 g.exec({t:'horder',k:'move',x,z:z+(z<227?1:-1),p:0});for(let i=0;i<1100&&Math.hypot(h.x-x,h.z-z)>4;i++)g.update(1/30);
 const start=g.stats.spent;g.exec({t:'restoreRuin',p:0,id});rows.push({name,id,spent:g.stats.spent-start,tier:g.plots.find(p=>p.id===id).tier});}
 return rows;},names));assert.ok(receipts.every(p=>p.spent&&p.tier===1));
 }else for(const [name,x,z,id]of names){
  await page.evaluate(()=>{const g=__app.game;let n=0;while(g.gold<7&&n++<18000&&!g.over)g.update(1/30)});
  const pos=await drive(x,z+(z<227?1:-1));assert.ok(pos.dist<4);
  await camera(x,z+2,27);await frame();
  let hit;for(const idx of [1,2,0]){hit=await page.evaluate(({id,idx})=>{const a=__app,s=a.terrain.userData.lastAssembly.children.find(s=>s.userData.plotId===id);
   if(!s?.visible)return null;const b=s.children[Math.min(idx,s.children.length-1)],v=b.getWorldPosition(b.position.clone());v.y+=.15;v.project(a.camera);const r=a.renderer.domElement.getBoundingClientRect();return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2,gold:a.game.gold};},{id,idx});
  assert.ok(hit);await page.mouse.click(hit.x,hit.y);await frame();if(await page.evaluate(id=>__app.game.plots.find(p=>p.id===id).tier,id))break;}
  const receipt=await page.evaluate(id=>{const g=__app.game;return {id,tier:g.plots.find(p=>p.id===id).tier,gold:g.gold,remaining:g.plots.filter(p=>p.ruinSection&&!p.tier).length};},id);
  console.log(name,hit,receipt);receipts.push(receipt);assert.equal(receipt.tier,1);
  if(receipts.length===2)await page.screenshot({path:out+'/02-partial.jpg'});
 }
 await camera();await frame();if(process.env.PAID_REPLAY!=='1')await page.screenshot({path:out+'/03-restored-perimeter.jpg'});
 const built=await page.evaluate(()=>{
 const a=__app,g=a.game,h=a.myHero(),logs=[];g.exec({t:'stance',s:'defend',p:0});
 function tick(n){while(n--&&!g.over)g.update(1/30);}
 const targets=g.plots.filter(p=>p.id<20&&!p.tier).sort((a,b)=>({mill:0,farm:1,house:2,tower:3}[a.kind]??4)-({mill:0,farm:1,house:2,tower:3}[b.kind]??4));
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
 return {logs,t:g.time,over:g.over,staged:false,intact:g.plots.filter(p=>p.tier).length,totalPlots:g.plots.length,deck:g.units.filter(u=>u.deck?.climb===1).map(u=>u.id)};
 });console.log('full',built);await camera();await frame(2);await page.screenshot({path:out+'/04-colony.jpg'});writeFileSync(out+'/purchases.json',JSON.stringify({origin,arrived,receipts,built},null,2));
 await camera(148,219,88);await frame();await page.screenshot({path:out+'/05-expansion.jpg'});
 const drill=await page.evaluate(()=>{const g=__app.game,deck=g.units.filter(u=>u.deck?.climb===1),shots=[],starts=[[149,213],[150,212],[151,213],[152,212]];
 const wave=starts.map(([x,z])=>g._spawnZombie('walker',x+.5,z+.5,true,true)),hit=new Set();
 for(let i=0;i<600&&!g.over;i++){g.events=[];g.update(1/30);for(const e of g.events)if(e.type==='shot'&&deck.some(u=>u.id===e.fromId))shots.push({id:e.fromId,fromY:e.fy,tick:i});for(const z of wave)if(z.hp<z.maxHp)hit.add(z.id);if(wave.every(z=>z.dead))break;}
 return {fixture:'Four staged attackers outside Assembly Portal, live movement and combat',starts,shots,hits:hit.size,kills:wave.filter(z=>z.dead).length};});
 console.log('drill',drill.shots.length,drill.hits,drill.kills);
 await page.setViewportSize({width:915,height:412});await camera(148,221.5,80);await frame();await page.screenshot({path:out+'/06-phone.jpg'});
 writeFileSync(out+'/report.json',JSON.stringify({origin,arrived,receipts,built,drill,errors},null,2));assert.deepEqual(errors,[]);
}finally{await b.close();await server.close();}
