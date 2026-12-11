// Exercise touch-only builder commands and check that labels fit their buttons.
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
  const tap = async selector => {
    await page.locator(selector).tap();
    await paint();
  };
  await tap('#builder-toggle');
  assert.equal(await page.locator('#builder-balanced').isDisabled(), true);
  await tap('#builder-approve');
  assert.equal(await page.locator('#builder-options').isVisible(), false);
  assert.equal(await page.evaluate(() => __app._zoneArmed), true);
  await tap('[data-builder-order="economy"]');
  assert.equal(await page.evaluate(() => __app.game.builders.order), 'economy');
  const active = await page.locator('#buildbar button').evaluateAll(buttons => {
    const inactive = getComputedStyle(buttons[1]).background;
    return buttons.filter(b => getComputedStyle(b).background !== inactive && !b.disabled)
      .map(b => b.getAttribute('aria-label'));
  });
  assert.deepEqual(active, ['Economy', 'Approve']);
  for (const [width, height] of [[390, 844], [320, 640], [844, 390], [1024, 768], [1366, 768]]) {
    await page.setViewportSize({ width, height });
    await paint();
    const clipped = await page.locator('#buildbar button, #builder-toggle').evaluateAll(buttons =>
      buttons.filter(b => {
        const r = b.getBoundingClientRect();
        const label = b.querySelector('.hud-command-name')?.getBoundingClientRect() ?? r;
        return r.width < 38 || r.height < 24 || label.left < r.left || label.right > r.right
          || r.bottom > innerHeight || !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }).map(b => b.innerText));
    assert.deepEqual(clipped, [], 'Crew controls at ' + width);
    if (process.env.QA_OUTPUT) await page.screenshot({ path: process.env.QA_OUTPUT + '/crew-' + width + '.png' });
  }
  // Tap a visible foundation twice to grant and revoke permission before work starts.
  await tap('#builder-toggle');
  await tap('#builder-pause');
  await tap('#builder-toggle');
  const plot = await page.evaluate(() => {
    const { camera, canvas, game, map } = __app;
    for (const p of game.plots) {
      if (p.kind !== 'house' || !game._ownsPlot(0, p)) continue;
      const pos = camera.position.clone().set(p.cx, map.groundY(p.cx, p.cz), p.cz).project(camera);
      const x = Math.round((1 + pos.x) * innerWidth / 2), y = Math.round((1 - pos.y) * innerHeight / 2);
      if (document.elementFromPoint(x, y) === canvas && __app._plotUnderPointer({ clientX: x, clientY: y })?.id === p.id) {
        return { id: p.id, x, y };
      }
    }
  });
  assert.ok(plot, 'A House foundation is in view');
  for (const expected of [true, false]) {
    await page.touchscreen.tap(plot.x, plot.y);
    await paint();
    assert.equal(await page.evaluate(id => __app.game.builders.approved.includes(id), plot.id), expected);
    assert.equal(await page.locator('#builder-status').innerText(), expected ? 'Economy · 1 plot approved' : 'Economy · 0 plots approved');
  }
  await tap('[data-approve-zone]');
  await tap('#builder-toggle');
  await tap('#builder-balanced');
  assert.equal(await page.evaluate(() => __app.game.builders.order), 'develop');
  assert.equal(await page.evaluate(() => __app._zoneArmed), false);
  assert.deepEqual(errors, []);
  console.log('Touch approval, Economy, permission toggle and Balanced passed.');
} finally {
  await browser.close();
  await server.close();
}
