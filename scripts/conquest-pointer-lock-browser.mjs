// Browser-level activation while the real mouse is locked. Emulate only the
// gamepad button state. Hold solo play at the same input tick so software
// rendering speed cannot change which hero earns XP from the guards.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server=await startReviewServer();
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    window.ZILLIONS_ASSET_BASE=location.origin;
    localStorage.setItem('zillions_graphics_quality','low');
  });
  await page.route('**/*', r=>new URL(r.request().url()).origin===server.url?r.continue():r.abort());
  await page.goto(server.url+'/?quality=low&assetBase=',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__app?.renderer);
  await page.evaluate(()=>{
    __app.renderer.render=()=>{};
    __app.renderer.setAnimationLoop(null);
    __app._forcedSeed=4;
  });
  await page.selectOption('#a-hero','sniper');
  await page.click('#a-conquest');
  await page.waitForFunction(()=>__app.game?.conquest && !__app._startLock && !__app._preparingBattlefield);
  await page.evaluate(()=>{
    const a=__app, g=a.game;
    a.frame();
    for (let i=g.steps;i<70;i++) g.update(1/30);
    if (g.steps!==70) throw Error('Unexpected solo start tick '+g.steps);
    a.ui.update(g,0,{canOrder:true,canClaim:true});
  });
  await page.mouse.click(590,340);
  await page.waitForFunction(()=>document.pointerLockElement===__app.canvas);
  const orders=()=>page.evaluate(()=>__app.game.inputLog.filter(([,c])=>c.t==='horder').map(([,c])=>
    __app.game.conquest.sites.find(s=>s.x===c.x && s.z===c.z)?.id));
  // The original virtual pointer still operates through native movement.
  const center=await page.locator('[data-post="0"]').boundingBox();
  await page.mouse.move(Math.round(center.x+center.width/2),Math.round(center.y+center.height/2));
  const cursor=await page.evaluate(()=>__app.pointerLock.cursor());
  assert.ok(Math.abs(cursor.x-center.x-center.width/2)<3 && Math.abs(cursor.y-center.y-center.height/2)<3,JSON.stringify({cursor,center}));
  await page.mouse.down();
  await page.mouse.up();
  assert.deepEqual(await orders(),[0]);
  await page.locator('[data-post="2"]').focus();
  await page.keyboard.press('Enter');
  assert.deepEqual(await orders(),[0,2]);
  // Move the focused post left twice with the d-pad then activate with A.
  await page.evaluate(()=>{
    const buttons=Array.from({length:16},()=>({pressed:false}));
    Object.defineProperty(navigator,'getGamepads',{value:()=>[{buttons}]});
    const poll=()=>__app.ui.banners.pollPad(true);
    poll();
    for (const key of [14,14,0]) {
      buttons[key].pressed=true; poll();
      buttons[key].pressed=false; poll();
    }
  });
  assert.deepEqual(await orders(),[0,2,1]);
  const capture=await page.evaluate(()=>{
    const a=__app,g=a.game;
    for (let i=0;i<720 && !g.over && (g.conquest.sites[1].owner!==0 || !g.hero.skillPoints);i++) g.update(1/30);
    a._consumeEvents();
    a.ui.update(g,0,{canOrder:true,canClaim:true});
    return [g.conquest.sites[1].owner,g.hero.level];
  });
  assert.deepEqual(capture,[0,2]);
  await page.locator('.uphead').focus();
  await page.keyboard.press('Enter');
  const choice=page.locator('.upbtn:enabled').first();
  await choice.waitFor();
  await choice.focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>__app.game.inputLog.some(([,c])=>c.t==='heroUpgrade'));
  assert.equal(await page.evaluate(()=>document.pointerLockElement===__app.canvas),true);
  assert.deepEqual(await orders(),[0,2,1]);
  assert.deepEqual(errors,[]);
  console.log('Locked mouse, Enter, simulated d-pad and A targeted three different posts. North captured and upgrade confirmed.');
} finally { await browser.close(); await server.close(); }
