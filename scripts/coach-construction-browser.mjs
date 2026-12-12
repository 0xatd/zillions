// Recreate the two transient lesson states without waiting for a random wave.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--enable-unsafe-swiftshader'] });
try {
  for (const [width, height, touch] of [[1280, 800, false], [390, 844, true], [844, 390, true]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
    await page.goto(server.url + '/?quality=low', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__app?.ui);
    await page.evaluate(async () => {
      const app = __app;
      app.ui._customBattle = true;
      app.ui.selectedLevel = 1;
      app.ui.selectedMode = 'campaign';
      app._skipMissionIntro = true;
      await app.startGame('normal', 'sniper');
      app.renderer.setAnimationLoop(null);
      app._openOpeningLessons();
      const game = app.game;
      game.foundCity(0, 0);
      app._updateTutorial(0);
    });
    const action = page.locator('#coach-action');
    const checkAction = async (label) => {
      assert.equal(await action.innerText(), label);
      assert.ok(await action.evaluate(button => {
        const { x, y, width, height } = button.getBoundingClientRect();
        return [0.1, 0.5, 0.9].every(fraction =>
          button.contains(document.elementFromPoint(x + width * fraction, y + height / 2)));
      }), `${width}×${height} obscured ${label}`);
      if (process.env.QA_OUTPUT) await page.screenshot({ path: `${process.env.QA_OUTPUT}/${width}-${label}.jpg` });
      if (touch) await action.tap();
      else await action.click();
      assert.ok(await page.locator('#build-card').isVisible());
    };
    const balance = await page.evaluate(() => __app.game.gold);
    await checkAction('View Militia Camp');
    assert.equal(await page.evaluate(() => __app.game.gold), balance);
    await page.evaluate(async () => {
      const app = __app, game = app.game;
      const plot = game.plots.find(p => p.id === app._buildPlotId);
      if (plot.kind !== 'camp_militia' || plot.work) throw Error('Expected an idle Militia Camp site');
      app._closeBuildPanel();
      app.ui.showBuildCard(null);
      game.exec({ t: 'raise', p: 0, id: plot.id });
      const { SIM_DT } = await import('/src/config.js');
      for (let tick = 0; tick < 0.3 / SIM_DT; tick++) game.update(SIM_DT);
      app._updateTutorial(0);
    });
    await checkAction('View construction');
    await page.evaluate(() => {
      const app = __app, game = app.game;
      const plot = game.plots.find(p => p.id === app._buildPlotId);
      app._closeBuildPanel();
      game._finishWork(plot);
      game.buildings.find(b => b.plotId === plot.id).hp *= 0.3;
      const hero = app.myHero();
      hero.skillPoints = 1;
      app.ui._updateUpgradePanel(game, hero);
      app.ui.showBuildCard(null);
      app.ui.showBuildHint('Press B to upgrade Stone Keep · 56 gold');
      app._updateTutorial(0);
    });
    await checkAction('Open Repair');
    assert.deepEqual(errors, []);
    console.log(width, height, 'construction and repair actions reachable');
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
