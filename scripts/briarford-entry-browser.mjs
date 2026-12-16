// Exercise the actual title, username form, restart and rematch locally.
// Replace only the account service response. No provider or real player is contacted.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport:{width:1366,height:768}, reducedMotion:'reduce' });
  page.setDefaultTimeout(75000);
  page.on('pageerror',e => errors.push(e.message));
  await page.route('**/*',route => new URL(route.request().url()).origin === server.url ? route.continue() : route.abort());
  const title = page.locator('#a-guided');
  const account = page.locator('#account-card');
  const brief = page.locator('#guided-start');
  const click = id => page.locator(id).click();
  const entry = async () => {
    await page.goto(server.url+'/?quality=low&assetBase=', { waitUntil:'domcontentloaded' });
    await click('#a-battles');
    await title.waitFor();
    await page.waitForFunction(()=>__app.authStatus.ready);
    assert.equal(await page.locator('#screen-account .is-focus').getAttribute('id'),'a-guided');
    assert.equal(await page.locator('#a-path li').count(),3);
    assert.ok(await account.isHidden());
  };
  await entry();
  const fits = async ids => {
    for (const id of ids) assert.ok(await page.locator(id).evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.width && r.height && r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight
        && el.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2));
    }), id+' at '+JSON.stringify(page.viewportSize()));
  };
  await page.evaluate(()=>__app.ui.setAccount({ enabled:true, ready:true, signedIn:false }));
  await click('#nav-account');
  for (const [width,height] of [[320,568],[568,320],[1366,768]]) {
    await page.setViewportSize({width,height});
    await fits(['#account-close','#a-google','#a-email','#a-email-submit']);
  }
  // A successful claim should reveal the primary action without a second Close.
  await page.evaluate(() => {
    const ui = __app.ui;
    const state = { enabled:true, ready:true, signedIn:true };
    ui.cb.onUsername = username => ui.setAccount({ ...state, username });
    ui.setAccount({ ...state, needsUsername:true, error:'That name is already in use.' });
  });
  await page.setViewportSize({width:568,height:320});
  assert.equal(await page.textContent('#account-note'),'That name is already in use.');
  await fits(['#account-close','#account-note','#a-username','#a-username-form button']);
  await page.fill('#a-username','test_ranger_123456');
  await page.keyboard.press('Enter');
  await account.waitFor({state:'hidden'});
  assert.match(await page.innerText('#account-status'), /@test_ranger/);
  await click('#nav-account');
  await page.evaluate(()=>__app.ui.setAccount({ enabled:true, ready:true, signedIn:true, username:'test_ranger_123456' }));
  assert.ok(await account.isVisible(), 'profile refresh respects a manually opened panel');
  await page.setViewportSize({width:320,height:568});
  await fits(['#account-close','#m-logout']);
  assert.ok(await account.evaluate(el=>el.scrollWidth <= el.clientWidth));
  await page.setViewportSize({width:1366,height:768});
  await click('#account-close');
  await entry();
  await page.evaluate(()=>__app.ui.setAccount({ enabled:true, ready:true, signedIn:true, username:'test_ranger_123456' }));
  assert.ok(await account.isHidden());
  await page.keyboard.press('Enter');
  const ready = async () => {
    await brief.waitFor();
    await page.waitForFunction(()=>!__app._startLock && !__app._loadingZoom && !__app._preparingBattlefield);
    assert.ok(await page.isVisible('#ui.learning-conquest #hud-detail-toggle[aria-expanded=false]'));
    assert.deepEqual(await page.evaluate(()=>[__app.game.steps,__app.game.diffKey,__app.ui.guide?.waiting]), [0,'casual',true]);
  };
  await ready();
  await page.setViewportSize({width:568,height:320});
  const clear = await page.evaluate(()=>{
    const ui = document.querySelector('#ui');
    ui.classList.add('largeText');
    const box = sel=>ui.querySelector(sel).getBoundingClientRect();
    const clear = box('#banners > div').bottom <= box('#guided-start header').top;
    ui.classList.remove('largeText');
    return clear;
  });
  assert.ok(clear, 'large type clears the opening instructions');
  await page.setViewportSize({width:1366,height:768});
  await click('#guided-start .march');
  await page.locator('#banners .march-step').waitFor();
  await click('#hud-detail-toggle');
  await click('#b-menu');
  await click('#p-restart');
  await click('#room-confirm-leave');
  await ready();
  await click('#guided-start .skip');
  await page.waitForFunction(()=>__app.game.steps>1);
  // End the local fixture early to inspect both result actions.
  const finish = async () => {
    await page.evaluate(()=>{ __app.game._gameOver(false); __app._consumeEvents(); });
    await page.locator('#b-siege-rematch').waitFor();
    assert.match(await page.innerText('#b-siege-rematch'), /guided again/);
    assert.match(await page.innerText('#b-new-rivals'), /without guide/);
  };
  await finish();
  await click('#b-siege-rematch');
  await ready();
  await click('#guided-start .march');
  await page.waitForFunction(()=>__app.game.steps>1);
  await finish();
  await click('#b-new-rivals');
  await page.waitForFunction(()=>__app.game?.conquest && !__app.game.over && __app.game.steps>2 && !__app._startLock);
  assert.ok(await brief.isHidden());
  assert.ok(await page.isHidden('#hud-detail-toggle'));
  assert.ok(await page.isHidden('.march-step'));
  assert.equal(await page.locator('.learning-conquest').count(),0);
  await click('#b-menu');
  await click('#p-quit');
  await title.waitFor();
  await page.selectOption('#a-difficulty','brutal');
  await click('#a-conquest');
  await page.waitForFunction(()=>__app.game?.steps>2 && !__app._startLock && !__app._loadingZoom);
  await click('#b-menu');
  const match = await page.evaluateHandle(()=>__app.game);
  const tick = await page.evaluate(()=>__app.game.steps);
  assert.equal(await page.textContent('#p-guide'),'Resume with guide');
  await click('#p-guide');
  await page.locator('#banners .march-step').waitFor();
  assert.ok(await brief.isHidden());
  assert.ok(await page.evaluate(([g,t])=>g===__app.game && g.steps>=t && g.diffKey==='brutal',[match,tick]));
  await click('#b-menu');
  assert.equal(await page.textContent('#p-guide'),'Resume without guide');
  await click('#p-guide');
  await page.locator('.march-step').waitFor({ state:'hidden' });
  assert.ok(await page.evaluate(g=>g===__app.game && !__app.ui.guide && g.diffKey==='brutal',match));
  await click('#b-menu');
  await click('#p-quit');
  await title.waitFor();
  assert.deepEqual(errors, []);
  console.log('Username claim, returning player, guided launch, restart, replaying with and without guidance, and exit passed.');
} catch (error) {
  console.error((await browser.contexts()[0].pages()[0]?.locator('body').innerText())?.slice(0,500), errors.slice(0,3));
  throw error;
} finally {
  await browser.close();
  await server.close();
}
