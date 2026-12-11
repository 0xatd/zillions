// Starting a match can put the first ability beneath the Play Solo cursor.
// Merely showing that control should not cover the player's view with a tip.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
  await page.goto(server.url + '/?quality=low', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__app?.ui);
  await page.locator('#a-play').click();
  await page.locator('[data-filter="survival"]').click();
  await page.locator('.custom-map-row').filter({ hasText: 'The Cauldron' }).click();
  await page.locator('#cu-join').click();
  await page.waitForFunction(() => __app.game && !__app._preparingBattlefield && !__app._loadingZoom);
  await page.evaluate(() => __app.renderer.setAnimationLoop(null));
  const ability = page.locator('#bigaction');
  await ability.waitFor({ state: 'visible' });
  const tip = page.locator('#tooltip');
  const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await settle();
  if (process.env.QA_OUTPUT) await page.screenshot({ path: process.env.QA_OUTPUT + '/start.png' });
  assert.equal(await tip.isVisible(), false, 'Play Solo should leave the field clear');

  // Repeat independently of the menu layout, keeping the pointer on the
  // exact position where the ability is about to appear.
  const rect = await ability.boundingBox();
  const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
  await page.evaluate(() => {
    const cover = document.createElement('div');
    cover.id = 'loading-cover';
    cover.style.cssText = 'position:fixed; inset:0; z-index:9999;';
    document.body.append(cover);
  });
  await settle();
  await page.mouse.move(x, y);
  await settle();
  assert.equal(await tip.isVisible(), false, 'hidden ability');
  await page.locator('#loading-cover').evaluate(el => el.remove());
  await settle();
  assert.equal(await tip.isVisible(), false, 'stationary cursor');
  await page.mouse.move(x + 2, y);
  await tip.waitFor({ state: 'visible' });
  assert.match(await tip.innerText(), /Microdrone Field/);
  await page.mouse.move(400, 200);
  await tip.waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  console.log('Stationary cursor stayed clear. Moving over the first ability showed its tooltip and leaving dismissed it.');
} finally {
  await browser.close();
  await server.close();
}
