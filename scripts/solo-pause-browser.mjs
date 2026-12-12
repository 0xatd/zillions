// Exercise the pause menu from a live guest match. Restart has to return a
// fully usable HUD, even if no other screen has replaced the pause menu.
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
  for (const [width, height, touch] of [[390, 844, true], [1366, 768, false]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(120000);
    const press = selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
    const ready = async () => {
      await page.waitForFunction(() => __app.game && !__app._preparingBattlefield);
      for (const selector of ['#b-menu', '#actionbar', '#minimap-wrap']) {
        await page.locator(selector).waitFor({ state: 'visible', timeout: 12000 });
      }
    };
    const origin = new URL(server.url).origin;
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.origin === origin || ['data:', 'blob:'].includes(url.protocol) ? route.continue() : route.abort();
    });
    await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
    await page.goto(server.url + '/?quality=low', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__app?.ui);
    await press('#a-play');
    await press('#cu-join');
    await ready();
    await press('#site-claim button');
    await page.waitForFunction(() => __app.game.phase === 'live');
    await press('#b-menu');
    await page.evaluate(() => { window.oldMatch = __app.game; });
    assert.match(await page.locator('#p-note').innerText(), /aren’t saved/);
    assert.equal(await page.locator('#p-note .questrow').count(), 0);
    for (const selector of ['#pause-veil', '#coach', '#command-deck', '#messages']) {
      assert.equal(await page.locator(selector).isVisible(), false, selector + ' must not overlap the menu');
    }
    await page.locator('#stancebar button').first().waitFor({ state: 'hidden' });
    if (out) await page.screenshot({ path: out + '/' + width + '-pause.png' });
    if (touch) {
      for (const [w, h] of [[844, 390], [568, 320]]) {
        await page.setViewportSize({ width: w, height: h });
        const note = await page.locator('#p-note').boundingBox();
        assert.ok(note.y + note.height <= h, 'Pause warning must fit at ' + w);
        if (out) await page.screenshot({ path: out + '/' + w + '-pause.png' });
      }
      await page.setViewportSize({ width, height });
    }
    await press('#p-restart');
    for (const selector of ['#room-confirm-cancel', '#room-confirm-leave']) {
      const button = await page.locator(selector).boundingBox();
      assert.ok(button.height >= 44 && button.width >= 44);
    }
    assert.match(await page.locator('#room-confirm-title').innerText(), /Restart/);
    if (out) await page.screenshot({ path: out + '/' + width + '-restart.png' });
    if (touch) await press('#room-confirm-cancel');
    else await page.keyboard.press('Escape');
    assert.ok(await page.locator('#room-confirm').isHidden());
    assert.ok(await page.evaluate(() => __app.game === oldMatch && __app.paused));
    await press('#p-resume');
    assert.ok(await page.evaluate(() => __app.game === oldMatch && !__app.paused));
    await press('#b-menu');
    await press('#p-restart');
    await press('#room-confirm-leave');
    await page.waitForFunction(() => __app.game && __app.game !== oldMatch);
    await ready();
    assert.ok(await page.evaluate(() => __app.game.phase === 'found' && __app._customBattle && !__app.paused));
    if (out) await page.screenshot({ path: out + '/' + width + '-returned.png' });
    await press('#b-menu');
    // Probe the other pause variants without a network session. Restore
    // the real solo menu before exercising its actual exit action.
    if (!touch) {
      const variants = await page.evaluate(() => {
        const ui = __app.ui;
        const check = (net, custom) => {
          ui.hidePause();
          ui.showPause(net, false, custom ? null : [{ name: 'Quest', desc: 'Check' }], custom);
          return [document.querySelectorAll('#p-note .questrow').length,
            document.querySelector('#p-note').innerText.includes('battle keeps running'),
            document.querySelector('#p-restart').classList.contains('hidden')];
        };
        return [check(false, false), check(true, true), check(false, true)];
      });
      assert.deepEqual(variants, [[1, false, false], [0, true, true], [0, false, false]]);
    }
    await press('#p-quit');
    await page.locator('#cu-join').waitFor({ state: 'visible' });
    assert.ok(await page.evaluate(() => !__app.game && !localStorage.getItem('zillions_save')));
    assert.deepEqual(errors, []);
    console.log(width + ': cancel, resume, confirmed restart, restored controls and solo exit passed.');
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
