// Real launches, saves, retries, reloads and navigation. Only the battle
// outcomes are staged so this check doesn't depend on hours of waves.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { captureLocalFailure } from './capture-local-failure.mjs';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror', error => { errors.push(error); console.error(error); });
  await page.route('**/*', r => new URL(r.request().url()).origin === server.url ? r.continue() : r.abort());
  const tap = selector => page.locator(selector).tap();
  const text = selector => page.locator(selector).innerText();
  const shot = async name => {
    if (process.env.QA_OUTPUT) await page.screenshot({ path: process.env.QA_OUTPUT + '/' + name + '.png' });
  };
  const reachable = async selector => {
    await page.waitForFunction(selector => {
      const el = document.querySelector(selector);
      const box = el?.getBoundingClientRect();
      return box?.width && el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    }, selector, { timeout:10000 });
  };
  const ready = id => page.waitForFunction(id => __app.game?.levelId === id && !__app.game.over
    && !__app._startLock && !__app._preparingBattlefield && __app._soloSession, id);
  const session = () => page.evaluate(() => {
    const { levelId, mode, diffKey, heroSetups, culture } = __app.game;
    return { levelId, mode, diffKey, heroSetups, culture, local: !__app.netMode && !__app._match.ticket && !__app._seedRun };
  });
  const third = () => page.evaluate(() => localStorage.getItem('zillions:solo:labyrinth-9003'));
  const finish = async won => {
    await page.evaluate(won => { __app.game._gameOver(won); __app._consumeEvents(); }, won);
    await page.locator('#screen-results').waitFor();
  };
  const fits = async selector => assert.ok(await page.locator(selector).evaluate(el =>
    el.scrollWidth <= el.clientWidth + 1), 'horizontal overflow in ' + selector);

  await page.goto(server.url + '/?play=battles&assetBase=&quality=low', { waitUntil: 'domcontentloaded' });
  await page.selectOption('#a-hero', 'john');
  await tap('#a-play');
  await tap('[data-filter="labyrinth"]');
  await page.locator('.custom-map-row').nth(2).tap();
  await tap('#cu-join');
  await ready(9003);
  await tap('#b-menu');
  await tap('#p-help');
  assert.match(await text('#screen-help'), /Trials[\s\S]*four chambers[\s\S]*room name[\s\S]*blessing/);
  assert.doesNotMatch(await text('#screen-help'), /Keep|camp troops|hives|War orders/);
  await fits('#screen-help');
  await reachable('#h-back');
  await shot('trial-help');
  await tap('#h-back');
  await tap('#p-quit');
  await page.locator('#cu-continue').waitFor();
  assert.match(await text('#cu-detail .trial-practice'), /John.*Last Call/);
  const original = await third();
  assert.ok(original);
  // Saved rows near the end of All must remain in their own scrolling list.
  // The title and Continue need to stay above the longer map description.
  await page.setViewportSize({width:920, height:560});
  await tap('[data-filter="all"]');
  await reachable('#cu-list .selected');
  await reachable('#cu-detail-copy h2');
  await reachable('#cu-continue');
  assert.match(await text('#cu-list .selected'), /Sunless Crown/);
  await shot('saved-all');
  await page.setViewportSize({width:390, height:844});
  await reachable('#cu-list .selected');
  await tap('[data-filter="labyrinth"]');
  await page.locator('.custom-map-row').first().tap();
  await tap('#cu-pick-diff summary');
  await tap('#play-diff [data-diff="brutal"]');
  await tap('#cu-pick-diff summary');
  await tap('#cu-pick-hero summary');
  await page.locator('#play-heroes [data-key="tiger"]').press('Enter');
  assert.match(await text('#cu-detail .trial-practice'), /Tiger.*Dread Well.*Stillpoint/);
  await tap('#cu-pick-hero summary');
  await tap('#cu-join');
  await ready(9001);
  const first = await session();
  assert.equal(first.heroSetups[0].k, 'tiger');
  assert.equal(first.diffKey, 'brutal');
  assert.ok(first.local);
  await finish(false);
  assert.match(await text('#screen-results .solo-route'), /Dungeon trials · 0\/3 cleared/);
  assert.match(await text('.solo-actions .primary'), /Retry/);
  assert.match(await text('#screen-results .trial-practice'), /Tiger.*Dread Well.*Stillpoint/);
  assert.match(await text('#b-next-scenario'), /Skip to Drowned Vault/);
  assert.match(await text('#screen-results h1 + .tagline'), /Clear 4 chambers, then defeat The Butcher Below/);
  assert.match(await text('#screen-results .result-summary'), /Deaths/);
  assert.doesNotMatch(await text('#screen-results .reviewcause'), /out of lives/);
  await fits('.solo-actions');
  await shot('loss');
  await tap('#b-solo-retry');
  await ready(9001);
  assert.deepEqual(await session(), first, 'exact starting lineup and settings');
  assert.equal(await third(), original);
  await finish(true);
  assert.match(await text('#screen-results .solo-route'), /Dungeon trials · 1\/3 cleared/);
  assert.match(await text('.solo-actions .primary'), /Next · Drowned Vault/);
  await shot('victory');
  await tap('#b-restart');
  await page.locator('#cu-suggested').waitFor({timeout: 8000});
  await page.reload({ waitUntil: 'domcontentloaded' });
  await tap('#a-play');
  await page.locator('#cu-suggested').waitFor({timeout: 8000});
  assert.match(await text('#cu-detail .solo-route'), /Dungeon trials · 1\/3 cleared/);
  assert.match(await text('#cu-suggested'), /Drowned Vault/);
  assert.match(await text('#cu-record'), /2 solo runs/);
  assert.equal(await text('#cu-diff-name'), 'Brutal');
  assert.equal(await third(), original);
  for (const [width, height] of [[1366,768], [844,390], [390,844], [568,320], [320,568]]) {
    await page.setViewportSize({width,height});
    await page.locator('#cu-suggested').scrollIntoViewIfNeeded();
    await fits('#screen-custom');
    await fits('#cu-detail .solo-route');
    await shot('return-' + width);
  }
  await tap('#cu-suggested');
  assert.ok(await page.evaluate(() => !__app.game), 'a suggestion selects the map without launching it');
  assert.match(await text('.custom-map-row.selected'), /Drowned Vault/);
  await tap('#cu-join');
  await ready(9002);
  await finish(true);
  assert.match(await text('#b-next-scenario'), /View saved/);
  await tap('#b-next-scenario');
  await page.locator('#cu-continue').waitFor();
  assert.ok(await page.evaluate(() => !__app.game));
  assert.equal(await third(), original, 'unrelated saved game is byte-for-byte intact');
  assert.match(await text('#cu-detail .solo-route'), /Dungeon trials · 2\/3 cleared/);
  assert.match(await text('#cu-detail .trial-practice'), /John.*Last Call/);
  await tap('#cu-pick-hero summary');
  await tap('#play-heroes [data-key="turtle"]');
  await tap('#cu-pick-hero summary');
  assert.match(await text('#cu-hero-name'), /Turtle/);
  assert.match(await text('#cu-detail .trial-practice'), /John.*Last Call/);
  await shot('existing-save');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.selectOption('#a-difficulty', 'casual');
  await tap('#a-play');
  assert.equal(await text('#cu-diff-name'), 'Casual', 'an explicit title pick overrides the previous difficulty');
  assert.match(await text('#cu-detail .solo-route'), /Dungeon trials · 0\/3 cleared/);
  assert.equal(await page.locator('#cu-suggested').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Trial 1 loss, exact retry, victory, 1/3 after reload, Trial 2 suggestion and protected Trial 3 save passed.');
} catch (error) {
  await captureLocalFailure(browser);
  throw error;
} finally { await browser.close(); await server.close(); }
