// Real guest starts and rematches. Only the two-hour match outcome is staged.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { CASTLE_FLAGSHIP_ID } from '../src/config.js';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const out = process.env.QA_OUTPUT;
  if (out) await mkdir(out, { recursive: true });
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 390, height: 844 } : { width: 1280, height: 720 },
      isMobile: touch, hasTouch: touch, reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(180000);
    await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
    const press = selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
    const inspect = async (name, selectors) => {
      const sizes = touch ? [[568, 320], [667, 375], [844, 390], [375, 667], [390, 844]] : [[1280, 720]];
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(250);
        for (const selector of selectors) {
          const reachable = await page.locator(selector).evaluate(button => {
            const r = button.getBoundingClientRect();
            return r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth
              && button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
          });
          assert.ok(reachable, selector + ' unreachable at ' + width);
        }
        if (name !== 'maps') {
          const stats = await page.locator('.result-summary').boundingBox();
          const actions = await page.locator('.siege-rematch').boundingBox();
          assert.ok(stats.y + stats.height <= actions.y, 'actions cover stats at ' + width);
        }
        if (out) await page.screenshot({ path: out + '/' + name + width + '.jpg', quality: 90 });
      }
    };
    await page.goto(server.url + '/?quality=low', { waitUntil: 'domcontentloaded' });
    await press('#a-play');
    assert.equal(await page.locator('.custom-map-row.selected b').innerText(), 'Greenfall Marches');
    await inspect('maps', ['#cu-siege']);
    if (!touch) {
      await press('[data-filter="campaign"]');
      assert.ok(await page.locator('#cu-siege').isHidden());
      await press('[data-filter="iron-rain"]');
      await press('.custom-map-row:has-text("The Long Siege")');
      await page.selectOption('#cu-rules', 'battle-or-ally');
      assert.ok(await page.locator('#cu-join').isDisabled());
      await press('[data-filter="all"]');
      await press('#cu-pick-hero summary');
      await press('#play-heroes [data-key="scott"]');
      await press('#cu-pick-diff summary');
      await press('#play-diff [data-diff="brutal"]');
    }
    const start = async (button, diff) => {
      await press(button);
      await page.waitForFunction(() => __app.game?.phase === 'found' && !__app.game.over
        && !__app._startLock && !__app.missionIntro && !__app._loadingZoom);
      const run = await page.evaluate(() => {
        const { game, _match, _customBattle } = __app;
        return { level: game.levelId, hero: game.heroKeys[0], diff: game.diffKey, seed: _match.seed,
          solo: !!game.soloCastleExpansion, custom: _customBattle, ticket: _match.ticket, claimed: !!game.hq };
      });
      console.log(button, run);
      assert.deepEqual(run, { level: CASTLE_FLAGSHIP_ID, hero: touch ? 'sniper' : 'scott', diff,
        seed: run.seed, solo: true, custom: true, ticket: null, claimed: false });
      assert.ok(Number.isInteger(run.seed));
      if (out) await page.screenshot({ path: out + '/' + button.slice(1) + page.viewportSize().width + '.jpg', quality: 90 });
      await press('#site-claim button');
      await page.waitForFunction(() => __app.game.phase === 'live' && __app.game.hq?.hp > 0);
      return run.seed;
    };
    const finish = async won => {
      // A staged outcome can otherwise precede the opening announcement's expiry.
      await page.locator('#toasts .toast-info').first().waitFor({ state: 'hidden' });
      await page.evaluate(win => {
        __app.game._gameOver(win);
        __app._consumeEvents();
      }, won);
      await page.locator('#b-siege-rematch').waitFor();
      assert.match(await page.locator('#screen-results').innerText(), /No campaign progress or rewards/);
      assert.deepEqual(await page.evaluate(() => {
        const check = __app._canRematchSiege;
        return [{ netMode: true }, { replay: {} }, { _shareLobby: {} }, { mpRole: 'guest' },
          { lobby: { game: {} } }, { _customBattle: false }, { _seedRun: true }].filter(overrides =>
            check.call(Object.assign(Object.create(__app), overrides), __app.game));
      }), []);
    };
    const difficulty = touch ? 'normal' : 'brutal';
    const first = await start('#cu-siege', difficulty);
    await finish(false);
    assert.ok(await page.locator('#b-siege-harder').isHidden());
    const buttons = ['#b-siege-rematch', '#b-share-replay', '#b-restart'];
    await inspect('loss', buttons);
    const rematch = await start('#b-siege-rematch', difficulty);
    assert.notEqual(rematch, first);
    await finish(true);
    if (touch) {
      assert.equal(await page.locator('#b-siege-harder').innerText(), 'Try Brutal');
      await inspect('win', [...buttons, '#b-siege-harder']);
      assert.notEqual(await start('#b-siege-harder', 'brutal'), rematch);
      await finish(true);
    }
    assert.ok(await page.locator('#b-siege-harder').isHidden());
    await press('#b-restart');
    await page.locator('#cu-join').waitFor();
    assert.equal(await page.locator('#cu-rules').inputValue(), 'siege');
    assert.equal(await page.locator('.custom-map-row.selected b').innerText(), 'Iron Rain — The Long Siege');
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
