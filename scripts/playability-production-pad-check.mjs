// Local Chromium regression for closely spaced production foundations.
// CHROME_PATH=/usr/bin/chromium node scripts/playability-production-pad-check.mjs
// City founding and camera framing are fixtures. Each pad is opened through
// Chromium touch input at its exact projected ground center.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  for (const [level, kinds] of [
    [3, ['motor_pool', 'airfield']],
    [4, ['motor_pool']],
    [5, ['airfield']],
  ]) {
    const page = await browser.newPage({
      viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true,
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
    await page.goto(server.url + '/?quality=low', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__app?.ui);
    await page.evaluate(async id => {
      const app = window.__app;
      app.ui.selectedLevel = id;
      app.ui.selectedMode = 'campaign';
      app._skipMissionIntro = true;
      app._forcedSeed = 43;
      await app.startGame('normal', 'scott');
      app.game.foundCity(0, 0);
      app.paused = true;
      app._pendingLessons = false;
      app._coach = null;
      app.ui.hideCoach();
    }, level);

    for (const kind of kinds) {
      const pad = await page.evaluate(async plotKind => {
        const app = window.__app;
        const { Vector3 } = await import('/vendor/three.module.js');
        const plot = app.game.plots.find(item => item.kind === plotKind);
        if (!plot) throw new Error('Production pad did not generate: ' + plotKind);
        const ground = app.map.groundY(plot.cx, plot.cz);
        app._closeBuildPanel();
        app._cameraPinned = false;
        app._recenter = false;
        app.focus.set(plot.cx, ground, plot.cz);
        app.camDist = app._camDistTarget = 28;
        app.frame();
        app.frame();

        const point = new Vector3(plot.cx, ground + 0.08, plot.cz).project(app.camera);
        const rect = app.canvas.getBoundingClientRect();
        const x = rect.left + (1 + point.x) * rect.width / 2;
        const y = rect.top + (1 - point.y) * rect.height / 2;
        if (document.elementFromPoint(x, y) !== app.canvas) throw new Error('Production pad is behind HUD');
        return { id: plot.id, x, y };
      }, kind);

      await page.touchscreen.tap(pad.x, pad.y);
      await page.waitForFunction(id => window.__app._buildPlotId === id, pad.id);
      const card = page.locator('#build-card');
      await card.getByText(kind === 'airfield' ? 'Air Defense Pad' : 'Scout Motor Pool', { exact: true }).waitFor();
      console.log('Production foundation opens its own build card.', { level, kind, ...pad });
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
