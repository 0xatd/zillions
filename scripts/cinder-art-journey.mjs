import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const output = process.env.QA_OUTPUT || '/tmp/zillions-cinder-art';
await mkdir(output, { recursive: true });
const server = await startReviewServer();
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    headless: true,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.locator('#a-play').click();
  await page.locator('.custom-map-row').filter({ hasText: 'Cinder Wastes' }).click();
  await page.evaluate(() => {
    window.__app.profile.tutorialDone = true;
    window.__app._requestMatchTicket = async () => ({ ok: true, ticket: null, seed: 774488 });
  });
  await page.locator('#cu-join').click();
  await page.waitForFunction(() => window.__app?.game?.phase === 'found'
    && !window.__app._preparingBattlefield, null, { timeout: 60000 });

  const initial = await page.evaluate(async () => {
    const app = window.__app;
    const game = app.game;
    const { SIM_DT } = await import('/src/config.js');
    app.missionIntro = null;
    app.ui.hideMissionIntro();
    app._coach = null;
    app.ui.hideCoach();
    app.speed = 0;
    app._camDistTarget = null;
    app.camDist = 42;
    game.foundCity(0, 0);
    app._consumeEvents();
    app.shake = 0;
    // Arrange a completed perimeter for a visual test. Run the actual opening
    // waves and movement from that fixture without changing unit positions.
    for (const plot of game.plots.filter(plot => plot.kind === 'wall')) game._construct(plot, true);
    const keep = { x: game.hq.cx, z: game.hq.cz };
    const gates = game.plots.filter(plot => plot.gate && plot.role === 'rampart')
      .sort((a, b) => a.cx - b.cx);
    for (let step = 0; step < Math.round(85 / SIM_DT); step++) {
      game.update(SIM_DT);
      game.events.length = 0;
    }
    const toPoint = plot => ({ x: plot.cx, z: plot.cz });
    const wave = game.zombies.filter(zombie => zombie.wave && !zombie.dead);
    const west = toPoint(gates[0]);
    const east = toPoint(gates.at(-1));
    const nearbyWave = ({x, z}) => wave.filter(zombie => Math.hypot(zombie.x - x, zombie.z - z) < 13).length;
    return {
      keep, west, east,
      seconds: game.time, zoom: app.camDist, mapSeed: game.level.seed, matchSeed: game.rngSeed,
      waveCount: wave.length,
      westWave: nearbyWave(west), eastWave: nearbyWave(east),
      stateHash: app._stateHash(),
      hasLandingCourt: !!app.plaza?.getObjectByName('cinder-landing-court'),
    };
  });
  assert.equal(initial.mapSeed, 20303);
  assert.equal(initial.matchSeed, 774488);
  assert.ok(initial.westWave > 0 && initial.eastWave > 0, 'both first waves are present');
  if (process.env.QA_BASELINE) {
    assert.ok(initial.hasLandingCourt, 'the actual founding event mounted the Cinder landing court');
    const baseline = JSON.parse(await readFile(process.env.QA_BASELINE, 'utf8'));
    for (const key of ['keep', 'west', 'east', 'matchSeed', 'waveCount', 'westWave', 'eastWave', 'stateHash']) {
      assert.deepEqual(initial[key], baseline[key], `art preserves seeded match ${key}`);
    }
  }

  const setCamera = async (point) => {
    await page.evaluate(({x,z}) => {
      const app = window.__app;
      app._cameraPinned = false;
      app._recenter = false;
      app._keepPeek = null;
      if (app._pointer) app._pointer.in = false;
      app.focus.set(x, app.map.groundY(x, z), z);
    }, point);
    await page.waitForTimeout(400);
    const focus = await page.evaluate(() => ({ x: window.__app.focus.x, z: window.__app.focus.z }));
    assert.ok(Math.hypot(focus.x - point.x, focus.z - point.z) < 1, 'camera stays on the landmark');
  };
  for (const [name, point] of [['keep', initial.keep], ['west', initial.west], ['east', initial.east]]) {
    await setCamera(point);
    await page.screenshot({ path: join(output, `desktop-${name}.png`) });
  }
  await page.locator('#minimap-wrap').screenshot({ path: join(output, 'minimap.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [name, point] of [['west', initial.west], ['east', initial.east]]) {
    await setCamera(point);
    await page.screenshot({ path: join(output, `phone-${name}.png`) });
  }
  const hud = await page.locator('#actionbar').boundingBox();
  assert.ok(hud && hud.x >= 0 && hud.y >= 0 && hud.x + hud.width <= 390 && hud.y + hud.height <= 844,
    'phone action bar stays inside the viewport');
  assert.deepEqual(errors, []);
  await writeFile(join(output, 'result.json'), JSON.stringify({ ...initial, phoneHud: hud, errors }, null, 2));
  console.log(JSON.stringify({ output, ...initial, phoneHud: hud }));
} finally {
  await browser?.close();
  await server.close();
}
