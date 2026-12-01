import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/cut-sortie';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await b.newPage({viewport:{width:1100,height:650}}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180));});
 await page.addInitScript(()=>window.__castleThreeSeatPreview=true);await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui,null,{timeout:160000});
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Long Siege');await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click();
 await page.waitForFunction(()=>__app.game?.levelId===1000003&&!__app._loadingZoom,null,{timeout:240000});
 const frame=async(n=3)=>{const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f,f+n,{timeout:120000});};

 const drive=async(x,z)=>page.evaluate(({x,z})=>{
 const a=__app,g=a.game,h=a.myHero();a.issue({t:'horder',p:0,k:'move',x,z});let n=0;
 while(Math.hypot(h.x-x,h.z-z)>1.2&&n++<5000&&!g.over)g.update(1/30);
 return {x:h.x,z:h.z,n,dist:Math.hypot(h.x-x,h.z-z)};
 },{x,z});
 const site=await page.evaluate(()=>{const a=__app;a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();return a.map.sites.find(s=>s.referenceId==='P02');});
 const origin=await page.evaluate(()=>[__app.myHero().x,__app.myHero().z]);console.log('start',origin,site.x,site.z);
 const arrived=await drive(site.x+.5,site.z+.5);console.log('arrived',arrived);assert.ok(arrived.dist<8);
 const camera=async(x=185,z=54,d=49)=>page.evaluate(({x,z,d})=>{const a=__app;a.camYaw=.19;a.focus.set(x,0,z);a.camDist=a._camDistTarget=d;a._recenter=false;a._cameraPinned=false;},{x,z,d});
 await camera();await frame(3);
 await page.evaluate(()=>__app._tryFound());await page.waitForFunction(()=>__app.game.phase==='live');await frame();
 // Dedicated controlled defense fixture: no claim this is an organic siege.
 const drill=await page.evaluate(()=>{const a=__app,g=a.game,h=a.myHero();
 g.paused=true;for(const p of g.plots.filter(p=>p.ruinSection&&p.name.startsWith('Ore brake'))){h.x=p.cx;h.z=p.cz-1;g.exec({t:'restoreRuin',id:p.id,p:0});}
 g.setStance('defend');for(let n=0;n<1200;n++)g._updateUnits(1/30);
 const deck=g.units.filter(u=>u.deck?.climb===1);
 const wave=Array.from({length:7},(_,i)=>g._spawnZombie('walker',187+(i%2),61+Math.floor(i/2),true,true));
 let fired=0,n=0;g.paused=false;
 while(n++<300&&!fired){g.events=[];g.update(1/30);fired=g.events.filter(e=>e.type==='shot'&&deck.some(u=>e.fromId===u.id)).length;}
 g.paused=true;return {deck:deck.map(u=>[u.id,u.x,u.z]),fired,n,attackers:wave.map(u=>[u.x,u.z,u.hp])};
 });assert.ok(drill.fired);console.log('wall-fire',drill);await camera(186.6,57.5,31);await frame(4);await page.screenshot({path:out+'/06-wall-defense.jpg'});
 await page.setViewportSize({width:915,height:412});await camera(186.6,57.5,38);await frame(4);await page.screenshot({path:out+'/07-wall-phone.jpg'});
 writeFileSync(out+'/drill.json',JSON.stringify(drill,null,2));
}finally{await b.close();await server.close();}
