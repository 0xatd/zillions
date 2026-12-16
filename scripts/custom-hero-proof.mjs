// Model-derived portraits and menu/battle proof from the same local runtime.
// Uses only repository GLBs; run git lfs checkout first. No account writes.
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {startReviewServer} from './playability-static-server.mjs';
const out=process.env.QA_OUTPUT||'/tmp/zillions-hero-parity';
const portraits=process.argv.includes('--portraits'), fallback=process.argv.includes('--fallback');
mkdirSync(out,{recursive:true});
const s=await startReviewServer(),b=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const [name,width,height] of (portraits||fallback?[['laptop',1366,768]]:[['laptop',1366,768],['phone',390,844]])){
  const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  if(fallback)await p.route('**/assets/art-marines/hero_alexander*.glb',r=>r.fulfill({status:200,body:'version https://git-lfs.github.com/spec/v1'}));
  await p.goto(s.url+'/?play=battles&assetBase=',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__app?.assetsLoaded,null,{timeout:120000});
  if(!portraits && !fallback){
   // Isolated in-memory profile: a customizable founder and a recruited companion.
   await p.evaluate(async()=>{const a=__app,{makeMmoCharacter,addMmoCharacter}=await import('/src/mmo-characters.js');
    const founder=makeMmoCharacter('Fixture founder','vanguard','cobalt');
    const named=makeMmoCharacter('Alexander Thomas','recon');named.chapterLeader='alexander';named.proxyHero='alexander';
    addMmoCharacter(a.profile,founder);addMmoCharacter(a.profile,named);
    a.ui._showScreen('main');a.ui._buildCharacterSelect();
   });
   await p.waitForFunction(()=>__app.characterPreviews.get('roster-preview-canvas')?.kind==='marine');
   await p.evaluate(()=>__app.ui._showScreen('account'));await p.locator('#nav-armory').click();
   await p.waitForFunction(()=>__app.characterPreviews.get('paperdoll-preview-canvas')?.kind==='marine');
   await p.locator('#paperdoll-preview-canvas').scrollIntoViewIfNeeded();
   await p.screenshot({path:out+'/armory-'+name+'.png'});
   await p.evaluate(()=>{const a=__app;a.profile.mmoCharacterId=a.profile.mmoCharacters[0].id;a.ui._showScreen('main');a.ui._buildCharacterSelect();});
   await p.waitForFunction(()=>__app.characterPreviews.get('roster-preview-canvas')?.kind==='custom');
   await p.evaluate(()=>{const a=__app; if(a.characterPreviews.get('roster-preview-canvas').renderer!==a._portraitRenderer)throw Error('Duplicate preview context');a.ui._showScreen('account');});
  }
  await p.locator('#a-play').click();
  const keys=await p.evaluate(async()=>Object.keys((await import('/src/config.js')).HEROES));
  if(portraits){
   for(const k of keys){
    const {data,kind}=await p.evaluate(key=>{
      const a=__app,c=document.createElement('canvas');c.id='proof-'+key;c.style.cssText='position:fixed;left:0;top:0;width:256px;height:256px';document.body.append(c);
      a._setCharacterPreview({canvasId:c.id,matchPick:true,proxyHero:key});a._renderCharacterPreview();
      const result={data:c.toDataURL('image/webp',.93).split(',')[1],kind:a.characterPreviews.get(c.id).kind};c.remove();a._renderCharacterPreview();return result;
    },k);
    assert.ok(data.length>1200,k+' portrait failed');console.log(k,kind);
    writeFileSync('assets/heroes/portraits/live_'+k+'.webp',Buffer.from(data,'base64'));
   }
   await p.close();continue;
  }
  await p.locator('#cu-pick-hero summary').click();
  const available=async()=>p.locator('#play-heroes .herocard:visible:enabled').evaluateAll(cards=>cards.map(c=>c.dataset.key));
  assert.deepEqual(await available(),keys);
  for(const key of keys){
    await p.locator('#play-heroes [data-key="'+key+'"]').click();
    assert.equal(await p.evaluate(()=>__app.ui.selectedHero),key);
  }
  await p.evaluate(async()=>{const a=__app,{makeMmoCharacter,addMmoCharacter}=await import('/src/mmo-characters.js');addMmoCharacter(a.profile,makeMmoCharacter('QA saved founder','vanguard'));});
  await p.evaluate(()=>{const a=__app;a.ui.showSetup({mode:'campaign'});a._openCustomGames();});
  assert.deepEqual(await available(),keys);
  const profile=await p.evaluate(()=>JSON.stringify(__app.profile.mmoCharacters));
  const key='alexander';
  await p.locator('#play-heroes [data-key="'+key+'"]').click();
  await p.waitForFunction(k=>__app.characterPreviews.get('cu-selected-preview')?.key===k,key);
  const before=await p.evaluate(()=>{const m=__app.characterPreviews.get('cu-selected-preview');return {key:m.key,kind:m.kind};});
  assert.equal(before.kind,fallback?'kit':'marine');
  assert.equal(profile,await p.evaluate(()=>JSON.stringify(__app.profile.mmoCharacters)));
  await p.mouse.move(0,0);await p.locator('#cu-selected-preview').scrollIntoViewIfNeeded();await p.waitForTimeout(150);
  await p.screenshot({path:out+'/'+(fallback?'fallback-':'')+'menu-'+name+'.png'});
  await p.locator('#cu-pick-hero summary').click();await p.locator('#cu-join').click();
  await p.waitForFunction(()=>__app.game && !__app._preparingBattlefield && __app.unitMeshes?.has(__app.myHero().id),null,{timeout:120000});
  if(await p.locator('#mission-intro-skip').isVisible())await p.locator('#mission-intro-skip').click();
  const after=await p.evaluate(()=>{const a=__app,h=a.myHero(),m=a.unitMeshes.get(h.id).mesh; a.focus.set(h.x,0,h.z);a.camDist=8;a._camDistTarget=8;a._recenter=false;return {key:h.key,kind:m.userData.heroArt,style:h.characterStyle};});
  assert.equal(after.key,before.key);assert.equal(after.kind,before.kind);assert.equal(after.style,null);
  await p.waitForTimeout(500);await p.screenshot({path:out+'/'+(fallback?'fallback-':'')+'battle-'+name+'.png'});
  assert.deepEqual(errors,[]);console.log(name,keys.length,JSON.stringify({before,after}));await p.close();
 }
}finally{await b.close();await s.close();}
