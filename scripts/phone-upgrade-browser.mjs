// A real opening, earned skill point and touch upgrade while the Keep is under attack.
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
  await tap('[data-st="defend"]');
  const dismiss = page.locator('#toasts .toast-info .toast-close');
  if (await dismiss.isVisible()) await dismiss.tap();
  // Use normal sim steps to earn the first point, consuming real combat events.
  // Hold temporary notices for both rotations on slow software renderers.
  await page.evaluate(() => {
    const app = __app;
    app.renderer.setAnimationLoop(null);
    const schedule = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => schedule(fn, [3500, 4600].includes(ms) ? 60000 : ms, ...args);
    for (let i = 0; i < 90 * 30 && !app.myHero().skillPoints; i++) {
      app.game.update(1 / 30);
      if (app.game.events.length) app._consumeEvents();
    }
    app.frame();
    app.frame();
  });
  assert.equal(await page.evaluate(() => __app.myHero().skillPoints), 1);
  const frame = () => page.evaluate(() => __app.frame());
  const box = async selector => {
    const b = await page.locator(selector).first().boundingBox();
    assert.ok(b, selector + ' must be visible');
    return b;
  };
  const separate = async (a, b) => {
    const r = await box(a);
    const s = await box(b);
    assert.ok(r.x + r.width <= s.x || s.x + s.width <= r.x ||
      r.y + r.height <= s.y || s.y + s.height <= r.y, a + ' overlaps ' + b);
  };
  const rotate = async (name, inspect) => {
    for (const [width, height] of [[390, 844], [844, 390], [736, 414], [667, 375], [568, 320]]) {
      await page.setViewportSize({ width, height });
      await frame();
      await page.waitForTimeout(300);
      await inspect();
      const misses = await page.locator('#upgradepanel button:visible').evaluateAll(buttons =>
        buttons.filter(button => {
          const r = button.getBoundingClientRect();
          return !button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        }).map(button => button.textContent));
      assert.deepEqual(misses, [], name + ' unreachable at ' + width);
      if (out) await page.screenshot({ path: out + '/' + name + '-' + width + '.png' });
    }
  };
  await rotate('level', async () => {
    await separate('#hero-level-up', '.uphead');
    await separate('#b-menu', '#upgradepanel');
    assert.ok((await box('.uphead')).height >= 40);
    assert.match(await page.locator('.uphead').innerText(), /Choose/);
    if (await page.locator('#buildhint').isVisible()) await separate('#buildhint', '#upgradepanel');
  });
  await tap('.uphead');
  await frame();
  // The first wave is a real bad-message banner from the simulated match.
  assert.equal(await page.locator('#toasts .toast-bad').count(), 1);
  await rotate('choices', async () => {
    assert.ok(await page.locator('#hero-level-up').isHidden());
    await separate('#toasts .toast-bad', '#upgradepanel');
    await separate('#toasts .toast-bad', '#minimap-wrap');
    assert.equal(await page.locator('.upbtn:visible').count(), 4);
  });
  await tap('.upbtn:enabled');
  await frame();
  assert.equal(await page.evaluate(() => __app.myHero().skillPoints), 0);
  assert.ok(await page.locator('#hero-level-up').isHidden(), 'spent point still advertised');
  // Continue this match to its own result. Keep an unrelated notice in
  // the queue for the final frame to check that only battle alerts clear.
  const result = await page.evaluate(() => {
    const app = __app, game = app.game, ui = app.ui;
    for (let i = 0; i < 30 * 1500 && !game.over; i++) {
      game.update(1 / 30);
      if (game.over) break;
      if (i % 30 === 0) {
        app._consumeEvents();
        ui._paintMessages(game, false);
      }
    }
    if (!game.over) throw Error('Match did not finish');
    const active = ui.nav.toasts.some(item => item.id === ui._feedBanner);
    const other = ui.nav.toast('Background sync complete', { severity: 'good' });
    app._consumeEvents();
    app.frame();
    const retained = ui.nav.toasts.some(item => item.id === other.id);
    ui.nav.dismissToast(other.id);
    ui._paintToasts();
    return { active, retained, time: game.time, threat: game.threatLevel };
  });
  assert.ok(result.active, 'battle alert needed to exercise teardown');
  assert.ok(result.retained, 'unrelated notice was discarded');
  console.log('Natural result', result);
  for (const [width, height] of [[390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await frame();
    assert.ok(await page.locator('#b-restart').isVisible());
    assert.equal(await page.locator('#toasts .toast-bad, #messages .msg').count(), 0);
    if (out) await page.screenshot({ path: out + '/result-' + width + '.png' });
  }
  await tap('#b-restart');
  await page.locator('#cu-join').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#toasts .toast-bad').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Greenfall level-up, upgrades under attack and touch spending passed at all five phone sizes.');
} finally {
  await browser.close();
  await server.close();
}
