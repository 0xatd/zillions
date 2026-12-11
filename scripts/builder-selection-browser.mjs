// Input regression: leaving approval must put the hero back in control.
// Founding is setup. Use real touch and key events for command changes.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
  await page.goto(server.url + '/?quality=low', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__app?.ui);
  await page.locator('#a-play').tap();
  await page.locator('#cu-join').tap();
  await page.waitForFunction(() => __app.game && !__app._preparingBattlefield);
  await page.evaluate(() => {
    const app = __app;
    app._finishMissionIntro();
    app.renderer.setAnimationLoop(null);
    app.game.foundCity(0, 0);
    app.frame();
  });
  const paint = () => page.evaluate(() => __app.frame());
  const heroControl = async () => {
    await paint();
    const state = await page.evaluate(() => ({
      armed: __app._zoneArmed, crew: __app._crewSelected, hero: __app._heroIsOnlySelection(),
      panel: __app._buildCardOpen, paused: __app.paused,
      orders: document.querySelector('#stancebar').getBoundingClientRect().height > 0,
    }));
    assert.deepEqual(state, { armed: false, crew: false, hero: true, panel: false, paused: false, orders: true });
  };
  await page.keyboard.press('b');
  await paint();
  await page.locator('[data-approve-zone]').tap();
  assert.equal(await page.evaluate(() => __app._zoneArmed), true);
  await page.locator('#a-face').tap();
  await heroControl();
  await page.locator('#stancebar [data-st="guard"]').tap();
  assert.equal(await page.evaluate(() => __app.game.stanceFor(0)), 'guard');
  await page.keyboard.press('b');
  await paint();
  await page.locator('[data-approve-zone]').tap();
  await page.locator('[data-build-close]').tap();
  await heroControl();
  await page.keyboard.press('5');
  assert.equal(await page.evaluate(() => __app._zoneArmed), true);
  await page.keyboard.press('Backquote');
  await heroControl();
  await page.keyboard.press('5');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => __app._zoneArmed), false);
  await page.keyboard.press('Escape');
  await heroControl();
  assert.deepEqual(errors, []);
  console.log('Portrait, Close, hero key and Escape all exit approval and restore the stance row.');
} finally {
  await browser.close();
  await server.close();
}
