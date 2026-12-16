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
  for (const method of ['pad','keyboard','mouse']) await exercise(method);
} finally { await browser.close(); await server.close(); }

async function exercise(method) {
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    window.ZILLIONS_ASSET_BASE=location.origin;
    localStorage.setItem('zillions_graphics_quality','low');
  });
  await page.route('**/*', r=>new URL(r.request().url()).origin===server.url?r.continue():r.abort());
  await page.goto(server.url+'/?play=battles&quality=low&assetBase=',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__app?.renderer);
  await page.evaluate(()=>{
    __app.renderer.render=()=>{};
    __app.renderer.setAnimationLoop(null);
    __app._forcedSeed=4;
  });
  // Danny has several legal first ranks, so moving focus can be verified.
  await page.selectOption('#a-hero','danny');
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
  const click=async control=>{
    await control.scrollIntoViewIfNeeded();
    const center=await control.boundingBox();
    await page.mouse.move(Math.round(center.x+center.width/2),Math.round(center.y+center.height/2));
    const cursor=await page.evaluate(()=>__app.pointerLock.cursor());
    assert.ok(Math.abs(cursor.x-center.x-center.width/2)<3 && Math.abs(cursor.y-center.y-center.height/2)<3,JSON.stringify({cursor,center}));
    await page.mouse.down();
    await page.mouse.up();
  };
  await click(page.locator('[data-post="0"]'));
  assert.deepEqual(await orders(),[0]);
  await page.locator('[data-post="2"]').focus();
  await page.keyboard.press('Enter');
  assert.deepEqual(await orders(),[0,2]);
  // Move the focused post left twice with the d-pad then activate with A.
  const pad=(...keys)=>page.evaluate(keys=>{
    if (!Object.hasOwn(navigator,'getGamepads')) {
      const buttons=Array.from({length:16},()=>({pressed:false}));
      Object.defineProperty(navigator,'getGamepads',{value:()=>[{buttons}]});
    }
    const {buttons}=navigator.getGamepads()[0];
    const poll=()=>__app.ui.banners.pollPad(true);
    poll();
    for (const key of keys) {
      buttons[key].pressed=true; poll();
      poll(); // held buttons must not repeat
      buttons[key].pressed=false; poll();
    }
  },keys);
  await pad(14,14,0);
  assert.deepEqual(await orders(),[0,2,1]);
  // Prime the live cache before an upgrade is unlocked. Panning away
  // should never put the recenter button on top of the upgrade picker.
  const checkUpgradeClearance=async () => {
    const gap=await page.evaluate(()=>{
      const panel=document.querySelector('#upgradepanel');
      return panel.getBoundingClientRect().top - (innerHeight-__app._hudInsets().bottom);
    });
    assert.ok(gap>=18, 'The off-screen hero button overlaps upgrades by '+(18-gap)+'px');
  };
  await page.evaluate(()=>__app._hudInsets());
  const capture=await page.evaluate(()=>{
    const a=__app,g=a.game;
    for (let i=0;i<720 && !g.over && (g.conquest.sites[1].owner!==0 || !g.hero.skillPoints);i++) g.update(1/30);
    a._consumeEvents();
    a.ui.update(g,0,{canOrder:true,canClaim:true});
    return [g.conquest.sites[1].owner,g.hero.level];
  });
  assert.deepEqual(capture,[0,2]);
  await checkUpgradeClearance();
  const head=page.locator('.uphead');
  assert.match(await head.innerText(),/U.*Pad X/i);
  const captureState = await page.evaluate(()=>{
    const a=__app,g=a.game;
    a.ui.update(g,0,{canOrder:false,canClaim:false});
    const readOnly=!!document.querySelector('#upgradepanel:not(.hidden)');
    a.ui.update(g,0,{canOrder:true,canClaim:true});
    return readOnly;
  });
  assert.equal(captureState,false,'no upgrade prompt while watching');
  const selected=()=>page.evaluate(()=>[...document.querySelectorAll('.upbtn:enabled')].indexOf(document.activeElement));
  if (method==='pad') {
    await pad(2);
    await checkUpgradeClearance();
    assert.equal(await selected(),0);
    await pad(3); // Y still opens calls
    assert.equal(await head.getAttribute('aria-expanded'),'false');
    assert.equal(await page.locator('#ask-ally').getAttribute('aria-pressed'),'true');
    await pad(1,2,1);
    assert.equal(await head.getAttribute('aria-expanded'),'false');
    assert.equal(await page.locator('#ask-ally').getAttribute('aria-pressed'),'false');
    await pad(2,15);
    assert.equal(await selected(),1);
    assert.ok(await page.locator('.upbtn:focus').evaluate(b=>getComputedStyle(b).outlineStyle!=='none'));
    await pad(0);
  } else if (method==='keyboard') {
    // Train the home camp from natural income so both native dialogs
    // are available while this hero still has an unspent point.
    await page.evaluate(()=>{
      const a=__app,g=a.game;
      const camp=g.plots.find(p=>p.ownerSeat===0 && p.kind==='camp_militia');
      const advanceUntil=ready=>{
        for (let i=0;i<4800 && !g.over && (!ready() || g.hero.dead);i++) g.update(1/30);
        if (!ready() || g.over || g.hero.dead) throw Error('Could not prepare war orders');
        a._consumeEvents();
        a.ui.update(g,0,{canOrder:true,canClaim:true});
      };
      advanceUntil(()=>g.goldFor(0)>=g.plotOffers(camp)[0]?.cost);
      document.querySelector('.camp-order button').click();
      advanceUntil(()=>camp.tier>=2 && !camp.work);
    });
    for (const [opener,dialog] of [['.field-score button','#field-scoreboard'],['.camp-order button','#war-orders']]) {
      await page.evaluate(selector=>document.querySelector(selector).click(),opener);
      await page.waitForSelector(dialog+'[open]');
      await page.keyboard.press('u');
      await pad(2,3,15);
      assert.equal(await head.getAttribute('aria-expanded'),'false');
      assert.equal(await page.locator('#ask-ally').getAttribute('aria-pressed'),'false');
      assert.ok(await page.locator(dialog+'[open]').isVisible());
      // A confirms the focused dialog button. Scores has only Close and
      // War orders may have a purchase selected after moving right.
      if (dialog === '#field-scoreboard') {
        assert.ok(await page.locator(dialog+' header button:focus').isVisible());
        await pad(0);
      } else {
        await pad(1);
      }
      assert.ok(await page.locator(dialog).isHidden());
      assert.deepEqual(await orders(),[0,2,1], 'dialog controls never issue a post order');
    }
    await page.mouse.click(590,340);
    await page.waitForFunction(()=>document.pointerLockElement===__app.canvas);
    await page.keyboard.press('u');
    assert.equal(await selected(),0);
    await page.keyboard.press('Escape');
    assert.equal(await head.getAttribute('aria-expanded'),'false');
    assert.equal(await page.evaluate(()=>!!__app.paused),false);
    await head.focus();
    await page.keyboard.press('Enter');
    assert.equal(await selected(),0);
    await page.keyboard.press('ArrowRight');
    assert.equal(await selected(),1);
    await page.keyboard.press('Enter');
  } else {
    await click(head);
    await click(page.locator('.upbtn:enabled').nth(1));
  }
  assert.deepEqual(await page.evaluate(()=>{
    const g=__app.game;
    const upgrades=g.inputLog.filter(([,c])=>c.t==='heroUpgrade');
    return [upgrades.length,g.hero.skillPoints,g.hero.upgrades[upgrades[0]?.[1].key]];
  }),[1,0,1]);
  assert.equal(await page.evaluate(()=>document.pointerLockElement===__app.canvas),true);
  assert.deepEqual(await orders(),[0,2,1]);
  assert.deepEqual(errors,[]);
  console.log('Locked mouse, Enter and simulated d-pad/A targeted three posts. North captured. Upgrade confirmed via',method);
  await page.close();
}
