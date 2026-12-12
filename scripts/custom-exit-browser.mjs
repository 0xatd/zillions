/* Local saved Recon fixture, no account writes. Exercise real launch and exit controls. */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
const out=process.env.QA_OUTPUT||'/tmp/zillions-custom-exit-evidence';
await mkdir(out,{recursive:true});const site=await startReviewServer();
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const evidence={errors:[],views:[]};
try{
 const p=await browser.newPage({viewport:{width:1366,height:768}});
 p.on('pageerror',e=>evidence.errors.push(e.message));p.setDefaultTimeout(70000);
 await p.addInitScript(()=>localStorage.setItem('zillions_graphics_quality','low'));
 await p.goto(site.url+'/?assetBase=',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>__app?.ui);
 await p.evaluate(async()=>{const a=__app,{addMmoCharacter,makeMmoCharacter}=await import('/src/mmo-characters.js');
   const h=makeMmoCharacter('a beast','recon','iron','human',{face:'visor',head:'cropped'});addMmoCharacter(a.profile,h);a.profile.chapter={...a.profile.chapter,name:'Test banner'};a._storeProfileLocally();
 });
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__app?.ui);
 const loaded=await p.evaluate(()=>__app.profile.mmoCharacters.find(c=>c.name==='a beast'));assert.equal(loaded.classKey,'recon');
 await p.locator('#a-play').click();await p.locator('#cu-list button').filter({hasText:'Endless Siege'}).click();
 async function start(){await p.locator(await p.locator('#cu-continue').isVisible()?'#cu-continue':'#cu-join').click();await p.waitForFunction(()=>__app.game?.mode==='survival'&&!__app._preparingBattlefield,null,{timeout:120000});if(await p.locator('#mission-intro-skip').isVisible())await p.locator('#mission-intro-skip').click();}
 async function returned(){await p.waitForFunction(()=>!__app.game&&__app.ui._lastScreen==='custom'&&__app.ui._selectedArcadeMap?.id==='survival-1');assert.equal(await p.locator('#screen-main').isVisible(),false);}
 await start();await p.keyboard.press('Escape');await p.locator('#p-quit').click();await returned();await p.screenshot({path:out+'/endless-return.png'});evidence.soloQuit='custom:survival-1';
 await start();await p.evaluate(()=>{const a=__app,g=a.game;g.over=true;g.won=false;a.ui.showEnd(false,g.stats,g.threatLevel,g.levelId,g.mode,0,{customBattle:true},g);});await p.locator('#b-restart').click();await returned();evidence.resultsBack='custom:survival-1';
 await p.evaluate(()=>{__app.ui._showScreen('main');__app.ui._buildCharacterSelect();});
 for(const [name,width,height] of [['laptop',1366,768],['phone',390,844]]){
  await p.setViewportSize({width,height});await p.waitForFunction(()=>__app.characterPreviews.get('roster-preview-canvas')?.kind==='custom');await p.waitForTimeout(350);
  if(name==='phone')await p.evaluate(()=>{__app.ui.showBanner('Local test: lobby invitation received.','',10000);__app.ui.showBanner('Local test: saved leader selected.','good',10000);});
  const state=await p.evaluate(async()=>{const a=__app,rec=a.characterPreviews.get('roster-preview-canvas');
    const rect=s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,visible:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),at:document.elementsFromPoint(r.x+r.width/2,r.y+r.height/2).slice(0,4).map(h=>h.id||h.className||h.tagName),text:e.textContent.trim()};};
    const {characterCamp}=await import('/src/mmo-characters.js'),{playerHeroVisualState}=await import('/src/unit-art.js');
    const c=a.profile.mmoCharacters.find(h=>h.id===a.profile.mmoCharacterId);
    const expected=playerHeroVisualState({characterStyle:characterCamp(c,[]).characterStyle});
    return {kind:rec.kind,proxy:rec.key,appearance:rec.model.userData.visualState,expected,back:rect('#leader-back'),friends:rect('#social-toggle'),name:rect('#character-name'),level:rect('#character-tagline'),title:rect('#chapter-title')};
  });await p.screenshot({path:out+'/recon-'+name+'.png'});assert.equal(state.kind,'custom');assert.equal(state.proxy,'alexander');assert.deepEqual(state.appearance,state.expected);
  for(const id of ['back','friends','name','level','title'])assert.ok(state[id].visible,name+': concealed '+id+' '+JSON.stringify(state[id]));
  assert.equal(state.name.text,'a beast');assert.match(state.level.text,/Recon/);assert.equal(state.title.text,'Your leaders');assert.ok(state.back.y<50&&state.back.x+state.back.w<=state.friends.x);
  evidence.views.push({viewport:name,...state});
 }
 await p.locator('#leader-back').click();await p.waitForFunction(()=>__app.ui._lastScreen==='account');assert.deepEqual(evidence.errors,[]);
 console.log('Custom solo Quit and results Back returned to Endless Siege; reloaded saved Recon model matches battle appearance; leader header/copy passed both viewports.');
}finally{await writeFile(out+'/result.json',JSON.stringify(evidence,null,2));await browser.close();await site.close();}
