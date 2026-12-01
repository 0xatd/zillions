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
 await camera();await frame(1);await page.waitForTimeout(6200);await page.waitForFunction(()=>!__app.ui.banner.classList.contains('show'));await frame();
 await page.evaluate(()=>__app._tryFound());await page.waitForFunction(()=>__app.game.phase==='live');await frame();
 const purchase=await page.evaluate(()=>{const g=__app.game,h=g.heroes[0],p=g.plots.find(p=>p.kind==='mill'&&p.cx>150),before=g.stats.spent;g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});
 for(let n=0;n<1200&&g.buildTargetFor(h)?.plot!==p;n++)g.update(1/30);g.exec({t:'hhalt',k:'stop',p:0});g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});
 for(let n=0;n<400&&!p.tier;n++)g.update(1/30);return {id:p.id,spent:g.stats.spent-before,tier:p.tier};});
 assert.equal(purchase.spent,20);await camera(153,211,47);await frame(3);await page.screenshot({path:out+'/07-mill.jpg'});
 const crew=await page.evaluate(()=>{const g=__app.game,h=g.heroes[0],parts=g.plots.filter(p=>p.ruinSection&&p.name.startsWith('Assembly Portal')&&p.x>145&&p.x<158);
 for(const p of parts){g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});for(let n=0;n<1000&&Math.hypot(h.x-p.cx,h.z-p.cz)>4.4;n++)g.update(1/30);g.exec({t:'restoreRuin',p:0,id:p.id});}
 g.exec({t:'horder',k:'move',x:150.5,z:220.5,p:0});for(let n=0;n<320;n++)g.update(1/30);g.setStance('defend');for(let n=0;n<500;n++)g.update(1/30);return g.units.filter(u=>u.deck?.climb===1).map(u=>u.id);});
 await camera(150,216.5,36);await frame(3);await page.screenshot({path:out+'/08-gallery-troops.jpg'});
 const raid=await page.evaluate(()=>{const g=__app.game,mill=g.buildings.find(b=>b.plotId===g.plots.find(p=>p.kind==='mill'&&p.cx>150).id);g.exec({t:'rally',x:156.5,z:208.1,p:0});for(let n=0;n<420;n++)g.update(1/30);
 const wave=[];for(let n=0;n<10;n++)wave.push(g._spawnZombie('walker',154.7+n%4*.65,203.8-(n>>2)*.63,true,true));
 const before=mill.hp;let fired=0;for(let k=0;k<90&&!fired;k++){g.events=[];g.update(1/30);fired=g.events.filter(e=>e.type==='shot').length;}
 window.__assemblyRaid={mill,wave};return {before,fired};});await camera(156,206.5,31);await frame(2);await page.screenshot({path:out+'/09-mill-rotation.jpg'});
 const result=await page.evaluate(()=>{const g=__app.game,{mill,wave}=window.__assemblyRaid;for(let n=0;n<1000&&!wave.every(w=>w.dead);n++)g.update(1/30);return {after:Math.max(0,mill.hp),kills:wave.filter(w=>w.dead).length};});
 writeFileSync(out+'/browser-mill.json',JSON.stringify({purchase,crew,raid,result,errors},null,2));assert.equal(result.kills,10);assert.ok(result.after>0);
}finally{await b.close();await server.close();}
