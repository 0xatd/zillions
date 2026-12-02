import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const out = process.env.QA_OUTPUT || '/tmp/zillions-pearl-route-readability';
const stage = process.env.QA_STAGE || 'after';
mkdirSync(out, { recursive: true });
const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  for (const { name, viewport, ...devices } of [
    { name: 'desktop', viewport: { width: 1366, height: 768 } },
    { name: 'phone', viewport: { width: 780, height: 390 }, isMobile: true, hasTouch: true },
    { name: 'portrait', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  ].filter(({ name }) => !process.env.QA_VIEW || name === process.env.QA_VIEW)) {
    const page = await browser.newPage({ viewport, ...devices });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(server.url);
    await page.waitForFunction(() => window.__app?.ui);
    await page.evaluate(async () => {
      const app = window.__app;
      app.setFeel({ ...app.feel(), lockMouse: false });
      document.querySelector('#a-offline').click();
      app.ui._customBattle = true;
      app.ui.selectedLevel = 1000003;
      await app.startGame('normal', 'sniper');
      app.missionIntro = null;
      app.ui.hideMissionIntro();
      app.game.foundCity(app.map.sites.findIndex(site => site.referenceId === 'played-SW'));
      for (const plot of app.game.plots) {
        if (plot.ruinSection || plot.kind === 'tower') app.game._construct(plot, true);
      }
      app.game.heroes[0].x = 77.5;
      app.game.heroes[0].z = 223.5;
      app.paused = true;
    });
    const place = async (hero, focus, distance) => {
      const before = await page.evaluate(({ hero, focus, distance }) => {
        const app = window.__app;
        app._coach = null;
        app.ui.hideCoach();
        app.ui.hideMissionIntro();
        app.myHero().x = hero[0];
        app.myHero().z = hero[1];
        app._recenter = false;
        app._cameraPinned = false;
        app.camYaw = -.26;
        app.focus.set(focus[0], 0, focus[1]);
        app.camDist = app._camDistTarget = distance;
        return app.renderer.info.render.frame;
      }, { hero, focus, distance });
      await page.waitForFunction(before => window.__app.renderer.info.render.frame > before + 2, before);
      await page.mouse.move(viewport.width / 2, viewport.height / 3);
    };
    await place([77.5, 223.5], name === 'portrait' ? [78, 225] : [84, 229], name === 'phone' ? 47 : 54);
    await page.screenshot({ path: `${out}/${stage}-${name}-fork.png` });
    await place([100.5, 240.5], name === 'portrait' ? [100, 241] : [96, 239], name === 'phone' ? 45 : 52);
    await page.screenshot({ path: `${out}/${stage}-${name}-objective.png` });
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
