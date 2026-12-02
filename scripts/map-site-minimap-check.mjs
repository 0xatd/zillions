import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const routeFile = process.env.QA_ROUTES_JSON || '/tmp/zillions-squad-routes.json';
const { seed, results } = JSON.parse(await readFile(routeFile, 'utf8'));
const recording = process.env.QA_RECORD_ROUTE;
const directory = process.env.QA_OUTPUT || '/tmp/zillions-map-route-clips';
const routes = results.filter(result => result.level === 1000003 && result.command?.t === 'uorder'
  && (!recording || result.link === recording));
if (recording) await mkdir(directory, { recursive: true });
assert.ok(routes.length, 'Provide the three Iron Rain priority route results');
const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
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
      for (const wall of game.plots.filter(plot => plot.kind === 'wall' && plot.tier === 0)) game._construct(wall, true);
      const camp = game.plots.find(plot => plot.kind === 'camp_militia') || game.plots.find(plot => plot.kind === 'camp_ranger');
      game._construct(camp, true);
      game.zombies.length = 0;
      game._updateSiege = () => {};
      game._updateCamps = () => {};
      game.exec({ t: 'builderPause', p: 0, on: true });
      game.events.length = 0;
      app.game = game;
      app._clearWorldMeshes();
      app._clearNodeMarkers();
      app._setupFogOfWar();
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
      const unit = game.units.find(unit => ids.includes(unit.id));
      app.focus.set(unit.x, 0, unit.z);
      app.camDist = 42;
      app._camDistTarget = null;
      app._cameraPinned = true;
      app._recenter = false;
      return {
        ids, rgba, x: rect.left + rect.width * x / app.map.size, y: rect.top + rect.height * z / app.map.size,
        tolerance: Math.max(app.map.size / rect.width, app.map.size / rect.height),
      };
    }, { link: route.link, goal: route.goal, seed });
    assert.deepEqual(expected.rgba, route.minimap.goal.rgba, `${route.link} base minimap pixel`);
    const frames = [];
    const screencast = recording ? await page.context().newCDPSession(page) : null;
    if (screencast) {
      screencast.on('Page.screencastFrame', ({ data, sessionId }) => {
        frames.push(data);
        void screencast.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
      });
      await screencast.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 1152, maxHeight: 720 });
    }
    await page.mouse.click(expected.x, expected.y, { button: 'right' });
    const order = await page.evaluate(() => window.__app.auditCommands.find(command => command.t === 'uorder'));
    assert.ok(order, `${route.link} minimap click sent no squad order`);
    assert.deepEqual(order.ids, expected.ids, route.link);
    assert.ok(Math.abs(order.x - route.goal[0]) <= expected.tolerance
      && Math.abs(order.z - route.goal[1]) <= expected.tolerance, `${route.link} minimap order went to ${order.x},${order.z}`);
    if (recording) {
      const movement = await page.evaluate(async ({ ids, goal }) => {
        const { SIM_DT } = await import('/src/config.js');
        const app = window.__app, game = app.game;
        const squad = game.units.filter(unit => ids.includes(unit.id));
        app.paused = true;
        const slots = squad.map(unit => [unit.holdX, unit.holdZ]);
        const initial = squad.map(unit => [unit.x, unit.z]);
        const [x, z] = goal;
        let settled = 0;
        for (let frame = 0; frame < 240; frame++) {
          await new Promise(requestAnimationFrame);
          for (let tick = 0; tick < 4; tick++) game.update(SIM_DT);
          const n = squad.length;
          const cx = squad.reduce((sum, unit) => sum + unit.x, 0) / n;
          const cz = squad.reduce((sum, unit) => sum + unit.z, 0) / n;
          app.focus.x += (cx - app.focus.x) * 0.18;
          app.focus.z += (cz - app.focus.z) * 0.18;
          if (squad.every((unit, i) => !unit.dead && Math.hypot(unit.x - slots[i][0], unit.z - slots[i][1]) <= 1.42)) settled++;
          else settled = 0;
          if (settled >= 14) break;
        }
        return {
          initial, slots, finish: squad.map(unit => [unit.x, unit.z]),
          seconds: game.time, settled, exactGoal: [x, z],
        };
      }, { ids: expected.ids, goal: route.goal });
      assert.ok(movement.settled >= 14, `${route.link} did not settle at its assigned slots: ${JSON.stringify(movement)}`);
      await screencast.send('Page.stopScreencast');
      assert.ok(frames.length >= 12, `Only ${frames.length} rendered route frames`);
      const framesDir = join(directory, 'frames');
      await mkdir(framesDir, { recursive: true });
      await Promise.all(frames.map((data, index) =>
        writeFile(join(framesDir, `${String(index).padStart(4, '0')}.jpg`), Buffer.from(data, 'base64'))));
      await writeFile(join(directory, 'route-recording.json'), JSON.stringify({
        link: route.link, revision: process.env.QA_REVISION || null, frames: frames.length, movement,
      }, null, 2) + '\n');
    }
    console.log('PASS', route.link, 'goal pixel', route.minimap.goal.rgba.join(','), 'order', order.x, order.z);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
