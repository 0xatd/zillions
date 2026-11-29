// Controlled Greenfall photo A/B; same client + camera, baseline source from
// the parent revision. An independent JS realm restores the exact snapshot.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
const out=process.env.QA_OUTPUT||'/tmp/zillions-fog-evidence';
await mkdir(out,{recursive:true});const site=await startReviewServer();
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const report={};
 for(const label of ['before','after']){
  const p=await b.newPage({viewport:{width:1280,height:800}}), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  if(label==='before')for(const file of ['fog-of-war','ui','main']){
   const body=execFileSync('git',['show','6a317a4:src/'+file+'.js'],{maxBuffer:4e6});
   await p.route('**/src/'+file+'.js',r=>r.fulfill({contentType:'application/javascript',body}));
  }
  await p.goto(site.url+'/?assetBase=',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__app?.ui);
  await p.evaluate(async()=>{
   const a=__app;a.ui.selectedLevel=1;await a.startGame('normal','alexander');
   const g=a.game;g.foundCity(0,0);a._finishMissionIntro();a.paused=true;a._loadingZoom=null;
   const keep=g.buildings.find(b=>b.kind==='hq');
   for(const kind of ['house','tower','wall','farm']){
    const p=g.plots.find(p=>p.kind===kind && !p.tier);if(p)g._construct(p,true);
   }
   const f=g.nodes.find(n=>n.name==='Rust Hollow' && Math.hypot(n.x-keep.cx,n.z-keep.cz)>35)||
     g.nodes.reduce((a,n)=>Math.hypot(n.x-keep.cx,n.z-keep.cz)>Math.hypot(a.x-keep.cx,a.z-keep.cz)?n:a,g.nodes[0]);
   for(const u of g.units){u.x=f.x;u.z=f.z;}
   a._cameraPinned=false;a._recenter=false;a.focus.set(keep.cx,0,keep.cz);a.camDist=34;a._camDistTarget=34;
   window.sample={site:f.name,x:keep.cx,z:keep.cz};a._syncBuildings();a._updateFogOfWar();
  });
  await p.waitForTimeout(900);await p.screenshot({path:out+'/'+label+'.png'});
  const data=await p.evaluate(async()=>{
   const {fogVisionSources,visibleInFog}=await import('/src/fog-of-war.js');
   const a=__app,g=a.game,s=fogVisionSources(g),h=g.buildings.find(b=>b.kind==='hq');
   a.ui.drawMinimap(g,a.focus,20);
   const ctx=document.querySelector('#minimap-top').getContext('2d');
   if(Math.hypot(a.focus.x-h.cx,a.focus.z-h.cz)>1)throw Error('camera left keep');
   return {...sample,keep:visibleInFog(s,h.cx,h.cz),allBuildings:g.buildings.every(b=>visibleInFog(s,b.cx,b.cz)),
    remote:visibleInFog(s,0,0),mobile:(await import('/src/fog-of-war.js')).fogMobileSources?.(g).length??s.length,sources:s.length,uniform:a.fogOfWar.material.uniforms.uVisionCount.value,
    marker:[...ctx.getImageData(h.x,h.z,1,1).data],snapshot:g.snapshot(),visibility:s};
  });
  if(label==='after'){
   assert.ok(data.keep&&data.allBuildings);assert.equal(data.mobile,data.uniform);assert.equal(data.remote,false);
   const peer=await b.newPage();await peer.goto(site.url+'/robots.txt');
   const peerSources=await peer.evaluate(async sn=>{
    const {Game}=await import('/src/game.js'),{TerrainField}=await import('/src/terrain.js'),{levelById}=await import('/src/config.js'),{fogVisionSources}=await import('/src/fog-of-war.js');
    const l=levelById(sn.level),m=new TerrainField(sn.seed??l.seed,l.theme,{size:l.size,nests:l.nests,levelId:l.id});
    return fogVisionSources(new Game(m,sn.diff,sn.heroKeys,sn,l.id,sn.mode));},data.snapshot);
   assert.deepEqual(peerSources,data.visibility);await peer.close();
  }else assert.equal(data.keep,false);
  delete data.visibility;delete data.snapshot;report[label]=data;assert.deepEqual(errors,[]);
  await p.locator('#minimap-wrap').screenshot({path:out+'/'+label+'-minimap.png'});await p.close();
 }
 assert.ok(report.after.marker[0]>report.before.marker[0]+75,'minimap must retain bright owned footprint');
 await writeFile(out+'/report.json',JSON.stringify(report,null,2));console.log(report);
}finally{await b.close();await site.close();}
