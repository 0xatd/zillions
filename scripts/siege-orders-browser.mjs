// Exercise the live HUD and real founding controls. Only simulation time is
// accelerated between orders. No grants or changes to combat state.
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
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(100000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
  await page.goto(server.url + '/?quality=low', { waitUntil: 'domcontentloaded' });
  const tap = selector => page.locator(selector).tap();
  await tap('#a-play');
  await tap('#cu-siege');
  await page.waitForFunction(() => __app.game?.phase === 'found' && !__app._startLock && !__app.missionIntro && !__app._loadingZoom);
  await tap('#site-claim button');
  await page.locator('#field-orders.available').waitFor();
  const inspect = async (name, count) => {
    const cards = page.locator('#field-orders button.field-card');
    if (!(await cards.first().isVisible())) await tap('.field-toggle');
    await cards.first().waitFor();
    assert.equal(await cards.count(), count);
    for (const [width, height] of [[1280, 720], [390, 844], [568, 320]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(200);
      if (out) await page.screenshot({ path: out + '/' + name + '-' + width + '.jpg' });
      for (const control of await page.locator('#field-orders button').all()) {
        assert.ok(await control.evaluate(el => {
          const b = el.getBoundingClientRect();
          return b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth
            && el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
        }), name + ' blocked at ' + width + ': ' + await control.textContent());
      }
    }
  };
  await inspect('opening', 3);
  await tap('.field-toggle');
  assert.equal(await page.locator('.field-toggle').getAttribute('aria-expanded'), 'false');
  await tap('.field-toggle');
  const before = await page.evaluate(() => __app.game.gold);
  await tap('[data-doctrine="chest"]');
  await page.waitForFunction(() => __app.game.siegeDoctrine.choices[0] === 'chest');
  assert.ok(await page.evaluate(() => __app.game.gold) >= before + 40);
  await page.evaluate(() => {
    const a = __app, g = a.game;
    const next = g.siegeDoctrine.start + g.siegeDoctrine.events[0].at;
    while (!g.over && g.steps < next) {
      g.update(1 / 30);
      if (g.events.length) a._consumeEvents();
    }
    a.frame();
  });
  await page.locator('#field-orders.urgent').waitFor();
  await inspect('event', 2);
  await page.locator('button.field-card').first().tap();
  const result = await page.evaluate(() => ({
    commands: __app.game.inputLog.filter(([, c]) => c.t === 'doctrine'),
    event: __app.game.siegeDoctrine.events[0].choice,
  }));
  assert.equal(result.commands.length, 2);
  assert.equal(result.commands[1][1].choice, result.event);
  assert.ok(result.event);
  // Freeze drawing after the live checks. Stage just the HUD for a late
  // fight so the upgrade toggle cannot silently cover the battle shortcut.
  await page.evaluate(() => {
    __app.renderer.setAnimationLoop(null);
    const battles = document.querySelector('#combat-locations');
    const jump = document.createElement('button');
    jump.textContent = '⚔ Battle 1';
    battles.replaceChildren(jump);
    battles.classList.remove('hidden');
    document.querySelector('#bossbar').classList.remove('hidden');
    document.querySelector('#boss-name').textContent = 'Dodge the strike · 2.0s';
  });
  for (const [width, height] of [[1280, 720], [390, 844], [568, 320]]) {
    await page.setViewportSize({ width, height });
    assert.ok(await page.locator('#combat-locations button').evaluate(el => {
      const b = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
    }), 'Battle jump blocked at ' + width);
  }
  assert.deepEqual(errors, []);
  console.log('First orders and timed event passed.', JSON.stringify(result));
} finally {
  await browser.close();
  await server.close();
}
