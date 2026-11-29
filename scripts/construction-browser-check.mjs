/** Browser UI plus an independently restored peer in a separate JS realm.
 * Controlled non-networked defense fixture; no production identities or writes.
 * Chrome screenshots use the real battle renderer. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const out = resolve(process.env.ARTIFACT_DIR || 'artifacts/construction-browser');
const site = await startReviewServer();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined,
  args: ['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const report = { screens: [], errors: [] };
try {
  await mkdir(out,{recursive:true});
  const p = await browser.newPage({viewport:{width:1366,height:768}});
  p.on('pageerror',e=>report.errors.push(String(e)));
  await p.addInitScript(()=>localStorage.setItem('zillions_graphics_quality','low'));
  await p.goto(site.url+'/?assetBase=',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__app?.ui);
  const menu=process.argv.includes('--menu');
  if (menu) {
    await p.locator('#a-play').click();
    await p.locator('#cu-pick-hero summary').click();
    await p.locator('#play-heroes [data-key="alexander"]').click();
    await p.screenshot({path:resolve(out,'hero-selection.png')});
    await p.locator('#cu-pick-hero summary').click();
    await p.locator('#cu-join').click();
    await p.waitForFunction(()=>__app.game&&!__app._preparingBattlefield&&__app.unitMeshes?.has(__app.myHero().id),null,{timeout:120000});
    if(await p.locator('#mission-intro-skip').isVisible())await p.locator('#mission-intro-skip').click();
    report.menu=await p.evaluate(()=>({hero:__app.myHero().key,level:__app.game.snapshot().level}));
    assert.deepEqual(report.menu,{hero:'alexander',level:1});
    await p.screenshot({path:resolve(out,'greenfall-entry.png')});
  }
  await p.evaluate(async(menu)=>{
    const a=window.__app;
    if(!menu){a.ui.selectedLevel=5;await a.startGame('normal','scott');}
    const g=a.game;
    g.foundCity(0,0); g.gold=500; g.zombies=[]; if(g.builders)g.builders.paused=true;
    a._finishMissionIntro(); a._loadingZoom=null; a.paused=true;
    const plot=g.plots.find(v=>v.kind==='tower'&&v.tier===0&&!g.plotLocked(v));
    const h=a.myHero(); h.x=plot.cx;h.z=plot.cz;
    a._buildPlotId=plot.id;a._buildCardOpen=true;a._paintBuildCard(h);
    window.fixture={p:plot.id};
  },menu);
  await p.locator('[data-build-choice]').first().click();
  if(menu)await p.screenshot({path:resolve(out,'greenfall-construction.png')});
  const s=await p.evaluate(()=>{
    const a=__app,g=a.game,q=g.plots.find(v=>v.id===fixture.p),h=a.myHero();
    if (!q.work || q.tier!==0) throw Error('Scaffold did not start');
    const mob=g._spawnZombie('walker',h.x+1.5,h.z,true);
    a.issue({t:'horder',p:0,k:'attack',id:mob.id,x:mob.x,z:mob.z});
    let shot=false;
    for(let i=0;i<70&&q.work;i++){
      g.events=[];g.update(1/30);
      if(g.events.some(e=>e.type==='heroimpact'&&e.damage>0&&e.fromId===h.id)&&q.work)shot=true;
    }
    if(!shot)throw Error('Hero did not fire during construction');
    while(q.work)g.update(1/30);
    if(q.tier!==1)throw Error('Tower did not finish');
    if(!g._safeTile(h.x,h.z))throw Error('Completion left the hero inside the finished tower');
    a._paintBuildCard(h);
    return {tier:q.tier,heroShotDuringBuild:shot};
  });
  report.hero=s;
  await p.locator('[data-build-choice]').first().click();
  const snapshot=await p.evaluate(()=>{
    const a=__app,g=a.game,q=g.plots.find(v=>v.id===fixture.p);
    if(q.work?.mode!=='upgrade')throw Error('Upgrade not started');
    const b=g.buildings.find(v=>v.plotId===q.id);
    g._spawnZombie('walker',q.cx+2,q.cz,true);b.cooldown=0;
    let shot=false;
    for(let i=0;i<8;i++){
      g.events=[];g.update(1/30);
      if(q.work&&q.tier===1&&g.events.some(e=>e.type==='shot'&&e.buildingId===b.id))shot=true;
    }
    if(!shot)throw Error('Tower did not fire during upgrade');
    return g.snapshot();
  });
  // Open an independent browser realm for the second simulation. No shared
  // module globals (actor counters, RNG) or shared state objects.
  const peer=await browser.newPage();
  await peer.goto(site.url+'/robots.txt'); // any same-origin document suffices
  await peer.evaluate(async(snap)=>{
    const {Game}=await import('/src/game.js'),{TerrainField}=await import('/src/terrain.js');
    const {levelById}=await import('/src/config.js'), l=levelById(snap.level);
    const map=new TerrainField(snap.seed??l.seed,l.theme,{size:l.size,nests:l.nests,levelId:l.id});
    window.replica=new Game(map,snap.diff||'normal',snap.heroKeys||'scott',snap,l.id,snap.mode);
  },snapshot);
  const originals=await p.evaluate(()=>__app.game.snapshot());
  const roundtrip=await peer.evaluate(()=>window.replica.snapshot());
  const firstDiff=[];
  function diff(a,b,k=''){if(firstDiff.length>16||Object.is(a,b))return;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const i of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[i],b[i],k+'.'+i);}else{firstDiff.push([k,a,b]);}}
  diff(originals,roundtrip);
  report.restorePreflight={firstDiff,hostSteps:originals.steps,initialSteps:snapshot.steps,peerSteps:roundtrip.steps};
  async function advance(page,which){return page.evaluate(async(which)=>{
    const {stateHash}=await import('/src/lockstep-hash.js');
    const g=which==='host'?__app.game:window.replica;
    const hashes=[stateHash(g)];
    for(let i=0;i<270;i++){g.update(1/30);hashes.push(stateHash(g));}
    return hashes;
  },which);}
  const [hostHashes,peerHashes]=await Promise.all([advance(p,'host'),advance(peer,'peer')]);
  const mismatch=hostHashes.findIndex((h,i)=>h!==peerHashes[i]);
  assert.equal(mismatch,-1,`First host/peer hash mismatch after ${mismatch} ticks: ${JSON.stringify(report.restorePreflight)}`);
  await peer.close();
  report.upgrade={towerShot:true,matchingFullSimulationHashes:hostHashes.length};
  await p.evaluate(()=>{
    const a=__app,g=a.game,q=g.plots.find(v=>v.id===fixture.p),h=a.myHero();
    if(q.tier!==2||q.work)throw Error('Upgrade did not reach branch tier');
    if(!g._safeTile(h.x,h.z))throw Error('Completion left the hero inside the finished tower');
    a._paintBuildCard(h);
  });
  for(const [name,width,height] of [['laptop',1366,768],['phone',390,844],['landscape',844,390]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(200);
    const box=await p.locator('#build-card').boundingBox();
    const hit=await p.locator('#build-card [data-build-choice]').evaluateAll(els=>els.map(el=>{
      const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      return el.contains(hit)&&!el.disabled;
    }));
    const titleClear=await p.locator('#build-card header').evaluate(el=>{
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    });
    await p.screenshot({path:resolve(out,name+'.png')});
    assert.ok(titleClear,name+': plot header obscured');
    assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,`${name}: card outside screen ${JSON.stringify(box)}`);
    assert.deepEqual(hit,[true,true],name+': branch blocked');
    report.screens.push({name,width,height,box,hit});
  }
  const before=await p.evaluate(()=>__app.game.gold);
  await p.locator('[data-build-choice="flame"]').click();
  const paid=await p.evaluate(()=>{__app._paintBuildCard(__app.myHero());return __app.game.gold});
  assert.ok(paid<before);
  await p.locator('[data-build-cancel]').click();
  const refund=await p.evaluate(()=>{
    const a=__app,q=a.game.plots.find(v=>v.id===fixture.p),once=a.game.gold;
    a.issue({t:'unraise',p:0,id:q.id});
    return {once,twice:a.game.gold,branch:q.branch,tier:q.tier};
  });
  assert.deepEqual(refund,{once:before,twice:before,branch:null,tier:2});
  report.refund={before,paid,...refund};
  assert.deepEqual(report.errors,[]);
  console.log(JSON.stringify(report));
} finally {
  await writeFile(resolve(out,'result.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close(); await site.close();
}
