// Check the opening instructions before and after the first siege coach.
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
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(120000);
  await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
  await page.goto(server.url + '/?quality=low', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__app?.ui);
  const tap = selector => page.locator(selector).tap();
  await tap('#a-play');
  // Keep the transient opening text around for both orientations on slow renderers.
  await page.evaluate(() => {
    const schedule = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => schedule(fn, [4500, 5600, 6000, 7000].includes(ms) ? 90000 : ms, ...args);
  });
  async function inspect(name, selectors) {
    await tap('#cu-join');
    await page.waitForFunction(() => __app.game && !__app._preparingBattlefield && !__app.missionIntro);
    for (const [width, height] of [[390, 844], [844, 390]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(350);
      const boxes = [];
      for (const selector of [...selectors, '#toasts .toast', '#command-deck']) {
        const rect = await page.locator(selector).first().boundingBox();
        assert.ok(rect && rect.width && rect.height, selector + ' missing on ' + name);
        const { x, y, width: w, height: h } = rect;
        assert.ok(x >= 0 && y >= 0 && x + w <= width && y + h <= height, selector + ' clipped');
        for (const b of boxes) {
          assert.ok(x + w <= b.x || x >= b.x + b.width || y + h <= b.y || y >= b.y + b.height,
            selector + ' overlaps ' + b.selector + ' at ' + width);
        }
        boxes.push({ selector, ...rect });
      }
      assert.equal(await page.locator('#banner.location.show').count(), 0);
      if (out) await page.screenshot({ path: out + '/' + name + '-' + width + '.png' });
      console.log(name, width, 'opening controls clear');
    }
  }
  await inspect('Greenfall', ['#site-claim', '#coach']);
  await tap('#site-claim button');
  await page.waitForFunction(() => __app.game.phase === 'live');
  assert.equal(await page.locator('#topbar.town-founding').count(), 0);
  await tap('#b-menu');
  await tap('#p-quit');
  await page.locator('.custom-map-row').filter({ hasText: 'Cinder Wastes' }).tap();
  await inspect('Cinder', ['#messages .town-hint']);
  assert.match(await page.locator('.town-hint').innerText(), /Claim/);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
