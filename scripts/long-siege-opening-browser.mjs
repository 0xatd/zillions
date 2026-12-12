// Found a real solo Keep, order a camp, and opt in to (or skip) automatic spending.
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
  for (const touch of [true, false]) {
    const viewport = touch ? { width: 390, height: 844 } : { width: 1280, height: 720 };
    const page = await browser.newPage({ viewport, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(90000);
    await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
    const press = async selector => {
      console.log('Press', selector);
      await (touch ? page.locator(selector).tap() : page.locator(selector).click());
    };
    const shot = async name => {
      if (out) await page.screenshot({ path: out + '/' + name + page.viewportSize().width + '.jpg', quality: 92 });
    };
    const inspect = async name => {
      const sizes = touch ? [[568, 320], [844, 390], [390, 844]] : [[1280, 720]];
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(400);
        await shot(name);
        const blocked = await page.evaluate(() => {
          const controls = document.querySelectorAll('#coach-action, #coach-skip, .field-toggle'
            + (innerWidth === 568 ? ', .hud-inventory button' : ''));
          return [...controls].filter(button => {
            const b = button.getBoundingClientRect();
            return b.top < 0 || b.bottom > innerHeight || (button.id === 'coach-action' && b.height < 40)
              || !button.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
          }).map(button => button.innerText);
        });
        assert.deepEqual(blocked, [], name + ' inaccessible at ' + width);
      }
    };
    const start = async () => {
      await page.goto(server.url + '/?quality=low', { waitUntil: 'domcontentloaded' });
      await press('#a-play');
      await press('#cu-siege');
      await page.waitForFunction(() => __app.game?.phase === 'found' && !__app._startLock && !__app.missionIntro);
      await page.locator('#site-claim button').waitFor();
    };
    const approvals = () => page.evaluate(() => __app.game.inputLog.filter(([, c]) => c.t === 'builderZone').length);
    try {
      await start();
      const site = await page.locator('#site-claim b').innerText();
      await page.waitForFunction(name => document.querySelector('#coach-body').innerText.includes(name), site);
      if (touch) {
        await page.setViewportSize({ width: 568, height: 320 });
        await page.waitForTimeout(400);
        await shot('claim');
        const claim = await page.locator('#site-claim button').boundingBox();
        const deck = await page.locator('#command-deck').boundingBox();
        assert.ok(claim.y + claim.height <= deck.y, 'Claim hidden under the command deck');
        await page.setViewportSize(viewport);
      }
      await shot('claim');
      await press('#site-claim button');
      await page.waitForFunction(() => document.querySelector('#coach-action').textContent === 'View Militia Camp');
      if (await page.locator('#field-orders.expanded').isVisible()) {
        assert.ok(await page.locator('#coach').isHidden());
        await press('[data-doctrine="muster"]');
      }
      await inspect('training');
      await press('#coach-action');
      assert.equal(await approvals(), 0);
      await shot('camp');
      await press('[data-build-choice]');
      if (await page.locator('[data-build-close]').isVisible()) await press('[data-build-close]');
      await page.waitForFunction(() => document.querySelector('#coach-action').textContent === 'Approve home plots');
      assert.match(await page.locator('#coach-body').innerText(), /spend gold/);
      await inspect('approval');
      assert.equal(await approvals(), 0);
      assert.deepEqual(await page.evaluate(() => __app.game.builders.approved), []);
      if (touch) {
        await press('#coach-action');
        await page.waitForFunction(() => __app.game.builders.approved.length > 0);
        await page.waitForFunction(() => __app.game.units.some(unit => !unit.hero && !unit.dead));
        assert.equal(await approvals(), 1);
        await shot('army');
        await press('#builder-toggle');
        await press('#builder-pause');
        await page.waitForFunction(() => __app.game.builders.paused);
        assert.equal(await approvals(), 1);
        await shot('manual');
      } else {
        await press('#coach-skip');
        assert.ok(await page.locator('#coach').isHidden());
        assert.equal(await approvals(), 0);
        // Reload the same guest. Founding completed their introduction.
        await start();
        assert.ok(await page.locator('#coach').isHidden());
        await press('#site-claim button');
        await page.waitForFunction(() => __app.game.phase === 'live');
        assert.equal(await approvals(), 0);
        assert.ok(await page.locator('#coach').isHidden());
        await shot('returning');
      }
      assert.deepEqual(errors, []);
    } catch (error) {
      await shot('error');
      throw error;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
