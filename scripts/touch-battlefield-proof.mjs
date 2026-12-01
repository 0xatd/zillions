// Developer smoke test with real Chromium touch input against the local game.
// CHROME_PATH=/usr/bin/chromium node scripts/touch-battlefield-proof.mjs
// Set TOUCH_COMBINED_ARMS=1 to exercise Barrow hero-only orders.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const combinedArms = process.env.TOUCH_COMBINED_ARMS === '1';
const out = process.env.QA_OUTPUT || '/tmp/zillions-touch-battlefield';
const viewport = process.env.TOUCH_PORTRAIT ? { width: 390, height: 844 } : { width: 844, height: 390 };
await mkdir(out, { recursive: true });
const server = await startReviewServer();
const browser = await chromium.launch({
  headless: true, executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({
    viewport, isMobile: true, hasTouch: true,
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
  if (process.env.TOUCH_BASE_REF) {
    for (const file of ['main', 'ui', 'first-run']) {
      const body = execFileSync('git', ['show', `${process.env.TOUCH_BASE_REF}:src/${file}.js`]);
      await page.route(`**/src/${file}.js`, route => route.fulfill({ contentType: 'application/javascript', body }));
    }
  }
  await page.goto(server.url + '/?quality=low', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__app?.ui);
  const opened = await page.evaluate(async (level) => {
    const app = window.__app;
    app.ui.selectedLevel = level;
    app.ui.selectedMode = 'campaign';
    app._forcedSeed = 43;
    app._skipMissionIntro = true;
    await app.startGame('normal', 'alexander');
    app.paused = true;
    app._openOpeningLessons();
    const { Vector3 } = await import('/vendor/three.module.js');
    const game = app.game;
    const canvas = app.canvas;
    window.touchEvents = [];
    for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'click']) {
      document.addEventListener(type, event => touchEvents.push({
        type, target: event.target === canvas ? 'view' : event.target.id || event.target.tagName,
        x: event.clientX, y: event.clientY, button: event.button,
        primary: event.isPrimary, pointer: event.pointerType,
      }), true);
    }
    const center = (x, z) => {
      app._cameraPinned = false;
      app._recenter = false;
      app.focus.set(x, app.map.groundY(x, z), z);
      app.camDist = app._camDistTarget = 38;
      app.frame();
      app.frame();
    };
    const screenAt = (x, z, lift = 0) => {
      const point = new Vector3(x, app.map.groundY(x, z) + lift, z).project(app.camera);
      return { x: Math.round((point.x + 1) * innerWidth / 2), y: Math.round((1 - point.y) * innerHeight / 2) };
    };
    const eventAt = ({ x, y }) => ({ clientX: x, clientY: y });
    // Chromium can snap a finger tap to a nearby HUD button, so require
    // clearance around the expected canvas hit.
    const clear = (x, y) => [[0, 0], [-24, 0], [24, 0], [0, -24], [0, 24]]
      .every(([dx, dy]) => document.elementFromPoint(x + dx, y + dy) === canvas);
    const blank = () => {
      const right = Math.floor(innerWidth * 0.83);
      const bottom = Math.floor(innerHeight * 0.63);
      const centerX = Math.floor(innerWidth / 2);
      const columns = [centerX, centerX - 19, centerX + 19, centerX - 38, centerX + 38,
        centerX - 57, centerX + 57, centerX + 76, centerX + 95].filter(x => x < right);
      for (let y = innerHeight > innerWidth ? 191 : 92; y < bottom; y += 13) for (const x of columns) {
        if (!clear(x, y)) continue;
        const event = eventAt({ x, y });
        if (app._plotUnderPointer(event) || app._siteUnderPointer(event) !== null) continue;
        const point = app._pickPointer(event);
        if (point.enemy || !point.ground || !app.map.isWalkable(Math.floor(point.ground.x), Math.floor(point.ground.z))) continue;
        const far = game.units.every(unit => {
          if (unit.dead) return true;
          const own = screenAt(unit.x, unit.z, unit.hero ? 1.3 : 0.9);
          return Math.hypot(x - own.x, y - own.y) > 32;
        });
        if (far) return { x, y, ground: point.ground };
      }
      throw Error('No open ground visible in the touch viewport');
    };
    center(game.hero.x, game.hero.z);
    window.touchProof = { center, screenAt, blank, canvas, eventAt, clear };
    return { start: [game.hero.x, game.hero.z], point: blank(), coarse: matchMedia('(pointer: coarse)').matches };
  }, combinedArms ? 4 : 1);
  assert.ok(opened.coarse, 'proof must use a coarse touch pointer');
  const orders = () => page.evaluate(() => __app.game.inputLog.map(([, command]) => command)
    .filter(command => ['horder', 'uorder'].includes(command.t)));
  const tap = ({ x, y }) => page.touchscreen.tap(x, y);
  await tap(opened.point);
  if (process.env.TOUCH_BASE_REF) {
    assert.deepEqual(await orders(), [], 'unfixed build must reproduce ignored touch movement');
    assert.deepEqual(await page.evaluate(() => touchEvents.filter(event => event.type !== 'click').map(event => event.target)),
      ['view', 'view'], 'the baseline tap must reach the battlefield');
    console.log('Baseline reproduces ignored blank-ground touch');
  } else {
    assert.match(await page.locator('#coach-body').textContent(), /tap open ground to move/i);
    const [move] = await orders();
    if (move?.t !== 'horder' || move.k !== 'move') {
      const trace = await page.evaluate(() => ({
        events: touchEvents, site: __app._buildSiteIdx, build: __app._buildPlotId,
        selected: [...__app._selection], overlay: document.querySelector('#overlay').className,
        focus: { x: __app.focus.x, z: __app.focus.z },
      }));
      await page.screenshot({ path: `${out}/move-failure.png` });
      throw Error(`Expected touch move at ${JSON.stringify(opened)}: ${JSON.stringify(trace)}`);
    }
    assert.ok(Math.hypot(move.x - opened.point.ground.x, move.z - opened.point.ground.z) < 0.1);
    const arrived = await page.evaluate(() => {
      const { game } = __app;
      for (let i = 0; i < 90; i++) game.update(1 / 30);
      return [game.hero.x, game.hero.z];
    });
    assert.ok(Math.hypot(arrived[0] - opened.start[0], arrived[1] - opened.start[1]) > 0.5);

    const drag = await page.context().newCDPSession(page);
    await drag.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: opened.point.x, y: opened.point.y }] });
    await drag.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: opened.point.x + 26, y: opened.point.y + 15 }] });
    await drag.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.equal((await orders()).length, 1, 'a drag must never become a move order');

    // Greenfall uses shared touch movement, not Iron Rain's automatic
    // occupation. Stage the hero on a free site for longer than its hold.
    const beforeClaim = await page.evaluate(() => {
      const g = __app.game, h = g.hero, s = g.map.sites[0];
      const previous = [h.x, h.z];
      g.exec({ t: 'horder', k: 'stop', p: 0 });
      h.x = s.x; h.z = s.z;
      for (let i = 0; i < 16 * 30; i++) g.update(1 / 30);
      const result = { level: g.levelId, phase: g.phase, held: !!g.hq,
        occupation: !!g.castleCapture, distance: Math.hypot(h.x - s.x, h.z - s.z) };
      [h.x, h.z] = previous; // Do not occlude the flag in the next actual tap.
      return result;
    });
    assert.equal(beforeClaim.level, 1);
    assert.ok(beforeClaim.distance < 8, 'hero remained at the free Greenfall site');
    assert.equal(beforeClaim.occupation, false);
    assert.equal(beforeClaim.phase, 'found');
    assert.equal(beforeClaim.held, false, 'holding the Greenfall site must not found a town');
    const flag = await page.evaluate(() => {
      const { center, screenAt } = touchProof;
      const site = __app.game.map.sites[0];
      center(site.x, site.z);
      return screenAt(site.x, site.z);
    });
    const beforeFlagOrders = (await orders()).length;
    await tap(flag);
    const claim = page.locator('#build-card [data-build-found]');
    await claim.waitFor({ state: 'visible' });
    assert.equal((await orders()).length, beforeFlagOrders, 'tapping a flag must open its panel');
    await claim.tap();
    await page.evaluate(() => {
      const app = __app;
      for (let i = 0; i < 900 && app.game.phase === 'found'; i++) {
        app.game.update(1 / 30);
        app._updateRideClaim();
      }
      app._paintBuildCard(app.myHero());
      app.frame();
    });
    assert.equal(await page.evaluate(() => __app.game.phase), 'live');

    const towerPoint = await page.evaluate(() => {
      const { center, screenAt, eventAt, clear } = touchProof;
      const app = __app;
      for (const plot of app.game.plots.filter(plot => plot.kind === 'tower')) {
        center(plot.cx, plot.cz);
        const point = screenAt(plot.cx, plot.cz, 0.1);
        if (clear(point.x, point.y)
          && app._plotUnderPointer(eventAt(point))?.id === plot.id) return point;
      }
      throw Error('No tower foundation is exposed to touch');
    });
    const beforePlot = (await orders()).length;
    await tap(towerPoint);
    await page.locator('#build-card [data-build-choice]').first().waitFor({ state: 'visible' });
    assert.equal((await orders()).length, beforePlot, 'a foundation tap must open the existing building panel');
    await page.locator('#build-card [data-build-close]').tap();

    const minimap = await page.locator('#minimap-top').boundingBox();
    const minimapTouch = (x, y) => ({ x: minimap.x + minimap.width * x, y: minimap.y + minimap.height * y });
    await drag.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [minimapTouch(0.35, 0.40)] });
    await drag.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [minimapTouch(0.60, 0.65)] });
    await drag.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const pan = await page.evaluate(() => ({ x: __app.focus.x / __app.map.size, z: __app.focus.z / __app.map.size }));
    assert.ok(Math.hypot(pan.x - 0.60, pan.z - 0.65) < 0.035, 'dragging the minimap still pans the camera');
    assert.equal((await orders()).length, beforePlot, 'minimap drags must not send orders');

    const enemy = await page.evaluate(() => {
      const { center, blank, screenAt } = touchProof;
      const { game } = __app;
      center(game.hq.cx, game.hq.cz);
      const point = blank().ground;
      const zombie = game._spawnZombie('walker', point.x, point.z, false);
      return { id: zombie.id, screen: screenAt(zombie.x, zombie.z, 0.9) };
    });
    const beforeAttack = (await orders()).length;
    await tap(enemy.screen);
    const attack = page.locator(`[data-attack-enemy="${enemy.id}"]`);
    await attack.waitFor({ state: 'visible' });
    const inspectedOrders = await orders();
    assert.equal(inspectedOrders.length, beforeAttack, JSON.stringify({
      message: 'the enemy tap must inspect without ordering', enemy,
      orders: inspectedOrders, events: await page.evaluate(() => touchEvents.slice(-10)),
    }));
    await page.screenshot({ path: `${out}/touch-enemy-inspector.png` });
    const attackBox = await attack.boundingBox();
    assert.ok(attackBox.height >= 44, 'Attack has a touch-sized target');
    await attack.tap();
    const pursuit = (await orders()).at(-1);
    assert.equal(pursuit.k, 'attack');
    assert.equal(pursuit.id, enemy.id);
    await page.locator('#battle-details-close').tap();

    const troop = await page.evaluate(isPilot => {
      const { center, screenAt, blank, canvas } = touchProof;
      const { game, map } = __app;
      if (isPilot) {
        center(game.hq.cx, game.hq.cz);
        const { x, z } = blank().ground;
        game._spawnUnit('soldier', x, z);
      }
      for (const unit of game.units.filter(unit => !unit.hero && !unit.dead)) {
        const point = screenAt(unit.x, unit.z, 0.9);
        if (document.elementFromPoint(point.x, point.y) === canvas
          && map.isWalkable(Math.floor(unit.x), Math.floor(unit.z))) return { id: unit.id, point };
      }
      throw Error('No troop is exposed to touch');
    }, combinedArms);
    await tap(troop.point);
    assert.equal(await page.evaluate(id => __app._selection.has(id), troop.id), !combinedArms);
    await page.locator('#battle-details').waitFor({ state: 'visible' });
    const squadDestination = await page.evaluate(() => touchProof.blank());
    await tap(squadDestination);
    const squadMove = (await orders()).at(-1);
    if (combinedArms) {
      assert.equal(squadMove.t, 'horder', 'an inspected troop does not take direct movement orders');
      assert.ok((await orders()).every(command => command.t !== 'uorder'));
    } else {
      assert.deepEqual({ type: squadMove.t, kind: squadMove.k, targets: squadMove.ids }, {
        type: 'uorder', kind: 'move', targets: [troop.id],
      }, JSON.stringify({ squadDestination, events: await page.evaluate(() => touchEvents.slice(-8)) }));
      assert.ok(await page.locator('#battle-details').isVisible(), 'the moved selection remains visible');
      await page.locator('#battle-details-close').tap();
    }

    const mousePoint = await page.evaluate(() => touchProof.blank());
    const beforeMouse = (await orders()).length;
    await page.mouse.click(mousePoint.x, mousePoint.y);
    assert.equal((await orders()).length, beforeMouse, 'an ordinary left click still only selects');
    await page.mouse.click(mousePoint.x, mousePoint.y, { button: 'right' });
    assert.equal((await orders()).length, beforeMouse + 1, 'right-click still sends a move order');
    assert.deepEqual(errors, []);
    await writeFile(`${out}/report.json`, JSON.stringify({ viewport, opened, move, arrived, beforeClaim, pursuit, squadMove, pan, errors }, null, 2));
  }
} finally {
  await browser.close();
  await server.close();
}
