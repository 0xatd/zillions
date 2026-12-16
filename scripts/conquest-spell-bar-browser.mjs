// Verify the live Briarford controls, including touch holds with real click synthesis.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror', e => { errors.push(e); console.error(e); });
  await page.route('**/*', route => new URL(route.request().url()).origin === server.url ? route.continue() : route.abort());
  const touch = await page.context().newCDPSession(page);
  const big = page.locator('#bigaction');
  const preview = page.locator('.spell-preview');
  const shots = process.env.QA_OUTPUT;
  const shot = async name => {
    if (shots) await page.screenshot({ path: shots + '/' + name + '.png' });
  };
  async function start(hero) {
    await page.goto(server.url + '/?play=battles&quality=low&assetBase=', { waitUntil: 'domcontentloaded' });
    await page.selectOption('#a-hero', hero);
    await page.click('#a-conquest');
    await page.waitForFunction(() => window.__app?.game?.conquest && !__app._startLock && !__app._loadingZoom && __app.game.steps > 2);
    await page.mouse.move(30, 140);
    await page.evaluate(() => document.fonts.ready);
    await preview.waitFor({ state: 'hidden' });
  }
  const armed = () => page.evaluate(() => __app.pendingAbility ?? null);
  const casts = () => page.evaluate(() => __app.game.inputLog.filter(([, c]) => c.t === 'cast' && !c.p).length);
  async function hold(button) {
    const b = await button.boundingBox();
    const point = { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await page.waitForTimeout(450);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await preview.waitFor({ state: 'visible', timeout: 3000 });
    assert.equal(await armed(), null);
    assert.equal(await casts(), 0);
    assert.ok(await preview.evaluate(el => {
      const b = el.getBoundingClientRect();
      return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight;
    }), 'touch preview in bounds');
  }
  async function size(width, height) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(200);
    const tiles = await page.locator('.spell-tile').evaluateAll(buttons => buttons.map(b => {
      const { x, y, width, height } = b.getBoundingClientRect();
      const name = b.querySelector('.hud-ability-name');
      return {
        key: b.dataset.spell,
        glyph: !!b.querySelector('svg path'),
        clipped: name.scrollWidth > name.clientWidth + 1,
        hit: document.elementFromPoint(x + width / 2, y + height / 2) === b,
        inBounds: x >= 0 && y >= 0 && x + width <= innerWidth && y + height <= innerHeight,
        width, height,
      };
    }));
    assert.ok(tiles.length && tiles.every(t => t.glyph && t.hit && t.inBounds && !t.clipped && t.width >= 44 && t.height >= 44),
      width + '×' + height + ' ' + JSON.stringify(tiles));
  }

  await start('sniper');
  assert.equal(await page.locator('.spell-tile').count(), 4);
  const passive = page.locator('[data-spell="headshot"]');
  const r = page.locator('[data-ability-slot="2"]');
  assert.equal(await r.locator('kbd').textContent(), 'R');
  const e = page.locator('[data-spell="windstep"]');
  if (await e.count()) {
    assert.equal(await e.locator('kbd').textContent(), 'E');
    assert.equal(await e.getAttribute('data-ability-slot'), '1');
  }
  assert.equal(await r.getAttribute('data-state'), 'locked');
  assert.equal(await passive.isDisabled(), true);
  await shot('desktop');
  await r.hover();
  await preview.waitFor({ state: 'visible' });
  assert.match(await preview.textContent(), /Unlocks at level 4/);
  await big.hover();
  assert.match(await preview.textContent(), /Ground target.*75 mana.*3\/3 charges.*Quick cast off/);
  await shot('hover');
  await big.click({ button: 'right' });
  await page.waitForSelector('#bigaction[data-quick]');
  await big.click({ button: 'right' });
  await page.waitForSelector('#bigaction:not([data-quick])');
  await page.mouse.move(30, 140);
  await page.keyboard.press('q');
  await page.waitForSelector('#bigaction[data-state="aiming"][aria-pressed="true"]');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#bigaction[data-state="ready"]');
  for (const [w, h] of [[1366, 768], [1024, 768], [844, 390], [667, 375], [390, 844], [320, 568]]) {
    await size(w, h);
    if (w === 320 || w === 390) {
      const cost = await big.evaluate(el => getComputedStyle(el, '::after').content);
      assert.equal(cost, '"75"');
      assert.ok(await page.locator('#hud-resource-text').isVisible());
    }
    await shot('sniper-' + w);
  }
  await hold(passive);
  assert.match(await preview.textContent(), /Passive.*Unlocks at level 2/);
  await hold(big);
  await shot('touch');
  await big.tap();
  await page.waitForSelector('#bigaction[data-state="aiming"]');
  await preview.waitFor({ state: 'hidden' });
  await big.tap();
  await page.waitForSelector('#bigaction[data-state="ready"]');
  assert.equal(await casts(), 0);
  await size(390, 844);
  await start('scott');
  await size(390, 844);
  await hold(big);
  await big.tap();
  await page.waitForSelector('#bigaction[data-state="cooling"]');
  assert.equal(await casts(), 1);
  assert.match(await big.locator('.spell-time').textContent(), /^\d+s$/);
  await shot('cooling');
  assert.deepEqual(errors, []);
  console.log('Briarford spell bar passed desktop preview, quick cast, keyboard, touch hold, aim, cancel and cooldown.');
} finally {
  await browser.close();
  await server.close();
}
