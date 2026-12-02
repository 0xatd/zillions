import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const routeFile = process.env.QA_ROUTES_JSON || '/tmp/zillions-squad-routes.json';
const { seed, results } = JSON.parse(await readFile(routeFile, 'utf8'));
const routes = results.filter(result => result.level === 1000003 && result.command?.t === 'uorder');
assert.ok(routes.length, 'Provide the three Iron Rain priority route results');
const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(server.url + '/?assetBase=');
  await page.waitForFunction(() => window.__app?.assetsLoaded, null, { timeout: 120_000 });
  await page.evaluate(async seed => {
    const app = window.__app;
    app._forcedSeed = seed;
    app._skipMissionIntro = true;
    app.ui.selectedLevel = 1000003;
    app.ui.selectedMode = 'campaign';
    app.ui._customBattle = true;
    await app.startGame('normal', 'scott');
    app._finishMissionIntro();
    app._pendingLessons = false;
    app._coach = null;
    app.ui.hideCoach();
    app.autosaveT = Infinity;
    const issue = app.issue.bind(app);
    app.auditCommands = [];
    app.issue = command => { app.auditCommands.push(command); return issue(command); };
  }, seed);

  for (const route of routes) {
    const expected = await page.evaluate(async ({ link, goal, seed }) => {
      const app = window.__app;
      const { Game } = await import('/src/game.js');
      const { levelId, mode, culture } = app.game;
      const game = new Game(app.map, 'normal', 'scott', null, levelId, mode, { builderOpening: true, culture, rngSeed: seed });
      game.foundCity(app.map.sites.findIndex(site => site.referenceId === link.split('>')[0]));
      const camp = game.plots.find(plot => plot.kind === 'camp_militia') || game.plots.find(plot => plot.kind === 'camp_ranger');
      game._construct(camp, true);
      game.zombies.length = 0;
      game._updateSiege = () => {};
      game.events.length = 0;
      app.game = game;
      app.paused = false;
      app.ui._minimapGame = game;
      app.auditCommands.length = 0;
      const ids = game.units.filter(unit => !unit.hero && unit.camp === camp.id).map(unit => unit.id);
      app._selection = new Set(ids);
      const base = document.querySelector('#minimap-base');
      const top = document.querySelector('#minimap-top');
      const rect = top.getBoundingClientRect();
      const [x, z] = goal;
      const rgba = Array.from(base.getContext('2d').getImageData(Math.floor(x), Math.floor(z), 1, 1).data);
      return {
        ids, rgba, x: rect.left + rect.width * x / app.map.size, y: rect.top + rect.height * z / app.map.size,
        tolerance: Math.max(app.map.size / rect.width, app.map.size / rect.height),
      };
    }, { link: route.link, goal: route.goal, seed });
    assert.deepEqual(expected.rgba, route.minimap.goal.rgba, `${route.link} base minimap pixel`);
    await page.mouse.click(expected.x, expected.y, { button: 'right' });
    const order = await page.evaluate(() => window.__app.auditCommands.find(command => command.t === 'uorder'));
    assert.ok(order, `${route.link} minimap click sent no squad order`);
    assert.deepEqual(order.ids, expected.ids, route.link);
    assert.ok(Math.abs(order.x - route.goal[0]) <= expected.tolerance
      && Math.abs(order.z - route.goal[1]) <= expected.tolerance, `${route.link} minimap order went to ${order.x},${order.z}`);
    console.log('PASS', route.link, 'goal pixel', route.minimap.goal.rgba.join(','), 'order', order.x, order.z);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
