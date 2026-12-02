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
  await page.locator('.custom-map-row').filter({ hasText: 'Twin Outposts — vs Computer' }).click();
  const opponent = page.getByRole('combobox', { name: 'Opponent seat' });
  const start = page.getByRole('button', { name: 'Start duel' });
  assert.equal(await start.isDisabled(), true);
  await opponent.selectOption('draco');
  assert.equal(await start.isEnabled(), true);
  await opponent.selectOption('');
  assert.equal(await start.isDisabled(), true);
  await opponent.selectOption('sniper');
  await page.locator('#cu-pick-hero summary').click();
  await page.locator('#play-heroes .herocard[data-key="tynor"]').click();
  await page.locator('#cu-pick-hero summary').click();
  await start.click();
  await page.waitForFunction(() => {
    const app = window.__app;
    return app?.game?.level?.laneDuel && !app._preparingBattlefield && app.game.stats.spent > 0;
  }, null, { timeout: 90000 });
  const result = await page.evaluate(async () => {
    const { SIM_DT } = await import('/src/config.js');
    const { castleSideResult } = await import('/src/castle-relations.js');
    const app = window.__app, game = app.game;
    app.paused = true;
    const lineup = game.heroes.map(hero => hero.key);
    const player = app.myPlayer;
    for (let tick = 0; tick < 360 / SIM_DT && !game.over; tick++) game.update(SIM_DT);
    app._consumeEvents();
    return { lineup, player, winner: castleSideResult(game.castleRelations)?.winners, time: game.time };
  });
  assert.deepEqual(result.lineup, ['tynor', 'sniper']);
  assert.equal(result.player, 0);
  assert.deepEqual(result.winner, [1]);
  assert.deepEqual(errors, []);
  console.log('Host seat controls and computer victory verified', result);
} finally {
  await browser.close();
  await server.close();
}
