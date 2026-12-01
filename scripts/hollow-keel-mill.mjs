import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/cut-sortie';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await b.newPage({viewport:{width:1100,height:650}}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180));});
 await page.addInitScript(()=>window.__castleThreeSeatPreview=true);await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui,null,{timeout:160000});
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Long Siege');await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click({timeout:180000});
 await page.waitForFunction(()=>__app.game?.levelId===1000003&&!__app._loadingZoom,null,{timeout:240000});
 const frame=async(n=3)=>{const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f,f+n,{timeout:120000});};

 const drive=async(x,z)=>page.evaluate(({x,z})=>{
 const a=__app,g=a.game,h=a.myHero();a.issue({t:'horder',p:0,k:'move',x,z});let n=0;
 while(Math.hypot(h.x-x,h.z-z)>1.2&&n++<5000&&!g.over)g.update(1/30);
 return {x:h.x,z:h.z,n,dist:Math.hypot(h.x-x,h.z-z)};
 },{x,z});
 const site=await page.evaluate(()=>{const a=__app;a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();return a.map.sites.find(s=>s.referenceId==='P05');});
 const origin=await page.evaluate(()=>[__app.myHero().x,__app.myHero().z]);console.log('start',origin,site.x,site.z);
 const arrived=await drive(site.x+.5,site.z+.5);console.log('arrived',arrived);assert.ok(arrived.dist<8);
 const camera=async(x=148,z=89,d=58)=>page.evaluate(({x,z,d})=>{const a=__app;a.camYaw=.19;a.focus.set(x,0,z);a.camDist=a._camDistTarget=d;a._recenter=false;a._cameraPinned=false;},{x,z,d});
 await camera();await frame(3);
 await page.evaluate(()=>__app._tryFound());await page.waitForFunction(()=>__app.game.phase==='live');await frame();
 const target=await page.evaluate(()=>{const a=__app,g=a.game,ms=g.plots.filter(p=>p.kind==='mill').sort((x,y)=>y.cz-x.cz),p=ms[0];return {id:p.id,x:p.cx,z:p.cz};});
 const purchase=await page.evaluate(id=>{const a=__app,g=a.game,h=a.myHero(),p=g.plots.find(v=>v.id===id),before=g.stats.spent;
 g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});
 let t=0;while(g.buildTargetFor(h)?.plot!==p&&t++<1200)g.update(1/30);if(t>1200)throw Error('mill apron unreachable');
 g.exec({t:'hhalt',k:'stop',p:0});g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});let n=0;while(!p.tier&&n++<500)g.update(1/30);
 return {tier:p.tier,paid:g.stats.spent-before,steps:t,buildTicks:n,at:[h.x,h.z],cost:g.tierDef(p,1).cost,income:g.tierDef(p,1).income};
 },target.id);console.log('purchase',purchase);assert.equal(purchase.paid,20);assert.equal(purchase.tier,1);
 await camera(151,94,56);await frame();await page.screenshot({path:out+'/08-first-mill.jpg'});
 const outcome=await page.evaluate(id=>{const a=__app,g=a.game,h=a.myHero(),parts=g.plots.filter(p=>p.ruinSection&&p.name.startsWith('Slip Gate'));for(const p of parts){g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});let i=0;while(Math.hypot(h.x-p.cx,h.z-p.cz)>4.5&&i++<1200)g.update(1/30);g.exec({t:'restoreRuin',p:0,id:p.id});}g.setStance('defend');for(let n=0;n<1200;n++)g._updateUnits(1/30);
 const mill=g.buildings.find(b=>b.plotId===id);const before=mill.hp;
 const shooters=g.units.filter(u=>u.deck?.climb===1).map(u=>u.id),start=[[151,97],[152,98],[153,97],[154,98]],wave=start.map(([x,z])=>g._spawnZombie('walker',x+.5,z+.5,true,true));
 const shots=[];let minHP=mill.hp;for(let i=0;i<900&&!g.over;i++){g.events=[];g.update(1/30);minHP=Math.min(minHP,mill.hp);for(const e of g.events)if(e.type==='shot'&&shooters.includes(e.fromId))shots.push({id:e.fromId,tick:i});if(wave.every(u=>u.dead))break;}
 return {start,before,after:mill.hp,minHP,shooters,shots,repairs:parts.filter(p=>p.tier).length,kills:wave.filter(z=>z.dead).length,hasTower:g.buildings.some(b=>b.kind==='tower')};
 },target.id);console.log('outcome',outcome);await camera(151,94,56);await frame();await page.screenshot({path:out+'/09-mill-defense.jpg'});
 const intact=await page.evaluate(()=>{const g=__app.game;for(const p of g.plots)if(!p.tier)g._construct(p,true);g.setStance('defend');for(let t=0;t<2100;t++)g._updateUnits(1/30);return {stage:'intact max-footprint fixture; native construction, cost bypassed',plots:g.plots.length,built:g.plots.filter(p=>p.tier).length};});
 assert.equal(intact.plots,intact.built);await camera();await frame();await page.screenshot({path:out+'/10-intact-staged.jpg'});
 writeFileSync(out+'/first-mill.json',JSON.stringify({target,purchase,outcome,intact,errors},null,2));assert.deepEqual(errors,[]);assert.ok(outcome.shots.length&&outcome.kills===4);
}finally{await b.close();await server.close();}
