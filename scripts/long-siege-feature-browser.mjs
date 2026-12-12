import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { relay } from './coop-test-relay.mjs';
import { startReviewServer } from './playability-static-server.mjs';
import { CASTLE_FLAGSHIP_ID } from '../src/config.js';

const site = await startReviewServer();
const mail = await relay();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const out = process.env.QA_OUTPUT;
  if (out) await mkdir(out, { recursive: true });
  const page = await browser.newPage({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(url => {
    window.ZILLIONS_ASSET_BASE = location.origin;
    window.__zillionsShareRelay = url;
  }, mail.url);
  await page.goto(site.url + '/?quality=low', { waitUntil: 'domcontentloaded' });
  const tap = selector => page.locator(selector).tap();
  await tap('#a-play');
  assert.equal(await page.locator('.custom-map-row.selected b').innerText(), 'Greenfall Marches');
  assert.match(await page.locator('#cu-feature').innerText(), /12 invasion fronts/);
  for (const [width, height] of [[1280, 720], [1024, 768], [844, 390], [761, 501], [568, 320], [320, 568], [375, 667], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(200);
    if (out) await page.screenshot({ path: out + '/maps-' + width + '.jpg', quality: 90 });
    assert.ok(await page.locator('#screen-custom .custom-head h1').evaluate(title =>
      title.scrollWidth <= title.clientWidth), 'title overlaps Settings at ' + width);
    for (const selector of ['#cu-siege', '#cu-siege-host', '#cu-rooms-view']) {
      const reachable = await page.locator(selector).evaluate(button => {
        const r = button.getBoundingClientRect();
        return r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth
          && button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
      assert.ok(reachable, selector + ' inaccessible at ' + width);
    }
  }
  assert.ok(await page.locator('#cu-stage').isVisible());
  await page.locator('#cu-search').fill('no such map');
  assert.ok(await page.locator('#cu-stage').isHidden(), 'no staging when search removed the selected map');
  await page.locator('#cu-search').fill('');
  await page.locator('.custom-map-row').first().tap();
  await tap('[data-filter="campaign"]');
  assert.ok(await page.locator('#cu-feature').isHidden());
  await tap('[data-filter="all"]');
  await page.locator('#cu-search').fill('Greenfall');
  assert.ok(await page.locator('#cu-feature').isHidden());
  await tap('[data-filter="campaign"]');
  await tap('#cu-rooms-view');
  assert.ok(await page.locator('#cu-feature').isHidden());
  assert.ok(await page.locator('#cu-stage').isHidden(), 'a public lobby must not stage a local game');
  if (out) await page.screenshot({ path: out + '/rooms.jpg', quality: 90 });
  await tap('#cu-back');
  await page.locator('#a-play').waitFor();
  assert.ok(await page.locator('#screen-custom').isHidden());
  await tap('#a-play');
  await tap('#cu-rooms-view');
  await page.locator('#cu-search').fill('friend');
  // A direct entry from the title must also override a previous filter and room search.
  assert.equal(await page.evaluate(() => __app.ui.selectLongSiege()?.level), CASTLE_FLAGSHIP_ID);
  assert.equal(await page.locator('#cu-search').inputValue(), '');
  assert.equal(await page.locator('[data-filter="all"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#cu-maps-view').getAttribute('aria-pressed'), 'true');
  await tap('#cu-rooms-view');
  assert.equal(await page.locator('#cu-search').inputValue(), 'friend');
  await tap('#cu-maps-view');
  await page.selectOption('#cu-rules', 'battle-or-ally');
  assert.ok(await page.locator('#cu-join').isDisabled());
  await tap('#cu-siege-host');
  await page.locator('#share-url').waitFor();
  assert.ok(await page.locator('#share-url').inputValue());
  assert.deepEqual(await page.evaluate(() => [__app._shareLobby.level, __app.ui.selectedMode, __app.mpRole]),
    [CASTLE_FLAGSHIP_ID, 'campaign', 'host']);
  assert.deepEqual(errors, []);
  console.log('Featured map, filter reset and guest hosting passed.');
} finally {
  await browser.close();
  mail.server.close();
  await site.close();
}
