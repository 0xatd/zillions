// Isolated integration preview: no edits to another worker's shared source.
import {startReviewServer} from './playability-static-server.mjs';
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/castle-indexed-west-south';mkdirSync(out,{recursive:true});
const server=await startReviewServer();
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/src/castle-reference.js',async route=>{
  const r=await route.fetch();let s=await r.text();
  if(!s.includes('applyCastleIndexedWestSouth'))s="import {applyCastleIndexedWestSouth} from './castle-indexed-west-south.js';\n"+s.replace('  applyCastleRelief(map);','  applyCastleIndexedWestSouth(map);\n  applyCastleRelief(map);');
  await route.fulfill({response:r,body:s});
 });
 await page.route('**/src/castle-reference-relief.js',async route=>{
  const r=await route.fetch();let s=await r.text();
  if(!s.includes('CASTLE_INDEXED_WEST_SOUTH_RELIEF'))s="import {CASTLE_INDEXED_WEST_SOUTH_RELIEF} from './castle-indexed-west-south.js';\n"+s.replace(' ...CASTLE_SW_POND_RELIEF,',' ...CASTLE_SW_POND_RELIEF,\n ...CASTLE_INDEXED_WEST_SOUTH_RELIEF,');
  await route.fulfill({response:r,body:s});
 });
 await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui);
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Terrain Study');
 await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click();
 await page.waitForFunction(()=>__app.game?.levelId===1000001&&!__app._loadingZoom,{timeout:120000});
 if(await page.locator('#mission-intro-skip').isVisible())await page.locator('#mission-intro-skip').click();
 await page.evaluate(()=>__app.game.exec({t:'found',s:0,p:0}));
 for(const[name,u,v]of[['midwest-mill',.307,.389],['west-gates',.105,.372],['south-central',.394,.655],['nw-shrine',.16,.205],['sw-pond',.17,.58],['sw-waterfront',.162,.705]]){
  if(process.env.QA_SCENES&&!process.env.QA_SCENES.split(',').includes(name))continue;
  await page.evaluate(({u,v})=>{
   const a=__app,m=a.map,N=m.size,H=N-4,W=H*190/238,L=(N-W)/2;
   let x=Math.round(L+u*W),z=Math.round(2+v*H),p=[];
   for(let dz=-8;dz<=8;dz++)for(let dx=-8;dx<=8;dx++)if(m.isWalkable(x+dx,z+dz))p.push({x:x+dx,z:z+dz,d:dx*dx+dz*dz});
   p.sort((a,b)=>a.d-b.d);const s=p[0],h=a.myHero();h.x=s.x+.5;h.z=s.z+.5;
   a.focus.set(h.x,0,h.z);a._recenter=false;a._cameraPinned=false;a.camDist=55;a._camDistTarget=55;
  },{u,v});
  const frame=await page.evaluate(()=>__app.renderer.info.render.frame);
  await page.waitForFunction(f=>__app.renderer.info.render.frame>f+10,frame,{timeout:60000});
  await page.screenshot({path:`${out}/${name}.png`});
 }
 assert.deepEqual(errors,[]);writeFileSync(`${out}/result.json`,JSON.stringify({errors,note:'Source override previews own descriptor integration; normal fog retained. Review hero relocation is not movement proof. Unit tests independently move hero.'},null,2));
 console.log('West/south preview passed');
}finally{await browser.close();await server.close();}
