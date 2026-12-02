import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { finiteMapFixtures, inventoryMap } from './map-site-inventory.mjs';
import { startReviewServer } from './playability-static-server.mjs';

const output = process.env.QA_OUTPUT || '/tmp/zillions-map-site-captures';
const device = process.env.QA_DEVICE || 'desktop';
const view = process.env.QA_VIEW || 'approach';
const built = process.env.QA_BUILT === '1';
const seed = 2564382;
assert.ok(['desktop', 'phone'].includes(device), 'QA_DEVICE must be desktop or phone');
assert.ok(['site', 'approach'].includes(view), 'QA_VIEW must be site or approach');
const phone = device === 'phone';
const viewport = phone ? { width: 393, height: 852 } : { width: 1280, height: 800 };
const mapFilter = new Set((process.env.QA_MAPS || '').split(',').filter(Boolean));
const siteFilter = new Set((process.env.QA_SITES || '').split(',').filter(Boolean));
const rows = finiteMapFixtures({ local: process.env.QA_LOCAL === '1' }).filter(({ level, mode }) =>
  (!mapFilter.size || mapFilter.has(String(level)) || mapFilter.has(`${mode}-${level}`))
  && (!built || mode !== 'labyrinth'));
assert.ok(rows.length, 'No maps selected');

const key = ({ level, mode, site }) => `${mode}-${level}-${site}`;
const reference = process.env.QA_ANCHORS_JSON
  ? JSON.parse(await readFile(process.env.QA_ANCHORS_JSON, 'utf8')) : null;
if (reference) {
  assert.equal(reference.device, device, 'Reference viewport device must match');
  assert.deepEqual(reference.viewport, viewport, 'Reference viewport must match');
  assert.equal(reference.view, view, 'Reference view must match');
  assert.equal(reference.built, built, 'Reference build state must match');
}
const referenceAnchors = new Map(reference?.images.map(item => [key(item), item]) || []);
const directory = join(output, device);
await mkdir(directory, { recursive: true });
const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const evidence = {
  revision: process.env.QA_REVISION || null, referenceRevision: reference?.revision ?? null, seed, device, viewport, view, built,
  attempted: [], images: [], failures: [], errors: [],
};
const save = () => writeFile(join(directory, 'index.json'), JSON.stringify(evidence, null, 2) + '\n');

function anchorFor(planned, inventory, site) {
  if (view !== 'approach') return { focus: [site.x, site.z], anchor: 'site center' };
  const approach = planned?.cameraApproach;
  if (approach) return { focus: approach.at.map(value => value + 0.5), anchor: `approach to ${approach.gate}` };
  const primary = planned?.approaches?.primary;
  if (primary) return { focus: [primary.x + 0.5, primary.z + 0.5], anchor: 'terrain approach' };
  const gate = planned?.gates.find(gate => gate.walkable)?.at;
  if (gate) return { focus: [gate[0] + 0.5, gate[1] + 0.5], anchor: 'planned gate' };
  if (inventory.landform === 'lane_test') return {
    focus: [site.x + (site.x < 24 ? 8 : -8), site.z], anchor: 'central lane',
  };
  return { focus: [site.x, site.z], anchor: 'site center' };
}

async function start(page, { level, mode, custom }) {
  return page.evaluate(async ({ level, mode, custom, seed }) => {
    const app = window.__app;
    app._skipMissionIntro = true;
    app._forcedSeed = seed;
    app.ui.selectedLevel = level;
    app.ui.selectedMode = mode;
    app.ui._customBattle = !!custom;
    // A batch skips the return to menu that clears the last match's feed.
    app.ui.root.querySelector('#messages')?.replaceChildren();
    await app.startGame('normal', 'scott');
    if (app.game?.levelId !== level || app.game?.mode !== mode) throw Error(`wrong deployment ${mode}-${level}`);
    app.paused = true;
    app._finishMissionIntro();
    app._coach = null;
    app.ui.hideCoach();
    app._pendingLessons = false;
    app.autosaveT = Infinity;
    if (mode === 'labyrinth') {
      const hero = app.myHero();
      return [{ id: 'entry', x: hero.x, z: hero.z }];
    }
    return app.map.sites.map((site, index) => ({
      id: site.referenceId || `site-${index + 1}`, index, x: Math.floor(site.x) + 0.5, z: Math.floor(site.z) + 0.5,
    }));
  }, { level, mode, custom, seed });
}

async function prepare(page, site, focus) {
  return page.evaluate(async ({ site, focus, seed, built }) => {
    const app = window.__app;
    const [x, z] = focus;
    let damage = null;
    if (built && !app.game.level.laneTest) {
      const { Game } = await import('/src/game.js');
      const { level, levelId, mode, culture } = app.game;
      const survey = app.map.referenceStudy;
      if (!survey) {
        const { GameMap } = await import('/src/map.js');
        app.map = new GameMap(level.seed, level.theme, { size: level.size, nests: level.nests });
      }
      const game = new Game(app.map, 'normal', 'scott', null, levelId, mode, { rngSeed: seed, culture, builderOpening: true });
      Object.assign(game.heroes[0], { x: site.x, z: site.z });
      game.foundCity(site.index);
      if (game.site !== site.index || !game.hq) throw Error(`fixture could not found ${site.id}`);
      for (const plot of game.plots) {
        if (['wall', 'tower', 'farm', 'mill', 'mine'].includes(plot.kind) && plot.tier === 0) game._construct(plot, true);
      }
      const distance = building => (building.cx - x) ** 2 + (building.cz - z) ** 2;
      const panel = game.buildings.filter(b => b.alive && b.kind === 'wall' && !b.gate)
        .sort((a, b) => distance(a) - distance(b) || a.id - b.id)[0];
      if (panel) {
        game._damageBuilding(panel, Math.ceil(panel.maxHp * 0.6));
        damage = { at: [panel.cx, panel.cz], hp: panel.hp, maxHp: panel.maxHp, plot: panel.plotId };
      }
      game.events.length = 0;
      app.game = game;
      app.ui.root.querySelector('#messages')?.replaceChildren();
      app.ui.msgSeen = 0;
      app._clearWorldMeshes();
      app._clearNodeMarkers();
      const pad = app.map.sites[site.index];
      app.plaza = app._buildPlaza(pad.x, pad.z);
      app.scene.add(app.plaza);
      if (game.soloCastleExpansion) app._makeSiteMarkers();
      if (!survey) {
        app.scene.remove(app.terrain);
        app._disposeObject3D(app.terrain);
        app.terrain = app.map.buildTerrain();
        app.scene.add(app.terrain);
        app._rememberCulledProps(app.terrain);
        app.map.drawMinimap(document.getElementById('minimap-base'));
        app._applyPresentation();
      }
      app._setupFogOfWar();
      app.shake = 0;
    }
    const hero = app.myHero();
    const nearest = app.game._reseat(x, z);
    if (!nearest) throw Error(`no walkable camera anchor near ${x},${z}`);
    [hero.x, hero.z] = nearest;
    app.focus.set(x, 0, z);
    app.camDist = app.game.level.laneTest ? 32 : 42;
    app._camDistTarget = null;
    app._recenter = false;
    app._cameraPinned = true;
    app._loadingZoom = false;
    app.ui.update(app.game, app.myPlayer);
    return {
      frame: app.renderer.info.render.frame, hero: nearest, zoom: app.camDist, phase: app.game.phase,
      buildings: app.game.buildings.length, damage,
    };
  }, { site, focus, seed, built });
}

try {
  const page = await browser.newPage({ viewport, hasTouch: phone, isMobile: phone, deviceScaleFactor: 1 });
  page.on('pageerror', error => evidence.errors.push(error.message));
  if (process.env.QA_LOCAL === '1') await page.addInitScript(() => { window.__castleThreeSeatPreview = true; });
  await page.goto(server.url + '/?assetBase=');
  await page.waitForFunction(() => window.__app?.assetsLoaded, null, { timeout: 120_000 });
  for (const row of rows) {
    try {
      const inventory = inventoryMap(row);
      const sites = await start(page, row);
      for (const site of sites.filter(({ id }) => !siteFilter.size || siteFilter.has(id))) {
        const item = { ...row, site: site.id };
        evidence.attempted.push(item);
        try {
          const planned = inventory.sites.find(({ id }) => id === site.id);
          const prior = referenceAnchors.get(key(item));
          if (reference && !prior) throw Error('Reference capture did not record this site');
          const { focus, anchor } = prior || anchorFor(planned, inventory, site);
          const state = await prepare(page, site, focus);
          await page.waitForFunction(frame => window.__app.renderer.info.render.frame >= frame + 3, state.frame,
            { timeout: 90_000, polling: 100 });
          const file = `${row.mode}-${row.level}-${site.id}.jpg`;
          await page.screenshot({ path: join(directory, file), quality: 88, timeout: 90_000 });
          evidence.images.push({ ...item, file, anchor, focus, ...state });
          console.log(device, file);
        } catch (error) {
          evidence.failures.push({ ...item, error: error.message });
          console.error(device, item, error.message);
        }
        await save();
      }
    } catch (error) {
      evidence.failures.push({ ...row, error: error.message });
      console.error(device, row, error.message);
    }
  }
  assert.ok(evidence.attempted.length, 'No sites matched the capture filter');
  assert.equal(evidence.failures.length, 0, JSON.stringify(evidence.failures));
  assert.equal(evidence.errors.length, 0, evidence.errors.join('\n'));
} finally {
  await save();
  await browser.close();
  await server.close();
}
