import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/rainJar-proof';mkdirSync(out,{recursive:true});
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
 const site=await page.evaluate(()=>{const a=__app;a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();return a.map.sites.find(s=>s.referenceId==='played-south');});
 const origin=await page.evaluate(()=>[__app.myHero().x,__app.myHero().z]);console.log('start',origin,site.x,site.z);
 const arrived=await drive(site.x+.5,site.z+.5);console.log('arrived',arrived);assert.ok(arrived.dist<8);
 // Scout the post office from the legal approach before returning to claim;
 // no fog override. Both matched views keep identical camera parameters.
 const lookout=await drive(277.75,365.75);assert.ok(lookout.dist<1.6);
 const camera=async(x=281.5,z=366.5,d=72)=>page.evaluate(({x,z,d})=>{const a=__app;a.camYaw=.12;a.focus.set(x,0,z);a.camDist=a._camDistTarget=d;a._recenter=false;a._cameraPinned=false;},{x,z,d});
 await camera();await frame(1);await page.waitForTimeout(6200);await page.waitForFunction(()=>!__app.ui.banner.classList.contains('show'));await frame();await page.screenshot({path:out+'/01-scouting.jpg'});
 if(process.env.BASELINE==='1'){console.log('baseline complete');process.exitCode=0;}else { await drive(site.x+.5,site.z+.5);await page.evaluate(()=>__app._tryFound());await page.waitForFunction(()=>__app.game.phase==='live');await frame();
 const names=await page.evaluate(()=>__app.game.plots.filter(p=>p.ruinSection).map(p=>[p.name,p.cx,p.cz,p.id]));
 const receipts=[];await page.evaluate(()=>{const a=__app,send=a.issue.bind(a);window.__repairCommands=[];a.issue=(c,...args)=>{if(c.t==='restoreRuin'){const h=a.myHero(),g=a.game,p=g.plots.find(v=>v.id===c.id);window.__repairCommands.push({id:c.id,hero:[h.x,h.z],d:p?Math.hypot(h.x-p.cx,h.z-p.cz):null,paid:p?.paid,gold:g.gold});}return send(c,...args);};});
 if(process.env.QUICK_CLICK==='1'){await camera();await frame(2);for(const [name,x,z,id] of names){
 const h=await page.evaluate(async({name,x,z,id})=>{const a=__app,g=a.game,h=a.myHero(),west=false,dest=[x+(west?1.15:0),z+(west?0:(z<365?1.15:-1.15))];g.exec({t:'horder',k:'move',p:0,x:dest[0],z:dest[1]});for(let t=0;t<900&&Math.hypot(h.x-dest[0],h.z-dest[1])>1.15;t++)g.update(1/30);g.exec({t:'hhalt',k:'stop',p:0});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const T=await import('three'),parts=a.terrain.userData.rainJar.children.filter(s=>s.visible&&s.userData.name&&!g.plots.find(p=>p.name===s.userData.name)?.tier),s=parts.find(s=>s.userData.name===name),r=a.renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster(),land=a.terrain.getObjectByName('terrain');
 const debug=[];for(const mesh of [...s.children].sort((u,v)=>v.position.y-u.position.y)){
 const v=mesh.getWorldPosition(new T.Vector3()).project(a.camera),px=r.left+(v.x+1)*r.width/2,py=r.top+(1-v.y)*r.height/2;
 for(const [dx,dy] of [[0,0],[0,-2],[1,0],[-1,0],[0,1]]){const x=px+dx,y=py+dy;const tag=document.elementFromPoint(x,y)?.tagName,id2=document.elementFromPoint(x,y)?.id;ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),a.camera);
 const hit=ray.intersectObjects(parts,true)[0],d=land?ray.intersectObject(land,false)[0]?.distance??Infinity:Infinity;
 debug.push({px:x,py:y,tag,id2,mesh:hit?.object?.parent?.userData?.name,terrainDelta:d-hit?.distance,localY:mesh.position.y});if(tag==='CANVAS'&&hit?.object?.parent===s&&d>=hit.distance-.04)return {x,y,distance:Math.hypot(h.x-g.plots.find(v=>v.id===id).cx,h.z-g.plots.find(v=>v.id===id).cz),spent:g.stats.spent};}}
 return {debug,hero:[h.x,h.z],view:[a.focus.x,a.focus.z],plot:s.userData};},{name,x,z,id});if(h.debug){console.log('HIT DIAGNOSTIC',JSON.stringify(h));await page.screenshot({path:out+'/failed-hit.jpg'});}assert.ok(!h.debug,'no visible surface '+name);await page.mouse.click(h.x,h.y);const receipt=await page.evaluate(({id,spent})=>{const g=__app.game;for(let n=0;n<4;n++)g.update(1/30);return {id,price:g.stats.spent-spent,tier:g.plots.find(v=>v.id===id).tier,commands:__repairCommands.slice(-1)};},{id,spent:h.spent});console.log(name,JSON.stringify({h,receipt}));receipts.push(receipt);writeFileSync(out+'/mouse-receipts.json',JSON.stringify(receipts,null,2));assert.equal(receipt.tier,1);assert.ok(receipt.price>0);if(receipts.length===1){await frame(1);await page.screenshot({path:out+'/02-first-paid.jpg'});}
 } }else if(process.env.PAID_REPLAY==='1'){
 receipts.push(...await page.evaluate(orders=>{const a=__app,g=a.game,h=a.myHero(),rows=[];for(const [name,x,z,id]of orders){
 g.exec({t:'horder',k:'move',x,z:z+(z<365?1:-1),p:0});for(let i=0;i<1100&&Math.hypot(h.x-x,h.z-z)>4;i++)g.update(1/30);
 const start=g.stats.spent;g.exec({t:'restoreRuin',p:0,id});rows.push({name,id,spent:g.stats.spent-start,tier:g.plots.find(p=>p.id===id).tier});}
 return rows;},names));assert.ok(receipts.every(p=>p.spent&&p.tier===1));
 }else for(const [name,x,z,id]of names){
  await page.evaluate(()=>{const g=__app.game;let n=0;while(g.gold<7&&n++<18000&&!g.over)g.update(1/30)});
  const west=false,pos=await drive(x+(west?1.15:0),z+(west?0:(z<365?1.15:-1.15)));assert.ok(pos.dist<1.9);await page.evaluate(()=>__app.issue({t:'hhalt',k:'stop',p:0}));
  await camera(x,z+2,27);await frame(3);
  let hit;for(let attempt=0;attempt<3;attempt++){
  hit=await page.evaluate(async({id,attempt})=>{
    const a=__app,T=await import('three'),sections=a.terrain.userData.rainJar.children.filter(s=>s.visible&&s.userData.plotId!=null),s=sections.find(s=>s.userData.plotId===id);if(!s)return null;
    const r=a.renderer.domElement.getBoundingClientRect(),land=a.terrain.getObjectByName('terrain'),ray=new T.Raycaster(),opts=[];
    for(const mesh of [...s.children].sort((a,b)=>b.position.y-a.position.y)){const center=mesh.getWorldPosition(new T.Vector3()).project(a.camera),px=r.left+(center.x+1)*r.width/2,py=r.top+(1-center.y)*r.height/2;
    for(const [dx,dy] of [[0,0],[0,-2],[2,0],[-2,0],[0,2]]){
      const x=px+dx,y=py+dy;if(document.elementFromPoint(x,y)!==a.renderer.domElement)continue;
      ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),a.camera);const h=ray.intersectObjects(sections,true)[0],dist=land?ray.intersectObject(land,false)[0]?.distance??Infinity:Infinity;
      if(h?.object?.parent===s&&dist>=h.distance-.04)opts.push({x,y,margin:Math.min(5,dist-h.distance)});if(opts.length>3)break;
    }}opts.sort((a,b)=>b.margin-a.margin);return opts[attempt%Math.max(1,opts.length)]||null;},{id,attempt});
    assert.ok(hit,'no visible clickable surface for '+name);await page.mouse.move(hit.x,hit.y);await page.mouse.down();await page.mouse.up();await page.evaluate(()=>{const g=__app.game;for(let n=0;n<4;n++)g.update(1/30);});await frame(1);if(await page.evaluate(id=>__app.game.plots.find(p=>p.id===id).tier,id))break;}
  const receipt=await page.evaluate(id=>{const g=__app.game;return {id,tier:g.plots.find(p=>p.id===id).tier,gold:g.gold,last:window.__repairCommands.slice(-3),paid:g.plots.find(p=>p.id===id).paid,remaining:g.plots.filter(p=>p.ruinSection&&!p.tier).length};},id);
  console.log(name,hit,receipt);receipts.push(receipt);assert.equal(receipt.tier,1);
  if(receipts.length===2)await page.screenshot({path:out+'/02-partial.jpg'});
 }
 if(process.env.QUICK_CLICK==='1'){
 await drive(284.55,363.65);await frame(2);
 const cut=await page.evaluate(()=>{const g=__app.game,p=g.plots.find(p=>p.name==='Gutter · west lip'),b=g.buildings.find(b=>b.plotId===p.id),neighbors=g.buildings.filter(o=>o.plotId===p.id&&o!==b).map(o=>o.id);
 g._damageBuilding(b,b.hp+1);return {id:p.id,cell:g.map.idx(b.x,b.z),price:g.plotAction(p).cost,spent:g.stats.spent,neighbors};});await frame(2);
 const point=await page.evaluate(c=>{const a=__app,g=a.game,p=a.terrain.userData.rainJar.children.find(p=>p.userData.plotId===c.id);const shown=p.children.filter(b=>b.visible);if(!shown.length||shown.some(b=>b.userData.cell!==c.cell))throw Error('breach marker not exclusive to missing cell');const mesh=shown.sort((a,b)=>b.position.y-a.position.y)[0],v=mesh.getWorldPosition(mesh.position.clone()).project(a.camera),r=a.renderer.domElement.getBoundingClientRect();return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2};},cut);
 await page.mouse.click(point.x,point.y);await frame(1);const proof=await page.evaluate(c=>{const g=__app.game,p=g.plots.find(p=>p.id===c.id);return {stillRuined:p.ruined,paid:g.stats.spent-c.spent,built:!!g.occ[c.cell],standing:c.neighbors.every(id=>g.buildings.some(b=>b.id===id))};},cut);writeFileSync(out+'/breach.json',JSON.stringify({cut,point,proof},null,2));assert.ok(proof.built&&proof.standing&&!proof.stillRuined&&proof.paid===cut.price);console.log('verified all individual mouse purchases and paid breach repair');}else{await camera();await frame();if(process.env.PAID_REPLAY!=='1')await page.screenshot({path:out+'/03-restored-perimeter.jpg'});
 const built=await page.evaluate(()=>{
 const a=__app,g=a.game,h=a.myHero(),logs=[];g.exec({t:'stance',s:'defend',p:0});
 function tick(n){while(n--&&!g.over)g.update(1/30);}
 const targets=g.plots.filter(p=>!p.ruinSection&&!p.tier).sort((a,b)=>({mill:0,farm:1,house:2,tower:3}[a.kind]??4)-({mill:0,farm:1,house:2,tower:3}[b.kind]??4));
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
 });console.log('full',built);const returnToDial=await drive(284.5,368.1);console.log('return to receiver',returnToDial);assert.ok(returnToDial.dist<1.6);await camera();await frame(2);await page.screenshot({path:out+'/04-colony.jpg'});writeFileSync(out+'/purchases.json',JSON.stringify({origin,arrived,receipts,built},null,2));
 if(process.env.RESTORE_JAR==='1'){
 const snap=await page.evaluate(()=>__app.game.snapshot());
 const before=await page.evaluate(()=>{const a=__app,r=a.terrain.userData.stoneFace;return {site:a.map.sites[a.game.site].referenceId,portraitShown:r?.children.filter(n=>r.visible&&n.visible&&n.userData.landmark).length||0,plots:a.game.plots.filter(p=>p.tier).length};});
 await page.evaluate(s=>__app.startGame('normal',null,null,s),snap);await page.waitForFunction(()=>__app.game?.phase==='live'&&!__app._loadingZoom,null,{timeout:180000});await page.evaluate(()=>{__app.missionIntro=null;__app.ui.hideMissionIntro();__app.ui.hideCoach();});await camera();await frame(3);await page.screenshot({path:out+'/04b-reloaded.jpg'});
 const after=await page.evaluate(()=>{const a=__app,r=a.terrain.userData.stoneFace;return {site:a.map.sites[a.game.site].referenceId,portraitShown:r?.children.filter(n=>r.visible&&n.visible&&n.userData.landmark).length||0,plots:a.game.plots.filter(p=>p.tier).length};});
 assert.deepEqual(before,after);assert.deepEqual(after,{site:'played-south',portraitShown:0,plots:33});writeFileSync(out+'/restore.json',JSON.stringify({before,after},null,2));}

 await camera(281.5,366.5,87);await frame();await page.screenshot({path:out+'/05-expansion.jpg'});
 const drill=await page.evaluate(()=>{const g=__app.game,deck=g.units.filter(u=>u.deck?.climb===1),shots=[],starts=[[278,360],[279,360],[280,360],[281,360]];
 const wave=starts.map(([x,z])=>g._spawnZombie('walker',x+.5,z+.5,true,true)),hit=new Set();
 for(let i=0;i<600&&!g.over;i++){g.events=[];g.update(1/30);for(const e of g.events)if(e.type==='shot'&&deck.some(u=>u.id===e.fromId))shots.push({id:e.fromId,fromY:e.fy,tick:i});for(const z of wave)if(z.hp<z.maxHp)hit.add(z.id);if(wave.every(z=>z.dead))break;}
 return {fixture:'Four staged attackers on the Caravan Gate, live movement and combat',starts,shots,hits:hit.size,kills:wave.filter(z=>z.dead).length};});
 console.log('drill',drill.shots.length,drill.hits,drill.kills);
 await page.setViewportSize({width:915,height:412});await camera(281.5,366.5,82);await frame();await page.screenshot({path:out+'/06-phone.jpg'});
 writeFileSync(out+'/report.json',JSON.stringify({origin,arrived,receipts,built,drill,errors},null,2));assert.deepEqual(errors,[]);
}}}finally{await b.close();await server.close();}
