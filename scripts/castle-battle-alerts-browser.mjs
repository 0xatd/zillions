// Reach a real bot match, then freeze the renderer and stage short-lived
// combat signals so mouse and touch checks always see the same front.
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
  const out = process.env.QA_OUTPUT;
  if (out) await mkdir(out, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(100000);
  await page.goto(server.url + '/?play=battles&quality=low&assetBase=', { waitUntil: 'domcontentloaded' });
  await page.click('#a-classic');
  await page.click('#a-bots');
  await page.click('#s-start');
  await page.waitForFunction(() => __app.game?.castleBotsV2 && !__app._startLock && !__app._loadingZoom && !__app.missionIntro);
  await page.click('#site-capture button');
  await page.waitForFunction(() => __app.game.heroes[0].orderKind === 'move' || __app.game.captureStatus(0));
  const { keep, size } = await page.evaluate(() => {
    const app = __app, g = app.game;
    app.renderer.setAnimationLoop(null);
    for (let i = 0; i < 900 && g.commanderBases.some((_, p) => !g.hqFor(p)); i++) g.update(1 / 30);
    const ally = g.hqFor(1);
    ally.hp = ally.maxHp * .8;
    ally.hitT = g.time;
    return { keep: [ally.cx, ally.cz], size: g.map.size };
  });
  const front = page.locator('.castle-alert');
  const focus = () => page.evaluate(() => [__app.focus.x, __app.focus.z]);
  const map = page.locator('#minimap-top');
  for (const [width, height] of [[1280, 720], [390, 844]]) {
    const commands = await page.evaluate(() => __app.game.inputLog.length);
    const touch = width < 500;
    await page.setViewportSize({ width, height });
    await page.evaluate(() => {
      const app = __app, g = app.game;
      g.time += .3;
      app.ui.update(g, 0);
      app.ui.drawMinimap(g, app.focus, 30, 0);
    });
    await front.waitFor();
    assert.match(await front.textContent(), /Ally.*80% HP/);
    if (out) await page.screenshot({ path: out + '/ally-' + width + '.jpg' });
    const rect = await map.boundingBox();
    const px = keep[0] * rect.width / size;
    const edge = { x: px + (px > rect.width / 2 ? -5 : 5), y: keep[1] * rect.height / size };
    const activate = touch ? 'tap' : 'click';
    await front[activate]();
    assert.deepEqual(await focus(), keep);
    await map[activate]({ position: { x: 3, y: 3 } });
    assert.notDeepEqual(await focus(), keep);
    await map[activate]({ position: edge });
    assert.deepEqual(await focus(), keep, 'a tap on the ring centers the exact Keep');
    assert.equal(await page.evaluate(() => __app.game.inputLog.length), commands, 'camera actions issue no orders');
    if (touch) continue;
    const x = rect.x + edge.x, y = rect.y + edge.y;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 3);
    await page.mouse.up();
    assert.notDeepEqual(await focus(), keep, 'dragging through a ring still pans freely');
    await map.click({ position: edge, button: 'right' });
    const order = await page.evaluate(() => __app.game.inputLog.at(-1)[1]);
    assert.equal(order.k, 'move');
    assert.ok(Math.abs(order.x - keep[0]) > 2, 'orders keep the unsnapped position');
  }
  await front.focus();
  assert.ok(await page.evaluate(() => {
    const app = __app, g = app.game, button = document.activeElement;
    g.hqFor(1).hp--;
    g.time += .3;
    app.ui.update(g, 0);
    return button === document.activeElement;
  }), 'damage updates preserve keyboard focus');
  await page.evaluate(() => {
    const app = __app, g = app.game;
    g.time += 5;
    app.ui.update(g, 0);
  });
  assert.equal(await front.count(), 0, 'quiet after the attack ends');
  // An ally brings a rival Keep into sight while our hero stays home.
  const prior = await page.evaluate(() => {
    const app = __app, g = app.game, target = g.hqFor(2);
    Object.assign(g.heroes[1], { x: target.cx, z: target.cz, raidSeat: 2 });
    g.time += .3;
    app.ui.update(g, 0);
    return g.inputLog.length;
  });
  assert.match(await front.textContent(), /Ally raid/);
  await front.tap();
  await page.evaluate(() => __app.ui.setHeroIndicator({ x: 130, y: 60, angle: 0, tiles: 75 }));
  assert.equal(await page.locator('#site-capture.held-site').isVisible(), false, 'the rival Keep is not labelled as home');
  const join = page.locator('#join-raid');
  if (out) await page.screenshot({ path: out + '/raid-phone.jpg' });
  await page.evaluate(() => { __app.game.heroes[1].raidSeat = null; });
  await join.tap();
  assert.equal(await page.evaluate(() => __app.game.inputLog.length), prior, 'a stale raid cannot issue an order');
  await page.evaluate(() => { __app.game.heroes[1].raidSeat = 2; });
  await join.tap();
  const order = await page.evaluate(() => __app.game.inputLog.at(-1)[1]);
  assert.equal(order.k, 'attack');
  assert.equal(order.rival, 2);
  await page.setViewportSize({ width: 844, height: 390 });
  for (const id of ['#b-menu', '#locate-keep']) {
    assert.ok(await page.locator(id).evaluate(button => {
      const { x, y, width, height } = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    }), id + ' is accessible in landscape');
  }
  assert.ok(await page.evaluate(async () => {
    const { buildShareReplay, openReplay, playReplayTo } = await import('/src/share-replay.js');
    const { rivalInView, setFogViewer } = await import('/src/fog-of-war.js');
    const app = __app;
    app.game.update(1 / 30);
    const session = openReplay(buildShareReplay(app.game));
    app.replay = session;
    playReplayTo(session, 5);
    const before = app.game = session.game;
    setFogViewer(before, app.myPlayer);
    app._seekReplay(2);
    app._advanceReplay(0);
    return app.game !== before && rivalInView(app.game, app.game.heroes[2])
      && !rivalInView(app.game, app.game.heroes[1]);
  }), 'rewinding keeps the local side and fog of war');
  assert.deepEqual(errors, []);
  console.log('Castle battle alerts, camera clicks, touch, drag and orders passed.');
} finally {
  await browser.close();
  await server.close();
}
