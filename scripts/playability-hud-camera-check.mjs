import {startReviewServer} from './playability-static-server.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
const server=await startReviewServer();
const out=process.env.QA_OUTPUT || '/tmp/zillions-hud-camera-review';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 const page=await browser.newPage({viewport:{width:1366,height:768}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui);
 await page.evaluate(async()=>{const a=__app;a.setFeel({...a.feel(),lockMouse:false});document.querySelector('#a-offline').click();await a.startGame('normal','scott');a.missionIntro=null;a.ui.hideMissionIntro();a._coach=null;a.ui.hideCoach();a.game.foundCity(0,0);a.controlMode='fight';a.paused=false;a.__commands=[];const issue=a.issue.bind(a);a.issue=c=>{a.__commands.push(c);issue(c);};document.activeElement?.blur();});
 const state=()=>page.evaluate(()=>({x:__app.focus.x,z:__app.focus.z,pinned:__app._cameraPinned,hero:{x:__app.myHero().x,z:__app.myHero().z},commands:__app.__commands.length}));
 await page.mouse.move(700,250);await page.keyboard.press('Space');await page.waitForFunction(()=>__app._cameraPinned&&!__app._recenter);
 let before=await state();await page.mouse.move(1364,250);await page.waitForFunction(x=>__app.focus.x>x+2,before.x);let after=await state();
 assert.ok(after.x>before.x+2,`right edge pans camera: ${JSON.stringify({before,after})}`);assert.equal(after.pinned,false);
 await page.mouse.move(700,250);before=await state();await page.waitForTimeout(300);after=await state();assert.ok(Math.abs(after.x-before.x)<.2,'panned camera stays where placed');
 await page.keyboard.press('Space');await page.waitForFunction(()=>Math.hypot(__app.focus.x-__app.myHero().x,__app.focus.z-__app.myHero().z)<1,{},{timeout:5000});after=await state();assert.ok(Math.hypot(after.x-after.hero.x,after.z-after.hero.z)<1,'Space centers hero');
 const mini=await page.locator('#minimap-top').boundingBox();const mapSize=await page.evaluate(()=>__app.map.size);
 await page.mouse.click(mini.x+mini.width*.7,mini.y+mini.height*.3);await page.waitForFunction(n=>Math.abs(__app.focus.x-n*.7)<2&&Math.abs(__app.focus.z-n*.3)<2,mapSize,{timeout:5000});after=await state();
 assert.ok(Math.abs(after.x-mapSize*.7)<2 && Math.abs(after.z-mapSize*.3)<2,`minimap click navigates: ${JSON.stringify(after)}`);
 assert.equal(after.commands,0,'camera-only inputs never issue hero orders');
 await page.mouse.move(mini.x+mini.width*.5,mini.y+mini.height*.5);await page.mouse.down();await page.mouse.move(mini.x+mini.width*.25,mini.y+mini.height*.75,{steps:4});await page.mouse.up();await page.waitForTimeout(150);after=await state();
 assert.ok(Math.abs(after.x-mapSize*.25)<2 && Math.abs(after.z-mapSize*.75)<2,'minimap drag navigates continuously');
 const marker=page.locator('#hero-locator'), returnToHero=page.locator('#hero-indicator');
 assert.ok(await returnToHero.isVisible(), 'panning away shows the directional return button');
 await returnToHero.click();
 await marker.waitFor({state:'visible'});
 assert.equal(await marker.textContent(),'YOU','controlled hero has an identifiable badge');
 const hasArrow=await page.evaluate(()=>{
  const canvas=document.querySelector('#minimap-top'), h=__app.myHero();
  const pixels=canvas.getContext('2d').getImageData(Math.floor(h.x)-8,Math.floor(h.z)-8,17,17).data;
  for(let p=0;p<pixels.length;p+=4)if(pixels[p]===6&&pixels[p+1]===148&&pixels[p+2]===249&&pixels[p+3]===255)return true;
  return false;
 });
 assert.ok(hasArrow,'the minimap actually paints the controlled hero arrow');
 const orderCount=(await state()).commands;
 const miniClick=async(x,y,button)=>{
  const box=await page.locator('#minimap-top').boundingBox();
  const px=box.x+box.width*x,py=box.y+box.height*y;
  await page.mouse.click(px,py,{button});
 };
 const sent=()=>page.evaluate(()=>__app.__commands.filter(c=>c.t==='horder'||c.t==='uorder'));
 await miniClick(.58,.46,'right');
 let orders=await sent();
 assert.equal(orders.length,orderCount+1);
 assert.equal(orders.at(-1).k,'move');
 assert.ok(Math.abs(orders.at(-1).x-mapSize*.58)<2&&Math.abs(orders.at(-1).z-mapSize*.46)<2);
 await page.keyboard.press('a');await miniClick(.59,.45,'left');
 await page.keyboard.press('a');await miniClick(.6,.44,'right');
 orders=await sent();
 assert.deepEqual(orders.slice(-2).map(c=>[c.t,c.k,c.id]),[['horder','attack',undefined],['horder','attack',undefined]]);
 const toastClickThrough=await page.evaluate(()=>{
  const app=__app,g=app.game,h=app.myHero(),u=g.units.find(unit=>!unit.hero&&!unit.dead);
  app._selection.add(h.id);app._selection.add(u.id);
  app.ui.showBanner('Minimap order while a notice is visible','info',8000);
  const m=document.querySelector('#minimap-top').getBoundingClientRect();
  const x=m.x+m.width*.43,y=m.y+m.height*.56;
  const toasts=document.querySelector('#toasts');
  Object.assign(toasts.style,{top:`${y-20}px`,left:`${x-30}px`,bottom:'auto',right:'auto'});
  const text=toasts.querySelector('.toast-info .toast-text').getBoundingClientRect();
  return x>=text.left&&x<=text.right&&y>=text.top&&y<=text.bottom
    &&document.elementFromPoint(x,y)?.id==='minimap-top';
 });
 assert.ok(toastClickThrough,'a visible passive toast does not consume minimap input');
 await miniClick(.43,.56,'right');
 orders=await sent();
 assert.deepEqual(orders.slice(-2).map(c=>[c.t,c.k]),[['uorder','move'],['horder','move']]);
 await page.evaluate(()=>{
  const app=__app;
  document.querySelector('#toasts').removeAttribute('style');
  app.ui.nav.toast('Actionable message',{actions:[{label:'Verify action',run:()=>{app.__toastAction=true;}}]});
  app.ui._paintToasts();
 });
 await page.getByRole('button',{name:'Verify action'}).click();
 assert.equal(await page.evaluate(()=>__app.__toastAction),true,'toast action buttons remain interactive');
 await page.evaluate(()=>{__app._selection.clear();__app.pendingAbility=0;});
 await miniClick(.43,.56,'right');
 assert.equal((await sent()).length,orders.length,'a targeting cursor cancels instead of sending a move');
 assert.equal(await page.evaluate(()=>__app.pendingAbility),null);
 const readOnly=await page.evaluate(()=>{
  const app=__app,count=app.__commands.length;
  for (const gate of ['paused','replay','mpRole']) {
   const existing=app[gate]; app[gate]=gate==='mpRole'?'spectator':true;
   app._issueMinimapOrder(80,85,2); app[gate]=existing;
  }
  return app.__commands.length===count;
 });
 assert.ok(readOnly,'pause, replay and Watch block minimap orders');
 await page.evaluate(()=>__app.game.exec({t:'hhalt',p:__app.myPlayer,k:'stop'}));
 await page.mouse.move(700,250);await page.keyboard.press('Space');
 await page.waitForFunction(()=>__app._cameraPinned&&!__app._recenter);
 await page.locator('#b-menu').click();before=await state();await page.mouse.click(700,350,{button:'right'});await page.mouse.move(1364,250);await page.waitForTimeout(300);after=await state();
 assert.equal(after.commands,before.commands,'pause overlay blocks right-click order');assert.ok(Math.hypot(after.x-before.x,after.z-before.z)<.2,'pause overlay blocks edge pan');
 await page.keyboard.press('Escape');await page.mouse.move(700,250);await page.waitForTimeout(100);
 await page.locator('#actionbar').waitFor({state:'visible'});
 assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#actionbar')).visibility),'visible','resuming restores HUD visibility');
 await page.locator('#builder-toggle').click();await page.locator('#builder-reserve').waitFor({state:'visible'});
 const crew=await page.evaluate(async()=>{const {proveBuilderUI}=await import('/scripts/builder-ui-proof.mjs');return proveBuilderUI();});
 assert.ok(crew.completed>=1 && crew.gold>=30,'visible workers complete paid work and respect reserve');
 console.log('Visible worker proof',JSON.stringify(crew));
 await page.screenshot({path:`${out}/hud-camera.png`});
 // Layout fixture only: all four battle buttons visible on a narrow phone.
 await page.setViewportSize({width:390,height:844});
 const alerts=await page.evaluate(()=>{const e=document.querySelector('#combat-locations');e.classList.remove('hidden');e.innerHTML=[1,2,3,4].map(n=>`<button>Battle ${n}</button>`).join('');const t=document.querySelector('#topbar').getBoundingClientRect(),a=document.querySelector('#combat-locations').getBoundingClientRect();return {topbarBottom:t.bottom,alertTop:a.top,alertRight:a.right};});
 const social=await page.evaluate(()=>{
   const bounds=id=>document.getElementById(id).getBoundingClientRect();
   const entry=bounds('social-entry'), badge=bounds('players-online'), friends=bounds('social-toggle');
   return {entryTop:entry.top,entryBottom:entry.bottom,topbarBottom:bounds('topbar').bottom,
     deckTop:bounds('command-deck').top,badgeRight:badge.right,friendsLeft:friends.left};
 });
 assert.ok(social.entryTop>=social.topbarBottom && social.entryBottom<=social.deckTop,
   'online count and Friends clear phone vitals and controls');
 assert.ok(social.badgeRight<=social.friendsLeft && social.friendsLeft-social.badgeRight<=10);
 assert.ok(alerts.alertTop>=alerts.topbarBottom && alerts.alertRight<=390,'combat locations clear phone resources');assert.deepEqual(errors,[]);writeFileSync(`${out}/result.json`,JSON.stringify({ok:true,checks:['edge pan','camera stays after pan','Space center','minimap click','minimap drag','minimap move and attack-move','controlled hero marker and recenter','camera-only commands','pause order and pan gate','visible worker construction and reserve','worker form input isolation'],crew,errors},null,2));console.log('HUD camera and overlay input checks passed');
}finally{await browser.close();await server.close();}
