// Local visual smoke. Open the real Play menu, then arrange representative
// world states so the art is judged at the same zoom and fog as live play.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const out = process.env.QA_OUTPUT || '/tmp/cinder-resource-visual';
await mkdir(out, { recursive: true });
const server = await startReviewServer();
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    headless: true,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.ZILLIONS_ASSET_BASE = location.origin;
    localStorage.setItem('zillions_graphics_quality', 'low');
  });
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.locator('#a-play').click();
  await page.locator('.custom-map-row').filter({ hasText: 'Cinder Wastes' }).click();
  await page.locator('#cu-join').click();
  await page.waitForFunction(() => window.__app?.game?.phase === 'found', null, { timeout: 60000 });
  await page.evaluate(() => {
    const app = window.__app;
    const game = app.game;
    app.missionIntro = null;
    app.ui.hideMissionIntro();
    app.pause();
    app.ui.suppressPauseVeil();
    game.foundCity(0, 0);
    const ore = game.nodes.find(node => node.name === 'Gilt Seam');
    const quarry = game.nodes.find(node => node.name === 'Stonecrop');
    for (const node of [ore, quarry]) {
      node.seen = true;
      node.owner = 'player';
    }
    game._construct(game.plots.find(plot => plot.nodeId === quarry.id), true);
    game.events.length = 0;
  });
  await page.waitForFunction(() => window.__app.nodeMarkers?.some(marker => marker.userData.beacon?.visible));

  const counts = await page.evaluate(() => window.__app.nodeMarkers.reduce((result, marker) => {
    const deposit = marker.children.find(object => object.name.endsWith('-deposit'));
    if (deposit) result[deposit.name] = (result[deposit.name] || 0) + 1;
    return result;
  }, {}));
  assert.deepEqual(counts, { 'cinder-ore-deposit': 4, 'cinder-quarry-deposit': 4 });

  const captures = [];
  async function capture(name, target, distance = 42) {
    await page.evaluate(({ target, distance }) => {
      const app = window.__app;
      const spot = typeof target === 'number' ? app.game.nests[target] : app.game.nodes.find(node => node.name === target);
      const hero = app.myHero();
      hero.x = spot.x;
      hero.z = spot.z;
      app._coach = null;
      app.ui.hideCoach();
      app._cameraPinned = false;
      app._recenter = false;
      app._camDistTarget = null;
      app.camDist = distance;
      app.focus.set(spot.x, app.map.groundY(spot.x, spot.z), spot.z);
    }, { target, distance });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.screenshot({ path: join(out, name + '.png'), timeout: 30000 });
    captures.push(name);
  }

  const hiveId = 2;
  async function collapseHive() {
    await page.evaluate(id => {
      const app = window.__app;
      window.hiveDisposed = false;
      const hive = app.nestMeshes.get(id);
      hive.children[0].geometry.addEventListener('dispose', () => { window.hiveDisposed = true; });
      app.game.nests[id].alive = false;
    }, hiveId);
    await page.waitForFunction(id => window.hiveDisposed
      && window.__app.nestMeshes.get(id)?.name === 'cinder-hive-ruin', hiveId);
  }

  await capture('ore-low', 'Gilt Seam');
  await capture('working-quarry-low', 'Stonecrop');
  await capture('active-hive-low', hiveId);
  await collapseHive();
  await capture('collapsed-hive-low', hiveId);
  await page.evaluate(() => {
    const game = window.__app.game;
    const node = game.nodes.find(node => node.name === 'Stonecrop');
    const plot = game.plots.find(plot => plot.nodeId === node.id);
    game._destroyBuilding(game.buildings.find(building => building.plotId === plot.id), true);
    game.events.length = 0;
  });
  await page.waitForFunction(() => window.__app.nodeMarkers.find(marker =>
    marker.userData.node.name === 'Stonecrop')?.userData.beacon.visible === false);
  await capture('ruined-quarry-low', 'Stonecrop');

  await page.evaluate(id => {
    const app = window.__app;
    const game = app.game;
    const node = game.nodes.find(node => node.name === 'Stonecrop');
    game._rebuildPlot(game.plots.find(plot => plot.nodeId === node.id));
    game.events.length = 0;
    game.nests[id].alive = true;
    app.applySettings({ quality: 'high' });
  }, hiveId);
  await page.waitForFunction(id => {
    const app = window.__app;
    return app.tacticalVisuals.quality === 'high' && app.nestMeshes.get(id)?.name === 'cinder-hive-active'
      && app.nodeMarkers.find(marker => marker.userData.node.name === 'Stonecrop')?.userData.beacon.visible;
  }, hiveId);
  await capture('ore-high', 'Gilt Seam');
  await capture('working-quarry-high', 'Stonecrop');
  await capture('active-hive-high', hiveId, 62);
  await collapseHive();
  await capture('collapsed-hive-high', hiveId, 62);
  assert.deepEqual(errors, []);
  await writeFile(join(out, 'result.json'), JSON.stringify({ errors, captures, counts }, null, 2));
  console.log(`Cinder visual checks passed. Captures at ${out}`);
} finally {
  await browser?.close();
  await server.close();
}
