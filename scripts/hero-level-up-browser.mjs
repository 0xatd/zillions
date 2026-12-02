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
  await page.goto(server.url + '/?assetBase=');
  await page.locator('#a-play').click();
  await page.locator('.custom-map-row').filter({ hasText: 'Twin Outposts' }).click();
  await page.getByRole('combobox', { name: 'Twin Outposts rules' }).selectOption('duel');
  await page.getByRole('button', { name: 'Set up duel' }).click();
  await page.getByRole('combobox', { name: 'Player 2 slot' }).selectOption('computer');
  await page.locator('#s-start').click();
  await page.waitForFunction(() => __app.game?.level?.laneDuel && !__app._preparingBattlefield);
  await page.evaluate(() => { __app.paused = true; });
  const notice = page.locator('#hero-level-up');
  const gainLevel = () => page.evaluate(async () => {
    const { xpForLevel } = await import('/src/config.js');
    const app = __app, game = app.game, hero = app.myHero();
    const fxBefore = app.abilityFx.length;
    const oldLevel = hero.level;
    game.addXp(hero, xpForLevel(oldLevel) - hero.xp);
    app._consumeEvents();
    return { level: hero.level, rings: app.abilityFx.length - fxBefore };
  });

  const standard = await gainLevel();
  assert.equal(standard.rings, 2);
  assert.equal(await notice.locator('.hero-level-up-number').innerText(), `Level ${standard.level}`);
  assert.match(await notice.innerText(), /\+1 skill point/);
  assert.equal(await notice.isVisible(), true);
  await page.screenshot({ path: '/tmp/zillions-hero-level-up.png' });

  await page.evaluate(async () => {
    const { xpForLevel } = await import('/src/config.js');
    const app = __app, game = app.game, rival = game.heroes[1];
    app.ui.clearHeroLevelUp();
    game.upgradeHero(app.myPlayer, 'passive1');
    game.addXp(rival, xpForLevel(rival.level) - rival.xp);
    app._consumeEvents();
  });
  assert.equal(await notice.isVisible(), false, 'perk and rival level changes leave the local status alone');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await gainLevel();
  assert.equal(reduced.rings, 1);
  assert.equal(await notice.locator('.hero-level-up-number').innerText(), `Level ${reduced.level}`);
  assert.equal(await notice.evaluate(element => getComputedStyle(element).animationName), 'none');
  const bounds = await notice.boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 390 && bounds.y >= 0 && bounds.y + bounds.height <= 844);
  await page.screenshot({ path: '/tmp/zillions-hero-level-up-phone.png' });
  assert.deepEqual(errors, []);
  console.log('Hero level gains, perks, rival gains, and reduced-motion HUD verified.');
} finally {
  await browser.close();
  await server.close();
}
