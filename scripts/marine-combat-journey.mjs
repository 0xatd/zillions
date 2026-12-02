import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const destination = process.env.QA_OUTPUT || '/tmp/zillions-marine-combat';
const phone = process.env.QA_VIEWPORT === 'phone';
const mapName = process.env.QA_MAP || 'Cinder Wastes';
const heroes = (process.env.QA_HEROES || 'sniper,tynor,draco').split(',');
mkdirSync(destination, { recursive: true });

const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

try {
  for (const key of heroes) {
    const page = await browser.newPage({
      viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 768 },
      hasTouch: phone,
      isMobile: phone,
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.goto(server.url + '/?assetBase=');
      await page.locator('#a-play').click();
      await page.locator('.custom-map-row').filter({ hasText: mapName }).click();
      await page.locator('#cu-pick-hero summary').click();
      await page.locator(`#play-heroes .herocard[data-key="${key}"]`).click();
      await page.locator('#cu-pick-hero summary').click();
      await page.locator('#cu-join').click();
      await page.waitForFunction(expected => {
        const app = window.__app;
        return app?.myHero()?.key === expected && !app._preparingBattlefield
          && app.unitMeshes.get(app.myHero().id)?.mesh.userData.heroArt === 'marine';
      }, key, { timeout: 90000 });
      if (await page.locator('#mission-intro-skip').isVisible()) await page.locator('#mission-intro-skip').click();
      const firstAbility = page.locator('#bigaction.cast, #ability-slots [data-ability-slot="0"]');
      await firstAbility.waitFor({ state: 'visible' });
      const firstAbilityBox = await firstAbility.boundingBox();
      assert.ok(firstAbilityBox.width >= 24 && firstAbilityBox.height >= 24, key);
      if (phone) await firstAbility.tap();
      else await firstAbility.click();
      await page.waitForFunction(() => window.__app.pendingAbility === 0);
      if (phone) await firstAbility.tap();
      else await page.keyboard.press('Escape');
      await page.waitForFunction(() => window.__app.pendingAbility === null);
      const combat = await page.evaluate(async () => {
        const app = window.__app;
        const { cancelHeroAttack, updateHeroAttack, tickHeroProjectiles } = await import('/src/hero-attacks.js');
        const { game } = app;
        const hero = app.myHero();
        app.paused = true;
        cancelHeroAttack(hero);
        hero.attackShots = [];
        hero.orderKind = hero.orderId = null;
        hero.mx = hero.mz = 0;
        hero.moving = false;
        game.events.length = 0;
        const target = game._spawnZombie('walker', hero.x + 4, hero.z, false);
        target.hp = target.maxHp = 1000;
        hero.target = target;
        hero.cooldown = 0;
        app._leadX = app._leadZ = 0;
        app.focus.set(hero.x + 1.5, 0, hero.z);
        app.camDist = app._camDistTarget = 11;
        app._recenter = false;
        updateHeroAttack(game, hero, .01, 1);
        const windup = hero.attack.duration;
        const before = target.hp;
        updateHeroAttack(game, hero, windup * .75, 1);
        const model = app.unitMeshes.get(hero.id);
        model.hit = model.cast = null;
        app._syncUnits(performance.now() / 1000);
        const aimPitch = model.mesh.userData.body.rotation.x;
        updateHeroAttack(game, hero, windup * .25, 1);
        const release = game.events.find(event => event.type === 'herorelease' && event.fromId === hero.id);
        app._consumeEvents();
        const tracer = app.projectiles.find(projectile => projectile.sourceHero === hero.id && projectile.serial === release.serial);
        const atRelease = target.hp;
        app._syncUnits(performance.now() / 1000);
        const recoilPitch = model.mesh.userData.body.rotation.x;
        tickHeroProjectiles(game, hero, release.duration);
        const after = target.hp;
        app._consumeEvents();
        return { windup, before, atRelease, after, aimPitch, recoilPitch, tracerTiming: tracer?.dur, releaseTiming: release.duration };
      });
      assert.ok(combat.windup > 0 && combat.releaseTiming > 0, key);
      assert.equal(combat.tracerTiming, combat.releaseTiming, key);
      assert.equal(combat.before, combat.atRelease, key);
      assert.ok(combat.after < combat.before, `${key}: ${JSON.stringify(combat)}`);
      if (key === 'sniper') {
        assert.ok(combat.aimPitch > .1, 'Rykus should brace before release');
        assert.ok(combat.recoilPitch < -.2, 'Rykus should kick back at release');
      }
      assert.deepEqual(errors, [], key);
      await page.screenshot({ path: `${destination}/${key}${phone ? '-phone' : ''}.png` });
      console.log(key, combat);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
