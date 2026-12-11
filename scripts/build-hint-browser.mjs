// A nearby construction hint opens a preview. Only an explicit order may spend.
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
  if (process.env.QA_OUTPUT) await mkdir(process.env.QA_OUTPUT, { recursive: true });
  for (const [width, height, touch] of [[390, 844, true], [1366, 768, false]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
    page.setDefaultTimeout(120000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
    await page.goto(server.url + '/?quality=low', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__app?.ui);
    const target = await page.evaluate(async () => {
      const app = __app;
      const { CAULDRON_ID } = await import('/src/config.js');
      app.ui.selectedLevel = CAULDRON_ID;
      app.ui.selectedMode = 'survival';
      app._skipMissionIntro = true;
      await app.startGame('normal', 'sniper');
      app.renderer.setAnimationLoop(null);
      app.frame();
      window.paint = () => app._paintBuildCard(app.myHero());
      paint();
      window.fieldInputs = [];
      for (const event of ['pointerdown', 'pointerup', 'click']) {
        app.canvas.addEventListener(event, () => fieldInputs.push(event));
      }
      return app.game.buildTargetFor(app.myHero()).plot.id;
    });
    const hint = page.locator('#buildhint button');
    const preview = async () => {
      if (touch) await hint.tap();
      else await hint.click();
      await page.evaluate(() => paint());
    };
    const state = () => page.evaluate(() => ({
      id: __app._buildPlotId, open: __app._buildCardOpen, gold: __app.game.gold, events: fieldInputs,
    }));
    const initial = await state();
    assert.match(await hint.innerText(), /View House[\s\S]*Build Cottage · 12 gold/);
    assert.equal(await hint.locator('kbd').isVisible(), !touch);
    if (process.env.QA_OUTPUT) await page.screenshot({ path: process.env.QA_OUTPUT + '/' + width + '.png' });
    // Change the target between paint and activation. Neither the old plot
    // nor a replacement may open, and no click may reach the game canvas.
    await page.evaluate(id => {
      const plot = __app.game.plots.find(p => p.id === id);
      plot.work = { mode: 'build' };
      window.releasePlot = () => { plot.work = null; paint(); };
    }, target);
    await preview();
    assert.deepEqual(await state(), initial);
    await page.evaluate(() => releasePlot());
    await preview();
    assert.deepEqual(await state(), { ...initial, id: target, open: true });
    assert.equal(await hint.isVisible(), false);
    if (touch) await page.locator('[data-build-close]').tap({ timeout: 12000 });
    else await page.keyboard.press('Escape');
    await page.evaluate(() => paint());
    assert.deepEqual(await state(), initial);
    assert.equal(await hint.isVisible(), true);
    await page.keyboard.press('b');
    assert.deepEqual(await state(), { ...initial, id: target, open: true });
    assert.deepEqual(errors, []);
    console.log(width + ': stale hint ignored, preview and cancellation preserve gold, B opens the same plot.');
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
