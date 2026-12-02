import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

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
  await page.locator('#a-play').click();
  await page.locator('.custom-map-row').filter({ hasText: 'Twin Outposts' }).click();
  await page.locator('#cu-pick-hero summary').click();
  await page.locator('#play-heroes [data-key=nightshed]').click();
  await page.locator('#cu-pick-hero summary').click();
  await page.getByRole('button', { name: 'Play solo' }).click();
  await page.waitForFunction(() => __app.myHero()?.key === 'nightshed' && !__app._preparingBattlefield);
  await page.evaluate(() => {
    const app = __app, hero = app.myHero();
    app._finishMissionIntro();
    app.ui.hideCoach();
    app._pendingLessons = false;
    app.game.update = () => {}; // keep the fixture still while input and rendering run
    app.game.zombies = [];
    app.game.nests = [];
    Object.assign(hero, { x: 22, z: 24, facing: 0 });
    app.focus.set(24, 0, 24);
    app.camDist = app._camDistTarget = 18;
    app.camYaw = .22;
    app._recenter = false;
    app._cameraPinned = false;
  });
  await page.waitForFunction(() => Math.abs(__app.focus.x - 24) < .1 && Math.abs(__app.camDist - 18) < .1);

  for (const [key, slot, ability, elapsed, expected] of [
    ['q', 0, 'faultline', .4, 140],
    ['w', 1, 'phase_brake', .65, 36],
    ['r', 2, 'compression_well', 1.5, 23],
  ]) {
    const point = await page.evaluate(({ ability }) => {
      const app = __app, game = app.game, hero = app.myHero();
      game.zombies = [];
      if (hero.spells) hero.spells.effects = [];
      const target = game._spawnZombie('walker', 28, 24, true);
      target.hp = target.maxHp = 1000;
      if (ability === 'faultline') {
        hero.spells.fractures = { [target.id]: game.time + 6 };
        hero.spells.fractureBands = { [target.id]: 0 };
      }
      app.hitFeedback?.clear();
      return app._projectSelectionPoint(target.x, target.z, .9, app.canvas.getBoundingClientRect());
    }, { ability });
    await page.mouse.move(point.x, point.y);
    await page.keyboard.press(key);
    assert.equal(await page.evaluate(() => __app.pendingAbility), slot);
    await page.mouse.click(point.x, point.y);
    const result = await page.evaluate(async ({ ability, elapsed }) => {
      const { updateSpells } = await import('/src/hero-spells.js');
      const app = __app, game = app.game, hero = app.myHero();
      const effect = hero.spells.effects.find(effect => effect.key === ability);
      if (!effect) return { pending: app.pendingAbility };
      const rec = app.unitMeshes.get(hero.id);
      app._consumeEvents();
      app._syncUnits(1,.1);
      const casterPose = rec.mesh.rotation.y;
      const target = game.zombies[0], before = target.hp;
      if (effect.delay) {
        updateSpells(game, hero, effect.delay - .01);
        if (target.hp !== before) throw Error('Windup applied damage early');
      }
      updateSpells(game, hero, elapsed - (ability === 'phase_brake' ? .54 : ability === 'compression_well' ? .49 : 0));
      app._consumeEvents();
      app._updateCombatCues(.04);
      app.hitFeedback.update(.37);
      return { pending: app.pendingAbility, casterPose, damage: before-target.hp,
        floating: app.hitFeedback.active.length, well: app._nightshedEffects?.wellFloor.count || 0,
        stun: target.stunT || 0, slow: target.slowMul || 0 };
    }, { ability, elapsed });
    assert.equal(result.pending, null, ability);
    assert.ok(result.casterPose > 1.3 && result.casterPose < 1.8, ability + ' faces the click');
    assert.ok(Math.abs(result.damage - expected) < .5, JSON.stringify({ ability, expected, result }));
    assert.ok(result.floating > 0, ability + ' shows confirmed damage');
    if (ability === 'phase_brake') assert.ok(result.stun > 0);
    if (ability === 'compression_well') {
      assert.equal(result.well, 1);
      assert.equal(result.slow, .54);
    }
    console.log(key.toUpperCase(), ability, result);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
