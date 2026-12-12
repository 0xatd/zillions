import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { startReviewServer } from './playability-static-server.mjs';
import { CASTLE_FLAGSHIP_ID } from '../src/config.js';

const server = await startReviewServer();
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const out = process.env.QA_OUTPUT;
  if (out) await mkdir(out, {recursive:true});
  for (const coop of [false,true]) {
    const page = await browser.newPage({viewport:coop ? {width:390,height:844} : {width:1280,height:720},
      hasTouch:coop,isMobile:coop,reducedMotion:'reduce'});
    const act = selector => page.locator(selector)[coop?'tap':'click']();
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    page.setDefaultTimeout(100000);
    const shot = async label => {
      if (out) await page.screenshot({path:out+'/'+label+(coop?'-phone':'')+'.jpg'});
    };
    await page.goto(server.url+'/?quality=low&assetBase=',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#a-bots');
    await shot('title');
    await act('#a-bots');
    await page.waitForSelector('#castle-mode');
    assert.equal(await page.locator('[data-computer-hero]').count(),3);
    const teams = () => page.locator('[data-host-team]').evaluateAll(els => els.map(el=>Number(el.value)));
    assert.deepEqual(await teams(),[0,0,1,1]);
    await shot('teams');
    await page.selectOption('[data-host-team="4"]','0');
    await page.selectOption('[data-computer-diff="3"]','brutal');
    await page.selectOption('#castle-mode','campaign');
    assert.equal(await page.locator('[data-host-team]').count(),0);
    await page.selectOption('#castle-mode','battle-or-ally');
    assert.deepEqual(await teams(),[0,0,1,0]);
    if (coop) await page.selectOption('#castle-mode','campaign');
    await shot('configured');
    await act('#s-start');
    await page.waitForFunction(()=>__app.game?.castleBotsV2 && !__app._startLock && !__app._loadingZoom && !__app.missionIntro);
    const result = await page.evaluate(()=>{
      const g=__app.game;
      return [g.levelId,g.mode,g.computerSeats,g.castleRelations?.sides??null,g.heroes.length,g.nests.filter(n=>!n.offMap).length];
    });
    console.log('Started',result);
    assert.deepEqual(result,[CASTLE_FLAGSHIP_ID,coop?'campaign':'battle-or-ally',
      {1:'normal',2:'brutal',3:'normal'},coop?null:[0,0,1,0],4,12]);
    const layout = await page.evaluate(() => {
      const box = selector => document.querySelector(selector)?.getBoundingClientRect();
      const map = box('#minimap-wrap'), card = box('#site-capture');
      const overlaps = (a, b) => !!(a?.height && b?.height && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
      return {
        mapBlocked: ['#topbar', '#site-capture', '#toasts'].some(id => overlaps(box(id), map)),
        ordersBlocked: overlaps(card, box('#field-orders')),
        buttonHeight: box('#site-capture button').height,
        clipped: [...document.querySelectorAll('.hud-ability-name')].filter(el => el.scrollHeight > el.clientHeight + 1).map(el => el.textContent),
        timedTutorial: !!__app._tut,
      };
    });
    assert.equal(layout.mapBlocked, false);
    assert.equal(layout.ordersBlocked, false);
    assert.equal(layout.timedTutorial, false);
    if (coop) assert.ok(layout.buttonHeight >= 44);
    else assert.deepEqual(layout.clipped, []);
    await shot('start');
    await act('#site-capture button');
    await page.waitForFunction(() => __app.game.heroes[0].orderKind === 'move' || __app.game.captureStatus(0));
    const sites = await page.evaluate(() => {
      const g = __app.game;
      for (let i=0; i<900 && !g.over && g.commanderBases.some((_,p)=>!g.hqFor(p)); i++) g.update(1/30);
      return g.commanderBases.map((b,p)=>g.hqFor(p) ? b.site : null);
    });
    console.log('Keeps',sites);
    assert.ok(!sites.includes(null) && new Set(sites).size === 4);
    if (coop) {
      const toggle = page.locator('#field-orders .field-toggle');
      await toggle.waitFor();
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
      await toggle.tap();
      await page.waitForSelector('#field-orders.expanded');
      assert.equal(await page.locator('#site-capture').isVisible(), false);
      assert.equal(await page.locator('#social-entry').isVisible(), false);
      await toggle.tap();
      await page.waitForSelector('#site-capture button');
      assert.equal(await page.locator('#social-entry').isVisible(), true);
    }
    await shot('founded');
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
