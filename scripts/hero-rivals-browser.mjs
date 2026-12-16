// Real pointer events in a local bot game, with a staged skirmish held still
// across viewport changes. No click below is synthesized by invoking a handler.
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
  const id = await page.evaluate(async () => {
    const a = __app, g = a.game;
    a.renderer.setAnimationLoop(null);
    a.paused = true;
    for (let i = 0; i < 1200 && g.commanderBases.some((_, p) => !g.hqFor(p)); i++) g.update(1 / 30);
    if (!g.hqFor(0) || !g.hqFor(2)) throw Error('Scout did not reach a Keep');
    const { Vector3 } = await import('/vendor/three.module.js');
    const hero = g.heroes[0], rival = g.heroes[2];
    const site = g.map.sites.find(s => g._safeTile(s.x, s.z) && g._safeTile(s.x - 2, s.z)
      && g.buildings.every(b => Math.hypot(b.cx - s.x, b.cz - s.z) > 12));
    Object.assign(hero, { x: site.x - 2, z: site.z });
    Object.assign(rival, { x: site.x, z: site.z });
    g.zombies = [];
    a._cameraPinned = a._recenter = false;
    a.focus.set(rival.x, a.map.groundY(rival.x, rival.z), rival.z);
    a.camDist = a._camDistTarget = 26;
    window.rivalPoint = () => {
      a.frame();
      a.frame();
      const world = new Vector3(rival.x, a.map.groundY(rival.x, rival.z) + 1.3, rival.z);
      const at = world.clone().project(a.camera);
      const clientX = (1 + at.x) * innerWidth / 2, clientY = (1 - at.y) * innerHeight / 2;
      if (document.elementFromPoint(clientX, clientY) !== a.canvas) throw Error('Rival obscured by HUD');
      return { clientX, clientY };
    };
    return rival.id;
  });
  const attack = page.locator('[data-attack-enemy="' + id + '"]');
  const priority = page.locator('[data-focus-enemy="' + id + '"]');
  const command = () => page.evaluate(() => __app.game.inputLog.at(-1)[1]);
  const updateHud = () => page.evaluate(() => __app.ui.update(__app.game, 0));
  for (const [width, height] of [[1280, 720], [390, 844], [320, 656], [568, 320], [844, 390]]) {
    const touch = width !== 1280;
    await page.setViewportSize({ width, height });
    // CSS must follow orientation even before the next resize event. The
    // harness pauses the animation loop, so wait for the real projection and
    // DPR-scaled drawing buffer before manually drawing and picking a rival.
    assert.deepEqual(await page.evaluate(() => [__app.canvas.clientWidth, __app.canvas.clientHeight]), [width, height]);
    await page.waitForFunction(() => {
      const { camera, renderer, canvas } = __app, ratio = renderer.getPixelRatio();
      return camera.aspect === innerWidth / innerHeight
        && canvas.width === Math.floor(innerWidth * ratio)
        && canvas.height === Math.floor(innerHeight * ratio);
    }, undefined, { timeout: 5000 });
    const { clientX: x, clientY: y } = await page.evaluate(() => {
      const a = __app;
      a._clearSelection();
      a.game.exec({ t: 'hhalt', k: 'hold', p: 0 });
      return rivalPoint();
    });
    const before = await command();
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await updateHud();
    assert.deepEqual(await command(), before, 'inspection issued an order');
    if (out) await page.screenshot({ path: out + '/rival-' + width + '.jpg' });
    const geometry = await page.locator('.rival-inspect').evaluate(node => {
      const box = node.parentNode.getBoundingClientRect();
      return [...node.querySelectorAll('button')].map(button => {
        const b = button.getBoundingClientRect();
        return [b.width, b.height, box.bottom - b.bottom, document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) === button];
      });
    }, undefined, { timeout: 3000 });
    console.log(width, geometry);
    for (const [w, h, spare, hit] of geometry) assert.ok(w >= 44 && h >= 44 && spare >= -1 && hit);
    assert.ok(await priority.isEnabled());
    const button = await priority.elementHandle();
    await page.evaluate(() => __app.game.heroes[2].hp--);
    await updateHud();
    assert.ok(await button.evaluate(el => el.isConnected), 'health refresh swallowed the button');
    if (touch) await priority.tap();
    else await priority.click();
    assert.deepEqual(await command(), { t: 'focus', p: 0, id });
    assert.equal(await page.evaluate(() => __app.myHero().focusId), id);
    await updateHud();
    if (touch) await attack.tap();
    else await page.mouse.click(x, y, { button: 'right' });
    const order = await command();
    assert.equal(order.k, 'attack');
    assert.equal(order.id, id);
    assert.ok(await page.evaluate(() => {
      const a = __app, rival = a.game.heroes[2];
      a._updateCombatCues();
      return a._combatCues.some(m => m.visible && m.position.x === rival.x && m.position.z === rival.z
        && m.material.color.getHex() === 0xffc44c);
    }), 'target ring missing');
  }
  const visibility = await page.evaluate(async () => {
    const a = __app, g = a.game, rival = g.heroes[2];
    const point = rivalPoint();
    const picksRival = () => a._pickPointer(point).unit?.id === rival.id;
    const exposed = picksRival();
    // Put a known opaque face across the camera ray. Test both terrain
    // and building occlusion without relying on the seed's art placement.
    const { Mesh, BoxGeometry, Vector3 } = await import('/vendor/three.module.js');
    const blocker = new Mesh(new BoxGeometry(2, 2, 2));
    blocker.position.copy(a.camera.position).lerp(new Vector3(rival.x, a.map.groundY(rival.x, rival.z) + 1.3, rival.z), .6);
    blocker.updateMatrixWorld();
    a.terrain.add(blocker);
    const behindLand = picksRival();
    blocker.removeFromParent();
    a.buildingMeshes.set(-1, { b: { alive: true }, mesh: blocker });
    const behindStructure = picksRival();
    a.buildingMeshes.delete(-1);
    blocker.geometry.dispose();
    blocker.material.dispose();
    const original = g.castleRelations.sides[2];
    g.castleRelations.sides[2] = g.castleRelations.sides[0];
    const allied = picksRival();
    g.castleRelations.sides[2] = original;
    a.ui.inspectUnit(g, rival, true);
    for (const unit of g.units) if (g.alliedUnits(unit, g.heroes[0])) Object.assign(unit, { x: 3, z: 3 });
    a.ui.update(g, 0);
    return { exposed, behindLand, behindStructure, allied, hidden: picksRival(), inspecting: !!a.ui._battlePanel };
  });
  assert.deepEqual(visibility, { exposed: true, behindLand: false, behindStructure: false, allied: false, hidden: false, inspecting: false });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
