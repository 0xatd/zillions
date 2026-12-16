import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { replayPageHtml } from '../api/replay-page.js';

const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const out = process.env.QA_OUTPUT;
const page = await browser.newPage({ viewport: { width:390, height:844 }, hasTouch:true, reducedMotion:'reduce' });
page.setDefaultTimeout(45000);
const shot = async name => { if (out) await page.screenshot({ path: out + '/' + name + '.png' }); };
const tap = id => page.locator(id).tap();
const errors = [], posts = [];
let recording;
try {
  if (out) await mkdir(out, { recursive: true });
  page.on('pageerror', error => { errors.push(error.message); console.error(error); });
  await page.addInitScript(() => {
    window.ZILLIONS_ASSET_BASE = location.origin;
    localStorage.setItem('zillions_graphics_quality','low');
  });
  const id = 'A2345678';
  await page.route('**/*', route => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === 'POST') { posts.push(url.pathname); return route.abort(); }
    if (url.origin !== server.url) return route.abort();
    if (url.pathname === '/r/' + id) return route.fulfill({ contentType:'text/html', body:replayPageHtml({ replayId:id }) });
    if (url.pathname === '/api/replay' && url.searchParams.get('id') === id)
      return route.fulfill({ json:{ ok:true, replay:recording } });
    return route.continue();
  });
  const ready = () => page.waitForFunction(() => __app.game?.mode === 'daily' && !__app.replay
    && !__app._preparingBattlefield && !__app._loadingZoom && !__app.game.over);
  const finish = async () => {
    // Exercise an actual loss at the unclaimed town timeout, without
    // synthetic scores, commands or a visit to a live leaderboard.
    const result = await page.evaluate(async () => {
      const { dailyScore } = await import('/src/daily.js');
      const { buildShareReplay } = await import('/src/share-replay.js');
      const game = __app.game;
      for (let i = 0; i < 25000 && !game.over; i++) game.update(1/30);
      if (!game.dailyResult) throw Error('daily failed to finish');
      __app._consumeEvents();
      return { replay:buildShareReplay(game), score:dailyScore(game.dailyResult) };
    });
    await page.locator('#screen-results').waitFor();
    assert.match(await page.locator('#screen-results').innerText(), new RegExp('Score ' + result.score + '\\b'));
    return result;
  };
  await page.goto(server.url + '/?play=battles&assetBase=&quality=low', { waitUntil:'domcontentloaded' });
  await tap('#a-play');
  await tap('[data-filter="labyrinth"]');
  await tap('#cu-join');
  await page.waitForFunction(() => __app.game?.mode === 'labyrinth' && __app._soloSession
    && !__app._preparingBattlefield && !__app._loadingZoom);
  await tap('#b-menu');
  await tap('#p-quit');
  await page.locator('#cu-continue').waitFor();
  const save = await page.evaluate(() => localStorage.getItem('zillions:solo:labyrinth-9001'));
  assert.ok(save);
  await tap('#cu-back');
  await tap('#a-daily');
  await shot('brief');
  assert.ok(await page.locator('#screen-daily .setuphead').evaluate(el =>
    el.getBoundingClientRect().top > document.querySelector('#social-entry').getBoundingClientRect().bottom));
  await tap('#daily-play');
  await ready();
  assert.ok(await page.evaluate(() => !__app._customBattle && !__app._match.ticket && !__app._soloSession));
  const result = await finish();
  recording = result.replay;
  const guestReplay = await page.evaluate(() => __app._dailyReplay);
  assert.ok(recording);
  await shot('local-end');
  assert.match(await page.locator('#daily-status').innerText(), /local|device/i);
  assert.equal(await page.locator('#b-daily-save, #b-daily-email').count(), 0);
  assert.ok(await page.evaluate(() => !localStorage.getItem('zillions_pending_daily')));
  await tap('#b-restart');
  await tap('#a-daily');
  // Stand in for a public row with this actual local run. The viewer
  // consumes the same replay HTML and GET payload as a shared link.
  await page.evaluate(({ id, score }) => __app.ui.showDaily({ ...__app._dailyChallenge,
    levelName: 'Daily Siege', canSubmit:true }, {
    board:[{ rank:1, name:'local_test', waves:0, score, replayId:id }],
  }), { id, score:result.score });
  await page.locator('.daily-guest').waitFor();
  await shot('watch-link');
  await tap('#daily-board a');
  await page.locator('#replay-seed').waitFor();
  await page.locator('#replay-scrub').evaluate(slider => {
    slider.value = slider.max;
    slider.dispatchEvent(new Event('input', { bubbles:true }));
    slider.dispatchEvent(new Event('change', { bubbles:true }));
  });
  await page.waitForFunction(() => __app.replay?.checked);
  assert.ok(await page.evaluate(() => __app.replay.hashOk));
  await shot('watched');
  await tap('#replay-seed');
  await ready();
  assert.ok(await page.evaluate(seed => __app._seedRun && __app.game.rngSeed === seed, recording.seed));
  assert.equal((await finish()).score, result.score);
  assert.equal(await page.locator('#b-daily-save, #b-daily-email, #daily-status').count(), 0);
  assert.match(await page.locator('#screen-results').innerText(), /Practice score only/);
  await shot('seed-end');
  await tap('#b-restart');
  await page.locator('#a-conquest').waitFor();
  assert.equal(new URL(page.url()).pathname, '/');
  assert.ok(await page.evaluate(() => !localStorage.getItem('zillions_pending_daily')));
  await page.reload({ waitUntil:'domcontentloaded' });
  await page.locator('#a-conquest').waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('zillions:solo:labyrinth-9001')), save);
  // Simulate an eligible guest returning to a saved run. Never contact
  // an identity provider. A tap should move the exact recording into
  // the existing sign-in outbox, without making any identity or score POST.
  await page.evaluate(({ guestReplay, score }) => {
    __app.auth.enabled = true;
    __app._signIn = () => { window.requestedSignIn = true; };
    __app._stashDaily(guestReplay, score, 'zillions_pending_daily_guest');
  }, { guestReplay, score:result.score });
  await tap('#a-daily');
  await page.locator('#daily-submit-guest').waitFor();
  assert.match(await page.locator('.daily-guest').innerText(), new RegExp('Guest score ' + result.score));
  await shot('guest-return');
  assert.ok(await page.evaluate(() => !window.requestedSignIn && !localStorage.getItem('zillions_pending_daily')));
  await tap('#daily-submit-guest');
  assert.ok(await page.evaluate(() => window.requestedSignIn && !localStorage.getItem('zillions_pending_daily_guest')));
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('zillions_pending_daily')).replay), guestReplay);
  assert.deepEqual(errors, []);
  assert.deepEqual(posts, []);
  console.log('Custom → Daily Siege → score → Watch → Play this seed → same score, no posts.');
} catch (error) {
  console.error(error);
  await shot('error');
  throw error;
} finally { await browser.close(); await server.close(); }
