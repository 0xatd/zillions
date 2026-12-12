// Exercise the feed from a real paid opening through the first wave.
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
  await tap('#cu-join');
  await page.waitForFunction(() => __app.game && !__app._preparingBattlefield && !__app.missionIntro);
  await tap('#site-claim button');
  await page.waitForFunction(() => document.querySelector('#coach-action').innerText === 'View Militia Camp');
  await tap('#coach-action');
  await tap('[data-build-choice]');
  if (await page.locator('[data-build-close]').isVisible()) await tap('[data-build-close]');
  await page.evaluate(() => {
    __app.renderer.setAnimationLoop(null);
    window.advanceSiege = stage => {
      const app = __app, g = app.game;
      for (let i = 0; i < 900 && g.firstSiege.stage !== stage; i++) {
        g.update(1 / 30);
        if (g.events.length) app._consumeEvents();
      }
      if (g.firstSiege.stage !== stage) throw Error('Did not reach ' + stage);
      app.frame();
      app.frame();
    };
    advanceSiege('warning');
  });
  const inspect = async name => {
    await page.waitForTimeout(350);
    const rows = page.locator('#messages .msg:visible');
    assert.ok(await rows.count() <= 1);
    const alert = await page.locator(name === 'warning' ? '#messages .warn' : '#toasts .toast-bad').boundingBox();
    assert.ok(alert);
    for (const selector of ['#buildhint', '#coach', '#minimap-wrap', '#actionbar']) {
      const b = await page.locator(selector).boundingBox();
      if (b) assert.ok(alert.x + alert.width <= b.x || alert.x >= b.x + b.width ||
        alert.y + alert.height <= b.y || alert.y >= b.y + b.height, name + ' overlaps ' + selector);
    }
    if (out) await page.screenshot({ path: out + '/' + name + '.png' });
  };
  assert.equal(await page.locator('#messages .warn').filter({hasText: 'Opening chosen'}).count(), 1);
  await inspect('warning');
  await page.evaluate(() => advanceSiege('defend'));
  assert.equal(await page.locator('#toasts .toast-bad').filter({hasText: 'FIRST SIEGE'}).count(), 1);
  await inspect('defend');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => __app.frame());
  await inspect('landscape');
  // The surge event adds sound and shake. The full warning comes from
  // Game.messages. Both reach the UI in the same frame.
  const warnings = await page.evaluate(() => {
    const app = __app, g = app.game, notices = [];
    const banner = app.ui.showBanner.bind(app.ui);
    app.ui.showBanner = (text, ...args) => {
      if (text.includes('THREAT ')) notices.push(text);
      return banner(text, ...args);
    };
    for (let i = 0; i < 9000 && !g.over; i++) {
      g.update(1 / 30);
      if (!g.events.some(e => e.type === 'surge')) {
        g.events.length = 0;
        continue;
      }
      app._consumeEvents();
      app.ui._paintMessages(g, false);
      break;
    }
    return notices;
  });
  assert.equal(warnings.length, 1, JSON.stringify(warnings));
  assert.match(warnings[0], /Every hive musters at once/);
  assert.deepEqual(errors, []);
  console.log('First camp, followup warning, siege banner and phone feed passed.');
} finally {
  await browser.close();
  await server.close();
}
