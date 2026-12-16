// Launch through the real title as a guest, including the small touch layout.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { CASTLE_FLAGSHIP_ID } from '../src/config.js';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const out = process.env.QA_OUTPUT;
  if (out) await mkdir(out, { recursive: true });
  const page = await browser.newPage({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(90000);
  const tap = id => page.locator(id).tap();
  await page.goto(server.url + '/?assetBase=&quality=low', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#a-story');
  assert.ok(await page.locator('#a-guided').isHidden());
  await tap('#a-battles');
  await page.waitForSelector('#a-conquest');
  for (const [width, height] of [[1280,720],[844,390],[568,320],[320,568],[375,667],[390,844]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    if (out) await page.screenshot({ path: out + '/title-' + width + '.jpg' });
    for (const id of ['#a-conquest','#a-teams','#a-guided','#a-friends','#a-join','#a-play','#a-daily','#a-hero','#a-difficulty','#a-classic']) {
      assert.ok(await page.locator(id).evaluate(el => {
        const r = el.getBoundingClientRect();
        return r.x >= 0 && r.right <= innerWidth && r.y >= 0 && r.bottom <= innerHeight
          && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }), id + ' blocked at ' + width);
    }
  }
  // Start with no focused control, as on a fresh keyboard-only visit.
  const play = ['a-guided', 'a-conquest', 'a-teams', 'a-friends', 'a-join', 'a-play', 'a-daily', 'a-classic', 'nav-armory'];
  for (const id of play.slice(1)) {
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.evaluate(() => document.activeElement.id), id);
  }
  await page.keyboard.press('ArrowUp');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'a-classic');
  await page.keyboard.press('ArrowUp');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'a-daily');
  await page.keyboard.press('ArrowUp');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'a-play');
  // Poll synchronously so the browser cannot consume the synthetic edges.
  await page.evaluate(() => {
    const pad = { buttons: [], axes: [] };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
    try {
      for (const key of [12, 0]) {
        pad.buttons[key] = { pressed: true };
        __app.ui.pollMenuPad();
        pad.buttons[key].pressed = false;
        __app.ui.pollMenuPad();
      }
    } finally { delete navigator.getGamepads; }
  });
  assert.equal(await page.locator('#a-join-dialog').isVisible(), true);
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'a-link');
  await page.fill('#a-link', 'invalid');
  await tap('#a-join-form button');
  assert.match(await page.innerText('#a-link-error'), /invite/);
  await tap('#a-public');
  await page.waitForSelector('#screen-custom.cu-rooms');
  await tap('#cu-back');
  await tap('#a-classic');
  assert.ok(await page.locator('#a-guided').isHidden());
  for (const id of ['#a-solo','#a-bots','#a-host']) assert.ok(await page.locator(id).isVisible());
  await page.waitForFunction(() => document.querySelector('#a-siege-face')?.naturalWidth);
  await page.selectOption('#a-hero', 'scott');
  await page.selectOption('#a-difficulty', 'brutal');
  await tap('#a-solo');
  await page.waitForFunction(() => __app.game?.phase === 'found' && !__app._startLock && !__app.missionIntro && !__app._loadingZoom);
  assert.deepEqual(await page.evaluate(() => [__app.game.levelId, __app.game.hero.key, __app.game.diffKey]), [CASTLE_FLAGSHIP_ID, 'scott', 'brutal']);
  await tap('#site-claim button');
  await page.locator('#field-orders').waitFor();
  if (out) await page.screenshot({ path: out + '/claimed.jpg' });
  assert.deepEqual(errors, []);
  console.log('Title, public lobbies, selected hero and solo Claim passed.');
} finally {
  await browser.close();
  await server.close();
}
