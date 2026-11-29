// Isolated browser integration of the owned module; never rewrites shared files.
import {startReviewServer} from './playability-static-server.mjs';
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/zillions-indexed-east-north';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/src/castle-reference.js',async route=>{
  const response=await route.fetch();let body=await response.text();
  if(!body.includes('applyCastleIndexedEastNorthSurface(map)')){
   body="import {applyCastleIndexedEastNorthSurface} from './castle-indexed-east-north.js';\n"+body;
   body=body.replace('  applyCastleRelief(map);','  applyCastleIndexedEastNorthSurface(map);\n  applyCastleRelief(map);');
  }await route.fulfill({response,body});
 });
 await page.route('**/src/castle-reference-relief.js',async route=>{
  const response=await route.fetch();let body=await response.text();
  if(!body.includes('...CASTLE_INDEXED_EAST_NORTH_RELIEF')){
   body="import {CASTLE_INDEXED_EAST_NORTH_RELIEF} from './castle-indexed-east-north.js';\n"+body;
   body=body.replace('];\nconst inside=',' ...CASTLE_INDEXED_EAST_NORTH_RELIEF\n];\nconst inside=');
  }await route.fulfill({response,body});
 });
 await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui);
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Terrain Study');await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click();
 await page.waitForFunction(()=>__app.game?.levelId===1000001&&!__app._loadingZoom,{timeout:120000});
 if(await page.locator('#mission-intro-skip').isVisible())await page.locator('#mission-intro-skip').click();
 for(const [name,u,v]of [['cn-cleft',.61,.252],['east-inset',.773,.279],['central-camp',.402,.422],['east-village',.715,.324]]){
  await page.evaluate(({u,v})=>{
   const a=__app,m=a.map,H=m.size-4,W=H*190/238,L=(m.size-W)/2;
   let x=Math.round(L+u*W),z=Math.round(2+v*H),p=[];
   for(let dz=-12;dz<=12;dz++)for(let dx=-12;dx<=12;dx++)if(m.isWalkable(x+dx,z+dz))p.push({x:x+dx,z:z+dz,d:dx*dx+dz*dz});
   p.sort((a,b)=>a.d-b.d);const s=p[0],h=a.myHero();h.x=s.x+.5;h.z=s.z+.5;
   a.focus.set(h.x,0,h.z);a._recenter=false;a._cameraPinned=false;a.camDist=52;a._camDistTarget=52;
  },{u,v});
  const frame=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f+8,frame,{timeout:60000});
  await page.screenshot({path:`${out}/${name}.png`});
 }
 assert.deepEqual(errors,[]);writeFileSync(`${out}/result.json`,JSON.stringify({errors,note:'Independent module injected before terrain generation. Review hero relocation, normal fog. Actual movement tested separately.'},null,2));
 console.log('East/north isolated render passed');
}finally{await browser.close();await server.close();}
