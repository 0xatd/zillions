import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const out = process.env.QA_OUTPUT;
  if (out) await mkdir(out, { recursive: true });
  const errors = [];
  const page = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(90000);
  page.on('pageerror', error => { errors.push(error.message); console.error(error); });
  await page.route('**/*', route => new URL(route.request().url()).origin === server.url
    ? route.continue() : route.abort());
  const tap = selector => page.locator(selector).tap();
  const shot = async name => { if (out) await page.screenshot({ path: out + '/' + name + '.png' }); };
  const ready = level => page.waitForFunction(level => __app.game?.levelId === level
    && !__app.game.over && !__app._startLock && !__app._preparingBattlefield, level);
  const finish = async (won, threat) => {
    await page.evaluate(([win, tier]) => {
      // Exercise the real result, record and navigation paths without an hours-long wave simulation.
      const app = window.__app;
      if (tier) app.game.threatLevel = tier;
      app.game._gameOver(win);
      app._consumeEvents();
    }, [won, threat]);
    await page.locator('#screen-results').waitFor();
  };
  await page.goto(server.url + '/?assetBase=&quality=low', { waitUntil: 'domcontentloaded' });
  await tap('#a-play');
  for (const [width, height] of [[1366,768], [844,390], [390,844], [320,568]]) {
    await page.setViewportSize({ width, height });
    await tap('[data-filter="all"]');
    assert.equal(await page.locator('.custom-map-row').count(), 13);
    await page.locator('.custom-map-row').first().tap();
    await shot('maps-' + width);
    assert.ok(await page.locator('#screen-custom').evaluate(e => e.scrollWidth <= e.clientWidth + 1), 'overflow ' + width);
    for (const [route, count] of [['campaign',5], ['iron-rain',1], ['outposts',1], ['labyrinth',3], ['survival',3]]) {
      await tap('[data-filter="' + route + '"]');
      assert.equal(await page.locator('.custom-map-row').count(), count);
      assert.equal(await page.locator('.custom-map-row.selected').count(), 1);
    }
  }
  console.log('All collections accessible at four viewport sizes.');
  await page.setViewportSize({ width: 390, height: 844 });
  await tap('#cu-rooms-view');
  await page.locator('#cu-bots').waitFor();
  await shot('rooms');
  await tap('#cu-bots');
  await page.locator('#castle-mode').waitFor();
  await tap('#s-back');
  await tap('#cu-maps-view');
  await tap('[data-filter="labyrinth"]');
  await shot('trials');
  await tap('#cu-join');
  await ready(9001);
  await page.waitForFunction(() => document.querySelector('#r-front').textContent.includes('0/4'));
  await shot('trial-hud');
  await tap('#b-menu');
  assert.match(await page.locator('#p-note').innerText(), /this device/);
  const before = await page.evaluate(() => [__app.game.rngSeed, __app.game.heroKeys[0], __app.game.steps]);
  await tap('#p-quit');
  await page.locator('#cu-continue').waitFor();
  await shot('continue');
  assert.ok(await page.evaluate(() => !!localStorage.getItem('zillions:solo:labyrinth-9001') && !localStorage.getItem('zillions_save')));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#a-play').waitFor();
  if (await page.locator('#a-continue').count()) await tap('#a-continue');
  else { await tap('#a-play'); await tap('#cu-continue'); }
  await ready(9001);
  assert.ok(await page.evaluate(([seed, hero, steps]) => __app.game.rngSeed === seed
    && __app.game.heroKeys[0] === hero && __app.game.steps >= steps && __app._customBattle
    && !__app._match.ticket && __app._soloSession && !__app._coach, before));
  await finish(true);
  await shot('trial-end');
  assert.ok(await page.evaluate(() => !localStorage.getItem('zillions:solo:labyrinth-9001')));
  await tap('#b-next-scenario');
  await ready(9002);
  await finish(false);
  await tap('#b-restart');
  assert.match(await page.locator('#cu-detail-copy').innerText(), /Drowned Vault/);
  console.log('Trial HUD, quit, reload, continue, next, results and Back passed.');
  await page.setViewportSize({ width: 1366, height: 768 });
  await tap('[data-filter="survival"]');
  await page.locator('.custom-map-row').nth(1).tap();
  await tap('#cu-join');
  await ready(1000006);
  assert.ok(await page.evaluate(() => !__app._coach && !__app._tut));
  await finish(false, 4);
  assert.match(await page.locator('#screen-results').innerText(), /Solo best.*Threat 4/);
  await shot('survival-end');
  await tap('#b-restart');
  assert.match(await page.locator('#cu-record').innerText(), /Best threat 4/);
  await tap('[data-filter="outposts"]');
  await tap('#cu-join');
  await ready(1000004);
  await page.waitForFunction(() => document.querySelector('#r-front').textContent.includes('East Outpost'));
  await finish(true);
  assert.match(await page.locator('#screen-results').innerText(), /destroyed the East Outpost/);
  assert.deepEqual(errors, []);
  console.log('Prebuilt survival, stored record, outpost HUD and outcome passed.');
} finally { await browser.close(); await server.close(); }
