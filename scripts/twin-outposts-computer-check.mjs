import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const teams = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  await teams.goto(server.url + '/?assetBase=');
  await teams.locator('#a-play').click();
  await teams.locator('.custom-map-row').filter({ hasText: 'Battle or Ally' }).click();
  await teams.getByRole('button', { name: 'Set up game' }).click();
  await teams.getByRole('combobox', { name: 'Player 2 slot' }).selectOption('computer');
  const teamStart = teams.locator('#s-start');
  assert.equal(await teamStart.isEnabled(), true);
  await teams.getByRole('combobox', { name: 'Player 2 team' }).selectOption('0');
  assert.equal(await teamStart.isDisabled(), true);
  await teams.getByRole('combobox', { name: 'Player 3 slot' }).selectOption('computer');
  assert.equal(await teamStart.isEnabled(), true);
  await teams.close();

  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(server.url + '/?assetBase=');
  await page.locator('#a-play').click();
  const map = page.locator('.custom-map-row').filter({ hasText: 'Twin Outposts' });
  assert.equal(await map.count(), 1);
  await map.click();
  await page.getByRole('combobox', { name: 'Twin Outposts rules' }).selectOption('duel');
  await page.getByRole('button', { name: 'Set up duel' }).click();
  const opponent = page.getByRole('combobox', { name: 'Player 2 slot' });
  const start = page.locator('#s-start');
  assert.equal(await start.isDisabled(), true);
  await opponent.selectOption('computer');
  await page.getByRole('combobox', { name: 'Player 2 computer hero' }).selectOption('draco');
  assert.equal(await start.isEnabled(), true);
  await opponent.selectOption('closed');
  assert.equal(await start.isDisabled(), true);
  await opponent.selectOption('computer');
  await page.getByRole('combobox', { name: 'Player 2 computer hero' }).selectOption('sniper');
  await page.locator('#herorow .herocard[data-key="tynor"]').click();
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
