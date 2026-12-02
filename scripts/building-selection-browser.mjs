import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
await page.addInitScript(() => {
  localStorage.setItem('zillions_keybinds', JSON.stringify({ v: 2, feelV: 3, feel: { lockMouse: false } }));
});
const frame = async () => {
  const tick = await page.evaluate(() => __app.renderer.info.render.frame);
  await page.waitForFunction(tick => __app.renderer.info.render.frame > tick, tick);
};
const current = page.locator('#battle-selection-summary');
const rect = page.locator('#select-box');

async function found(ref) {
  await page.evaluate(ref => {
    const app = __app, game = app.game;
    const index = app.map.sites.findIndex(site => site.referenceId === ref);
    const site = app.map.sites[index];
    app._finishMissionIntro();
    app._pendingLessons = false;
    app.ui.hideCoach();
    app.paused = true;
    game.zombies = [];
    Object.assign(app.myHero(), { x: site.x, z: site.z + 2 });
    game.foundCity(index);
    game.gold = 5000;
    app._cameraPinned = false;
    app._recenter = false;
    app.camDist = app._camDistTarget = 55;
    app.focus.set(site.x, 0, site.z + 4);
  }, ref);
  await frame();
}

async function wallPoints(gates) {
  return page.evaluate(gates => {
    const app = __app, game = app.game;
    const canvas = app.canvas.getBoundingClientRect();
    const source = game.plots.filter(plot => plot.ruinSection && !!plot.gate === gates && !plot.work);
    const points = [];
    for (const plot of source) {
      for (const [x, z] of plot.tiles) {
        const point = app._projectSelectionPoint(x + .5, z + .5, .36, canvas);
        if (point.behind || document.elementFromPoint(point.x, point.y) !== app.canvas) continue;
        if (app._plotUnderPointer({ clientX: point.x, clientY: point.y }, { exactOnly: true })?.id !== plot.id) continue;
        points.push({ ...point, id: plot.id, name: plot.name, section: app._authoredWardSelection(plot) });
        break;
      }
    }
    return points;
  }, gates);
}

async function drag(start, end) {
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 7 });
  await rect.waitFor({ state: 'visible' });
  await page.mouse.up();
}

async function selectFortifications(gates) {
  const points = await wallPoints(gates);
  assert.ok(points.length >= 2, 'at least two independently pickable sections');
  verifyDrag: for (const start of points) for (const other of points) {
    if (start === other) continue;
    const end = {
      x: other.x + Math.sign(other.x - start.x || 1) * 22,
      y: other.y + Math.sign(other.y - start.y || 1) * 22,
    };
    if (await page.evaluate(({ start, end, gates }) => {
      const ids = __app._buildingsInBox({ x0: start.x, y0: start.y, x1: end.x, y1: end.y }, gates ? 'gate' : 'wall');
      return ids.some(id => id !== start.id);
    }, { start, end, gates })) {
      await drag(start, end);
      break verifyDrag;
    }
  }
  const selected = await page.evaluate(() => [...__app._buildingSelection]);
  assert.ok(selected.length >= 2);
  assert.equal(await page.evaluate(({ selected, gates }) => selected.every(id => {
    const plot = __app.game.plots.find(plot => plot.id === id);
    return plot.kind === 'wall' && !!plot.gate === gates;
  }), { selected, gates }), true);
  return selected;
}

async function orderGroup(mode, ids) {
  const button = page.locator(`#battle-details [data-build-group][data-mode="${mode}"]:enabled`).first();
  await button.waitFor({ state: 'visible' });
  const gold = await page.evaluate(() => __app.game.gold);
  const cost = Number(await button.getAttribute('data-cost'));
  await button.click();
  await page.waitForFunction(({ ids, mode }) => ids.every(id => __app.game.plots.find(plot => plot.id === id).work?.mode === mode), { ids, mode });
  assert.equal(await page.evaluate(() => __app.game.gold), gold - cost);
}

try {
  await page.goto(server.url + '/?assetBase=');
  await page.locator('#a-play').click();
  await page.locator('.custom-map-row').filter({ hasText: 'The Long Siege' }).click();
  await page.locator('#cu-join').click();
  await page.waitForFunction(() => __app.game?.level.castleFlagship && !__app._preparingBattlefield, null, { timeout: 120000 });
  const site = process.env.QA_SITE || 'played-SW';
  await found(site);
  const heroPoint = await page.evaluate(() => {
    const app = __app, hero = app.myHero();
    return app._projectSelectionPoint(hero.x, hero.z, 1.3, app.canvas.getBoundingClientRect());
  });
  await page.mouse.click(heroPoint.x, heroPoint.y);
  await current.getByText(/Hero/).waitFor();
  assert.ok(await page.locator('#bigaction').isVisible(), 'controlled hero actions remain available');
  const troops = await page.evaluate(() => {
    const app = __app, game = app.game, hero = app.myHero();
    const candidates = [];
    for (let z = -8; z <= 9; z++) for (let x = 4; x <= 10; x++) {
      const pos = { x: hero.x + x, z: hero.z + z };
      if (game._safeTile(pos.x, pos.z) && !game.plots.some(plot => Math.hypot(plot.cx - pos.x, plot.cz - pos.z) < 2)) candidates.push(pos);
    }
    const start = candidates.find(pos => candidates.some(second => Math.hypot(second.x - pos.x, second.z - pos.z) >= 2));
    const second = candidates.find(pos => Math.hypot(pos.x - start.x, pos.z - start.z) >= 2);
    return [[start, 'soldier'], [second, 'ranger']].map(([pos, kind]) => {
      const unit = game._spawnUnit(kind, pos.x, pos.z);
      return app._projectSelectionPoint(unit.x, unit.z, .9, app.canvas.getBoundingClientRect());
    });
  });
  await drag({ x: Math.min(...troops.map(p => p.x)) - 14, y: Math.min(...troops.map(p => p.y)) - 14 },
    { x: Math.max(...troops.map(p => p.x)) + 14, y: Math.max(...troops.map(p => p.y)) + 14 });
  await current.getByText(/2 units/).waitFor();

  if (site === 'P21') {
    const target = (await wallPoints(false)).find(point => point.name.startsWith('Rake') && point.section.length > 1);
    assert.ok(target, 'the Rake wall can be clicked');
    const gate = (await wallPoints(true)).find(point => point.name.startsWith('Rake') && point.section.length > 1);
    assert.ok(gate, 'the Rake gate can be clicked');
    const gold = await page.evaluate(id => {
      const app = __app, plot = app.game.plots.find(candidate => candidate.id === id);
      Object.assign(app.myHero(), { x: plot.cx, z: plot.cz + 3 });
      return app.game.gold;
    }, target.id);
    await frame();
    await page.mouse.click(target.x, target.y);
    await page.waitForFunction(ids => ids.every(id => __app._buildingSelection.has(id))
      && __app._buildingFootprints?.mesh, target.section);
    assert.equal(await page.evaluate(() => __app.game.gold), gold, 'clicking a nearby curb opens the purchase instead of building one piece');
    await page.mouse.click(gate.x, gate.y);
    await page.waitForFunction(ids => ids.length === __app._buildingSelection.size
      && ids.every(id => __app._buildingSelection.has(id)), gate.section);
    assert.deepEqual(gate.section, target.section);
    await page.getByRole('button', { name: /Build whole section/ }).waitFor();
    await orderGroup('build', target.section);
    await page.evaluate(ids => {
      const game = __app.game;
      const time = Math.max(...game.plots.filter(plot => ids.includes(plot.id)).map(plot => plot.work.left));
      game._updatePlots(time + 1);
    }, target.section);
    assert.equal(await page.evaluate(ids => __app.game.plots.filter(plot => ids.includes(plot.id))
      .every(plot => plot.tier === 1 && __app.game.buildings.filter(building => building.plotId === plot.id).length === plot.tiles.length), target.section), true);
    await page.getByRole('button', { name: /Upgrade whole section/ }).waitFor();
    await orderGroup('upgrade', target.section);
    console.log(`${site} clicking either a wall or its gate selected, built, and upgraded ${target.section.length} parts as one section`);
  } else {
    const target = (await wallPoints(false)).find(point => point.section.length === 1);
    assert.ok(target, 'a single authored plot is independently pickable');
    await page.mouse.click(target.x, target.y);
    await page.waitForFunction(id => __app._buildPlotId === id, target.id);
    await current.getByText(target.name, { exact: false }).waitFor();
    const walls = await selectFortifications(false);
    await current.getByText(/wall sections/).waitFor();
    await orderGroup('build', walls);
    console.log(`${site} click selected ${target.name} and built ${walls.length} wall sections together`);

    await page.evaluate(() => {
      const game = __app.game;
      for (const gate of game.plots.filter(plot => plot.ruinSection && plot.gate)) game._construct(gate, true);
    });
    await frame();
    if (site === 'played-SW') {
      const gates = await selectFortifications(true);
      await current.getByText(/gates/).waitFor();
      await orderGroup('upgrade', gates);
      console.log(`Upgraded ${gates.length} gates together`);
    }
  }
  await page.locator('#battle-details-close').click();
  await current.waitFor({ state: 'hidden' });

  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
