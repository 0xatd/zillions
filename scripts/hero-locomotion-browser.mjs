import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const output = process.env.QA_OUTPUT || '/tmp';
const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('zillions_keybinds',
    JSON.stringify({ v: 2, feelV: 3, feel: { lockMouse: false } })));
  await page.goto(server.url + '/?assetBase=');
  await page.waitForFunction(() => __app.assetsLoaded);
  const groundPoint = (x, z) => page.evaluate(({ x, z }) => {
    const app = __app;
    return app._projectSelectionPoint(x, z, 0, app.canvas.getBoundingClientRect());
  }, { x, z });

  for (const key of ['sniper', 'tynor', 'draco', 'nightshed']) {
    await page.evaluate(async key => {
      const { LANE_TEST_ID } = await import('/src/lane-test.js');
      const app = __app;
      app._skipMissionIntro = true;
      app.ui.selectedLevel = LANE_TEST_ID;
      app.ui._customBattle = true;
      await app.startGame('normal', key);
      app._finishMissionIntro();
      app.paused = false;
      app.ui.hideCoach();
      app._pendingLessons = false;
      app.game.zombies = [];
      Object.assign(app.myHero(), { x: 22, z: 24, facing: 0 });
      app.focus.set(25, 0, 24);
      app.camDist = app._camDistTarget = 31;
      app.camYaw = .36;
      app._cameraPinned = false;
      app._recenter = false;
    }, key);
    await page.waitForFunction(key => {
      const app = __app, hero = app.myHero();
      return hero?.key === key && !app._preparingBattlefield
        && app.unitMeshes.get(hero.id)?.mesh.userData.heroArt === (key === 'nightshed' ? 'serpent' : 'marine');
    }, key);

    const target = await groundPoint(32, 24);
    await page.mouse.click(target.x, target.y, { button: 'right' });
    await page.waitForFunction(() => {
      const app = __app, hero = app.myHero();
      return hero.moving && app.unitMeshes.get(hero.id).locomotion?.blend > .55;
    }, null, { timeout: 10000 });
    const samples = await page.evaluate(async () => {
      const samples = [];
      for (let frame = 0; frame < 24; frame++) {
        await new Promise(resolve => requestAnimationFrame(resolve));
        const app = __app, hero = app.myHero(), rec = app.unitMeshes.get(hero.id);
        const { legs, phase } = rec.locomotion;
        samples.push({ phase, x: hero.x,
          feet: [legs.left.lift, legs.right.lift], tail: rec.mesh.userData.tynorSerpent?.run || 0 });
        if (samples.at(-1).x > samples[0].x + 2.6) break;
      }
      return samples;
    });
    await page.screenshot({ path: output + '/zillions-' + key + '-tactical-walk.png' });
    assert.ok(samples.at(-1).x > samples[0].x);
    assert.ok(new Set(samples.map(sample => sample.phase.toFixed(3))).size >= 4);
    if (key === 'nightshed') assert.ok(samples.some(sample => sample.tail > .6));
    else assert.ok([0, 1].every(side => samples.some(sample => sample.feet[side] > .02)));

    await page.evaluate(() => {
      const app = __app, hero = app.myHero();
      app.focus.set(hero.x, 0, hero.z);
      app.camDist = app._camDistTarget = 19;
    });
    const back = await groundPoint(22, 24);
    await page.mouse.click(back.x, back.y, { button: 'right' });
    await page.waitForFunction(() => {
      const app = __app, hero = app.myHero();
      return hero.moving && hero.facing < -1 && app.unitMeshes.get(hero.id).locomotion?.blend > .6;
    });
    await page.screenshot({ path: output + '/zillions-' + key + '-close-walk.png' });
    await page.keyboard.press('s');
    await page.waitForFunction(() => {
      const app = __app, hero = app.myHero();
      return !hero.moving && app.unitMeshes.get(hero.id).locomotion?.blend < .025;
    });
    console.log(key, 'advanced through stance and swing, turned, and settled');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
