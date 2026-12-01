// Combined live-source quadrant review. No response overrides or global fog reveal.
import {startReviewServer} from './playability-static-server.mjs';
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out=process.env.QA_OUTPUT||'/tmp/zillions-quadrant-review';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 const page=await browser.newPage({viewport:process.env.QA_PHONE?{width:844,height:390}:{width:1366,height:768}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',msg=>{if(msg.type()==='error' && /shader error|error validating program|VALIDATE_STATUS/i.test(msg.text()))errors.push(msg.text());});
 await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui);
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Terrain Study');
 await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click();
 await page.waitForFunction(()=>__app.game?.levelId===1000001&&!__app._loadingZoom,{timeout:120000});
 if(await page.locator('#mission-intro-skip').isVisible())await page.locator('#mission-intro-skip').click();
 await page.evaluate(()=>__app.game.exec({t:'found',s:0,p:0}));
 for(const [name,u,v] of [['island-mouth',.329,.09],['island-grove',.337,.039],['waterfall',.627,.376],['mideast-fortress',.583,.379],['midwest-mill',.30,.38],['west-gates',.108,.372],['sw-pond',.17,.57],['southcentral',.40,.65],['south-fir-fork',.346,.643],['cn-cleft',.61,.252],['east-inset',.773,.279],['east-crossing',.707,.284],['east-village',.715,.324],['midwest-village',.285,.329],['west-habs',.042,.423],['east-frontage',.739,.314],['northwest-shrine',.155,.203]]){
  if(process.env.QA_SCENES&&!process.env.QA_SCENES.split(',').includes(name))continue;
  await page.evaluate(({u,v})=>{
   const a=__app,m=a.map,N=m.size,H=N-4,W=H*190/238,L=(N-W)/2;
   let x=Math.round(L+u*W),z=Math.round(2+v*H),p=[];
   for(let dz=-10;dz<=10;dz++)for(let dx=-10;dx<=10;dx++)if(m.isWalkable(x+dx,z+dz))p.push({x:x+dx,z:z+dz,d:dx*dx+dz*dz});
   p.sort((a,b)=>a.d-b.d);const s=p[0],h=a.myHero();h.x=s.x+.5;h.z=s.z+.5;
   a.focus.set(h.x,0,h.z);a._recenter=false;a._cameraPinned=false;a.camDist=50;a._camDistTarget=50;
  },{u,v});
  const frame=await page.evaluate(()=>__app.renderer.info.render.frame);
  await page.waitForFunction(f=>__app.renderer.info.render.frame>f+10,frame,{timeout:60000});
  await page.screenshot({path:`${out}/${name}.png`});
 }
 const decor=await page.evaluate(()=>{const m=__app.map,fp=m._referenceDecorFootprints||[];return {count:fp.length,byLandmark:Object.fromEntries([...new Set(fp.map(f=>f.landmarkId))].map(id=>[id,fp.filter(f=>f.landmarkId===id).length])),invalid:fp.filter(f=>{for(let z=f.z;z<f.z+f.sz;z++)for(let x=f.x;x<f.x+f.sx;x++)if(m.isWalkable(x,z)||m.isBuildable(x,z))return true;return false;})};});
 assert.ok(decor.count>0);assert.deepEqual(decor.invalid,[]);
 assert.deepEqual(errors,[]);writeFileSync(`${out}/result.json`,JSON.stringify({errors,decor,note:'Combined runtime. Review-only camera/hero placement; normal fog, no source injection. Movement verified separately.'},null,2));
 console.log('Combined quadrant render passed');
}finally{await browser.close();await server.close();}
