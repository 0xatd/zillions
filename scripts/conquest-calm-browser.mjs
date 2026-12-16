// A guided player can inspect the full deck without starting the clock or
// changing the commands available in their next, unguided match.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const errors = [], out = process.env.QA_OUTPUT;
try {
  if (out) await mkdir(out,{recursive:true});
  const page = await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(60000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r => new URL(r.request().url()).origin === server.url ? r.continue() : r.abort());
  await page.goto(server.url+'/?play=battles&quality=low&assetBase=',{waitUntil:'domcontentloaded'});
  await page.selectOption('#a-hero','sniper');
  await page.evaluate(()=>{ __app._forcedSeed = 13800; });
  await page.click('#a-guided');
  const toggle = page.locator('#hud-detail-toggle');
  await toggle.waitFor();
  await page.waitForFunction(()=>__app.ui.guide?.waiting && !__app._startLock && !__app._loadingZoom);
  const check = async (width,expanded,stage='') => {
    assert.equal(await toggle.getAttribute('aria-expanded'),String(expanded));
    const problems = await page.evaluate(full => {
      const bad = [], box = id=>document.querySelector(id).getBoundingClientRect();
      if (box('#topbar').bottom > box('#banners').top) bad.push('overlapping controls');
      for (const id of ['#a-face','#hud-vitals','#hero-roll','#camera-lock','#hud-detail-toggle','#b-menu','#outposts']) {
        if (!box(id).width) bad.push(id+' hidden');
      }
      if (document.querySelectorAll('.spell-tile').length !== 4) bad.push('missing spells');
      if (!!box('.field-score').width !== full || !!box('#r-gold').width !== full) bad.push('wrong details');
      if (full !== !!(box('#command-orders').width || box('.army-small').width)) bad.push('army controls');
      for (const btn of document.querySelectorAll('#topbar button,#command-deck button,#banners button,#guided-start button')) {
        const b = btn.getBoundingClientRect();
        if (!b.width || !b.height) continue;
        if (b.left<0 || b.right>innerWidth || b.top<0 || b.bottom>innerHeight ||
            !btn.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))) bad.push(btn.id || btn.className);
      }
      return bad;
    }, expanded);
    assert.deepEqual(problems,[], 'HUD at '+width+'px, expanded='+expanded);
    if (out) await page.screenshot({path:out+'/'+(stage || (expanded?'full':'guided'))+'-'+width+'.jpg'});
  };
  for (const [width,height] of [[1440,900],[1024,700],[390,844],[320,568],[568,320],[1366,768]]) {
    await page.setViewportSize({width,height});
    await check(width,false);
    await toggle.tap();
    await check(width,true);
    await toggle.tap();
  }
  await toggle.press('Enter');
  await page.tap('.field-score button:first-of-type');
  assert.equal(await page.locator('#field-scoreboard[open] .conquest-player').count(),4);
  await page.keyboard.press('Escape');
  await toggle.press('Space');
  assert.deepEqual(await page.evaluate(()=>[__app.game.steps,__app.game.inputLog.length]),[0,0]);
  await page.tap('#guided-start .march');
  await page.waitForFunction(()=>__app.game.steps > 3);
  await check(1366,false,'march');
  await page.tap('#b-pause');
  assert.ok(await page.locator('#pause-veil').isVisible());
  await page.tap('#b-pause');
  assert.ok(await page.locator('#pause-veil').isHidden());
  // Advance the actual opening to its first capture. Leave the hero,
  // choices, point balance and command log entirely simulation-owned.
  await page.evaluate(()=>{
    const a=__app, g=a.game;
    while (g.steps < 900 && g.conquest.sites[2].owner !== 0) g.update(1/30);
    a._consumeEvents();
    a.ui.update(g,0,{canOrder:true,canClaim:true});
  });
  const direct = page.locator('#upgradepanel .direct-upgrade');
  assert.match(await direct.innerText(),/Upgrade Thorn Rain\s+Damage 30 → 45/);
  assert.equal(await page.locator('#hud-posts').innerText(),'Posts held 1/3');
  for (const [width,height] of [[1366,768],[320,568],[568,320]]) {
    await page.setViewportSize({width,height});
    await check(width,false,'upgrade');
    await page.keyboard.press('u');
    await check(width,false,'picker');
    assert.equal(await page.locator('.uprow:not(.hidden) .upbtn:enabled').count(),1);
    await page.keyboard.press('Escape');
  }
  const purchases = () => page.evaluate(()=>__app.game.inputLog.filter(([,c])=>c.t==='heroUpgrade').length);
  assert.equal(await purchases(),0);
  await direct.tap();
  await page.waitForFunction(()=>__app.game.hero.skillPoints === 0);
  assert.equal(await purchases(),1);
  await page.setViewportSize({width:1366,height:768});
  await page.tap('#b-menu');
  await page.tap('#p-quit');
  await page.click('#a-conquest');
  await page.waitForFunction(()=>__app.game?.steps > 2 && !__app._loadingZoom);
  assert.ok(await toggle.isHidden());
  assert.ok(await page.locator('#command-orders').isVisible());
  assert.ok(await page.locator('.field-score').isVisible());
  assert.deepEqual(errors,[]);
  console.log('Guided and full controls, scores, pause, first upgrade and unguided match passed');
} finally {
  await browser.close();
  await server.close();
}
