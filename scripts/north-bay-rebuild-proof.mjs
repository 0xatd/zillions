// Combined live-source quadrant review. No response overrides or global fog reveal.
import {startReviewServer} from './playability-static-server.mjs';
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const out=process.env.QA_OUTPUT||'/tmp/zillions-north-bay-rebuild-proof';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 const page=await browser.newPage({viewport:process.env.QA_PHONE?{width:844,height:390}:{width:1366,height:768}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',msg=>{if(msg.type()==='error' && /shader error|error validating program|VALIDATE_STATUS/i.test(msg.text()))errors.push(msg.text());});
 if(process.env.QA_BASELINE){
 for(const f of ['castle-island-art','castle-reference','map'])await page.route('**/src/'+f+'.js',async route=>{await route.fulfill({contentType:'text/javascript',body:execFileSync('git',['show','c09b408:src/'+f+'.js'],{encoding:'utf8'})});});
 }
 if(process.env.QA_ADAPTER&&!process.env.QA_BASELINE)await page.route('**/src/castle-reference.js', async route=>{const r=await route.fetch(),code=await r.text();await route.fulfill({response:r,body:code.includes('applyCoastalRuinTerrain(')?code:"import {applyCoastalRuinTerrain} from './castle-coastal-ruins.js';\n"+code.replace('gradeCastleIndexedJoins(map);','gradeCastleIndexedJoins(map);applyCoastalRuinTerrain(map);')});});
 await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui);
 await page.locator('#a-play').click();await page.locator('#cu-search').fill('Terrain Study');
 await page.locator('.custom-map-row').click();await page.locator('#cu-join').click();await page.locator('#s-start').click();
 await page.waitForFunction(()=>__app.game?.levelId===1000001&&!__app._loadingZoom,{timeout:120000});
 if(await page.locator('#mission-intro-skip').isVisible())await page.locator('#mission-intro-skip').click();

 const data=await page.evaluate(async({adapter,baseline})=>{
  const a=__app,s=a.map.sites.find(s=>s.referenceId==='P01'),h=a.myHero();h.x=s.x+.5;h.z=s.z+3.5;
  const art=await import('/src/castle-coastal-ruin-art.js');
  let rg=a.scene.getObjectByName('coastal-reclamation');if(!rg&&adapter&&!baseline){rg=art.buildCoastalRuins(a.map);a.scene.add(rg);}if(!rg&&!baseline)throw Error('not integrated');
  window.__islandRg=rg;window.__islandSync=()=>{if(adapter&&!baseline)art.updateCoastalRuins(rg,a.game.hq?'P01':null,a.game.plots.some(p=>p.kind==='tower'&&p.tier>0));};
  window.__northCamera=()=>{a.focus.set(s.x,0,s.z+(window.__northZoom===42?8:6.5));a._recenter=false;a._cameraPinned=false;a.camDist=a._camDistTarget=window.__northZoom||52;};
  __northCamera();a.ui.hideCoach();return {s:{x:s.x,z:s.z},adapter};
 },{adapter:!!process.env.QA_ADAPTER,baseline:!!process.env.QA_BASELINE});
 async function shot(id){await page.evaluate(()=>{__northCamera();__islandSync();});const f=await page.evaluate(()=>__app.renderer.info.render.frame);await page.waitForFunction(f=>__app.renderer.info.render.frame>f+7,f);await page.mouse.move(6,6);await page.screenshot({path:out+'/'+id+'.jpg',quality:91});}
 const state=async()=>page.evaluate(()=>{const g=__islandRg?.getObjectByName('ruin-P01');return g?[g.userData.claim.visible,g.userData.rebuild.visible]:null;});
 await page.evaluate(()=>window.__northZoom=42);await shot('01-abandoned');if(!process.env.QA_BASELINE)assert.deepEqual(await state(),[false,false]);
 await page.evaluate(()=>{const a=__app;a.game.exec({t:'found',s:a.map.sites.findIndex(s=>s.referenceId==='P01'),p:0});});
 await shot('02-claimed');if(!process.env.QA_BASELINE)assert.deepEqual(await state(),[true,false]);
 const result=await page.evaluate(()=>{
  const a=__app,g=a.game,h=a.myHero(),ps=g.plots.filter(p=>p.kind==='tower').sort((p,q)=>q.cz-p.cz);
  let target=null;for(const p of ps){for(let dz=-1;dz<=p.size&&!target;dz++)for(let dx=-1;dx<=p.size;dx++){const x=p.x+dx,z=p.z+dz;if(!a.map.isWalkable(x,z)||g.occ[z*a.map.size+x])continue;h.x=x+.5;h.z=z+.5;if(g.buildTargetFor(h)?.plot?.id===p.id){target=p;break;}}if(target)break;}
  if(!target)throw Error('no legal tower position');const gold=g.gold;g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});let ticks=0;for(;ticks<1600&&!target.tier;ticks++)g.update(1/30);if(!target.tier)throw Error('tower unfinished '+gold+' -> '+g.gold);
  return {plot:target.id,tier:target.tier,goldBefore:gold,goldAfter:g.gold,ticks};
 });
 await shot('03-rebuilt');if(!process.env.QA_BASELINE)assert.deepEqual(await state(),[true,true]);await page.evaluate(()=>window.__northZoom=52);await shot('04-wide-rebuilt');if(process.env.QA_COLUMN){
    const wave=await page.evaluate(()=>{
     const a=__app,g=a.game,h=a.myHero(),m=a.map,entered=[];
     // A short staged wave for judging silhouette and lane legibility, not
     // evidence of a natural invasion event or an additional full playthrough.
     for(let j=0;j<10;j++){const x=138+(j%3),z=32+Math.floor(j/3);
      if(!m.isWalkable(x,z))continue;const u=g._spawnZombie(j%4===0?'brute':'walker',x+.4,z+.5,true,true);if(u)entered.push(u);}
     g.exec({t:'horder',k:'move',x:139.5,z:28.5,p:0});
     for(let i=0;i<65;i++)g.update(1/30);
     window.__northZoom=42;return {entered:entered.length,alive:entered.filter(z=>!z.dead).length,keep:g.hq.hp};});
    await shot('05-staged-ford-defense');result.stagedWave=wave;
   }
   assert.deepEqual(errors,[]);writeFileSync(out+'/result.json',JSON.stringify({data,result,errors},null,2));console.log({data,result,errors});
}finally{await browser.close();await server.close();}
