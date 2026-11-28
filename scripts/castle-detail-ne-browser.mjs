// Isolated quadrant review; injects the NE export without editing shared files.
import {startReviewServer} from './playability-static-server.mjs';
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/zillions-ne-detail';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/src/castle-reference-relief.js',async route=>{
  const response=await route.fetch();let body=await response.text();
  if(!body.includes("from './castle-detail-ne.js'"))body="import {CASTLE_DETAIL_NE} from './castle-detail-ne.js';\n"+body.replace('\n];','\n ...CASTLE_DETAIL_NE,\n];');
  await route.fulfill({response,body});
 });
 await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui);
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Terrain Study');
 await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click();
 await page.waitForFunction(()=>__app.game?.levelId===1000001&&!__app._loadingZoom,{timeout:120000});
 if(await page.locator('#mission-intro-skip').isVisible())await page.locator('#mission-intro-skip').click();
 await page.evaluate(()=>__app.game.exec({t:'found',s:0,p:0}));
 for(const [name,u,v] of [['coast',.934,.103],['fork',.785,.093],['arc',.8,.045],['oval',.93,.36]]){
  await page.evaluate(({u,v})=>{
   const a=__app,m=a.map,N=m.size,H=N-4,W=H*190/238,L=(N-W)/2;
   let x=Math.round(L+u*W),z=Math.round(2+v*H),p=[];
   for(let dz=-10;dz<=10;dz++)for(let dx=-10;dx<=10;dx++)if(m.isWalkable(x+dx,z+dz))p.push({x:x+dx,z:z+dz,d:dx*dx+dz*dz});
   p.sort((a,b)=>a.d-b.d);const s=p[0],h=a.myHero();h.x=s.x+.5;h.z=s.z+.5;
   a.focus.set(h.x,0,h.z);a._recenter=false;a._cameraPinned=false;a.camDist=65;a._camDistTarget=65;
  },{u,v});
  const frame=await page.evaluate(()=>__app.renderer.info.render.frame);
  await page.waitForFunction(f=>__app.renderer.info.render.frame>f+10,frame,{timeout:60000});
  await page.screenshot({path:`${out}/${name}.png`});
 }
 assert.deepEqual(errors,[]);writeFileSync(`${out}/result.json`,JSON.stringify({errors,captures:['coast','fork','arc','oval'],note:'Review-only camera/hero placement; no global fog reveal. NE injected via browser route.'},null,2));
 console.log('NE four-camera render passed');
}finally{await browser.close();await server.close();}
