// Exercise the actual Greenfall build buttons without Playwright scrolling a
// clipped control into view. Founding and plot selection are fixture setup.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const site = await startReviewServer();
const out = process.env.QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  for (const [width, height, touch] of [[1366, 768, false], [390, 844, true], [844, 390, true]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
    await page.goto(site.url + '/?quality=low', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__app?.ui);
    const initialGold = await page.evaluate(async () => {
      const app = __app;
      app.ui.selectedLevel = 1;
      app.ui.selectedMode = 'campaign';
      app._skipMissionIntro = true;
      app._forcedSeed = 43;
      await app.startGame('normal', 'scott');
      // Step simulation and paint explicitly so even slow renderers can inspect
      // a three-second order before the crew finishes it.
      app.renderer.setAnimationLoop(null);
      const game = app.game;
      game.foundCity(0, 0);
      const plot = game.plots.find(p => p.kind === 'house' && game.plotOffers(p).length);
      app._clearSelection();
      app._buildPlotId = plot.id;
      app._buildCardOpen = true;
      window.paint = () => {
        app._paintBattleSelectionSummary();
        app._paintBuildCard(app.myHero());
        app.ui.update(game, 0, { plotSelected: app._buildPlotId != null, canOrder: true });
      };
      window.work = () => {
        for (let i = 0; i < 900 && plot.work; i++) game.update(1 / 30);
        paint();
        return plot.tier;
      };
      app.frame();
      paint();
      return game.gold;
    });
    const check = async phase => {
      if (out) await page.screenshot({ path: `${out}/${width}-${phase}.png` });
      const blocked = await page.evaluate(() => {
        const selectors = '#build-card header, #build-card button, #build-card .bc-work, #buildbar button';
        return [...document.querySelectorAll(selectors)].filter(el => {
          const r = el.getBoundingClientRect();
          return !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
            || r.x < 0 || r.y < 0 || r.right > innerWidth || r.bottom > innerHeight;
        }).map(el => el.innerText);
      });
      assert.deepEqual(blocked, [], `${width} ${phase}: hidden controls ${blocked}`);
    };
    const press = async selector => {
      const { x, y, width, height } = await page.locator(selector).boundingBox();
      if (touch) await page.touchscreen.tap(x + width / 2, y + height / 2);
      else await page.mouse.click(x + width / 2, y + height / 2);
      await page.evaluate(() => paint());
    };
    const card = page.locator('#build-card');
    const action = page.locator('[data-upgrade-plot]');
    const summary = page.locator('#battle-selection-summary');
    await check('foundation');
    assert.ok(await page.locator('#actionbar').isVisible(), 'normal screens retain the hero row');
    assert.match(await summary.innerText(), /Manual orders/);
    assert.match(await card.innerText(), /Build Cottage/);
    assert.equal(await action.getAttribute('aria-label'), 'Build');
    const shortcut = card.locator('[data-build-choice] .bc-key');
    assert.equal(await shortcut.isVisible(), !touch);
    await press('[data-build-choice] small');
    await check('queue');
    assert.match(await summary.innerText(), /Player order/);
    assert.ok(await action.isDisabled());
    assert.ok(await page.evaluate(() => __app.game.gold) < initialGold);
    await press('[data-build-cancel]');
    assert.equal(await page.evaluate(() => __app.game.gold), initialGold);
    await press('[data-build-choice]');
    assert.equal(await page.evaluate(() => work()), 1);
    await check('upgrade');
    assert.equal(await action.getAttribute('aria-label'), 'Upgrade');
    await press('[data-upgrade-plot]');
    assert.equal(await page.evaluate(() => work()), 2);
    await check('complete');
    const camera = () => page.evaluate(() => [__app.focus.x, __app.focus.z, __app._cameraLock]);
    const beforeClose = await camera();
    await press('[data-build-close]');
    assert.ok(await card.isHidden());
    assert.ok(await page.evaluate(() => __app._heroIsOnlySelection()), 'Close returns hero control');
    assert.deepEqual(await camera(), beforeClose, 'Close keeps the chosen view');
    if (width === 390) {
      // Reuse the touch match and a branch-ready tower, switching between
      // both upgrade choices and refunding work already in progress.
      await page.evaluate(() => {
        const game = __app.game;
        const tower = game.plots.find(p => p.kind === 'tower' && p.tier === 0 && !game.plotLocked(p));
        game._construct(tower, true);
        game._construct(tower, true);
        game.gold = 500;
        window.inspectTower = () => {
          __app._selectBuildings([tower.id]);
          __app.frame();
          paint();
        };
      });
      for (const [w, h] of [[568, 320], [667, 375], [736, 414]]) {
        await page.setViewportSize({ width: w, height: h });
        await page.evaluate(() => inspectTower());
        const hero = page.locator('#actionbar');
        assert.ok(await hero.isHidden(), 'compact plot inspection at ' + w);
        assert.equal(await card.locator('[data-build-choice]:enabled').count(), 2);
        await check(w + '-branch');
        assert.ok((await card.boundingBox()).y > h / 2, 'keep the battlefield center visible');
        for (const branch of ['flame', 'ballista']) {
          await press('[data-build-choice="' + branch + '"]');
          const progress = await page.evaluate(async () => {
            const { placeCrewAtWork } = await import('/src/builders.js');
            const g = __app.game, tower = g.plots.find(p => p.id === __app._buildPlotId);
            placeCrewAtWork(g, g.builders, tower);
            g._updatePlots(0.5);
            paint();
            return tower.work.left < tower.work.time;
          });
          assert.ok(progress);
          await check(w + '-' + branch);
          await press('[data-build-cancel]');
          assert.equal(await page.evaluate(() => __app.game.gold), 500);
        }
        await press('[data-build-close]');
        assert.ok(await hero.isVisible() && await card.isHidden(), 'restore the hero row at ' + w);
        assert.ok(await page.evaluate(() => __app._heroIsOnlySelection()));
      }
      console.log('Compact landscape: two upgrades, work progress, refund and hero return passed.');
    }
    assert.deepEqual(errors, []);
    console.log(`${width}×${height} · Build, refund, rebuild, upgrade and close passed`);
    await page.close();
  }
} finally {
  await browser.close();
  await site.close();
}
