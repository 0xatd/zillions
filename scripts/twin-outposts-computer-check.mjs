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
  await teams.locator('.custom-map-row').filter({ hasText: 'The Long Siege' }).click();
  assert.match(await teams.locator('#cu-detail .scripted-opponent').innerText(), /Invasion Forces/);
  const ironRain = teams.locator('.custom-map-row').filter({ hasText: 'Iron Rain' });
  assert.equal(await ironRain.count(), 1);
  await ironRain.click();
  await teams.getByRole('combobox', { name: 'Iron Rain rules' }).selectOption('battle-or-ally');
  await teams.getByRole('button', { name: 'Set up game' }).click();
  assert.match(await teams.locator('#room-roster > .scripted-opponent').innerText(), /Invasion Forces/);
  assert.match(await teams.locator('#room-roster .roomsettings').innerText(), /1\/4 commanders/);
  await teams.getByRole('combobox', { name: 'Player 2 slot' }).selectOption('computer');
  const teamStart = teams.locator('#s-start');
  assert.equal(await teamStart.isEnabled(), true);
  await teams.getByRole('combobox', { name: 'Player 2 team' }).selectOption('0');
  assert.equal(await teamStart.isDisabled(), true);
  await teams.getByRole('combobox', { name: 'Player 3 slot' }).selectOption('computer');
  assert.equal(await teamStart.isEnabled(), true);
  await teams.locator('#s-back').click();
  await teams.locator('.custom-map-row').filter({ hasText: 'Twin Outposts' }).click();
  await teams.getByRole('combobox', { name: 'Twin Outposts rules' }).selectOption('practice');
  await teams.getByRole('button', { name: 'Set up game' }).click();
  await teams.getByRole('combobox', { name: 'Player 2 slot' }).selectOption('computer');
  assert.equal(await teams.locator('#s-invite').isEnabled(), true);
  await teams.locator('#s-invite').click();
  await teams.locator('#share-url').waitFor({ state: 'visible' });
  assert.equal(await teams.getByRole('combobox', { name: 'Player 2 slot' }).inputValue(), 'computer');
  await teams.close();

  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(server.url + '/?assetBase=');
  await page.locator('#a-play').click();
  const map = page.locator('.custom-map-row').filter({ hasText: 'Twin Outposts' });
  assert.equal(await map.count(), 1);
  await map.click();
  assert.match(await page.locator('#cu-detail .scripted-opponent').innerText(), /East Outpost/);
  await page.getByRole('combobox', { name: 'Twin Outposts rules' }).selectOption('duel');
  assert.equal(await page.locator('#cu-detail .scripted-opponent').count(), 0);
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
  await page.locator('#match-options summary').click();
  await page.locator('#herorow .herocard[data-key="sniper"]').click();
  await start.click();
  await page.waitForFunction(() => {
    const app = window.__app;
    return app?.game?.level?.laneDuel && !app._preparingBattlefield && app.game.stats.spent > 0;
  }, null, { timeout: 90000 });
  assert.equal(await page.locator('#a-name').innerText(), 'Rykus');
  const abilityNames = ['Microdrone Field', 'Rail Lance', 'Longglass, passive', 'Concussive Shells, passive'];
  const verifyAbilityLabels = async () => {
    for (const name of abilityNames) {
      const button = page.getByRole('button', { name, exact: true });
      assert.equal(await button.isVisible(), true);
      const fits = await button.evaluate(element => {
        const label = element.querySelector('.hud-ability-name');
        const text = label.getBoundingClientRect(), frame = element.getBoundingClientRect();
        return label.scrollWidth <= label.clientWidth + 1 && text.bottom <= frame.bottom + 1;
      });
      assert.equal(fits, true, name + ' text fits its command button');
    }
  };
  await verifyAbilityLabels();
  await page.setViewportSize({ width: 390, height: 844 });
  await verifyAbilityLabels();
  await page.setViewportSize({ width: 1366, height: 768 });
  const passives = page.locator('#fight-kit');
  assert.equal(await passives.isVisible(), true);
  assert.deepEqual(await passives.locator('b').allTextContents(), ['Longglass', 'Concussive Shells']);
  await page.mouse.move(700, 250);
  const focus = await page.evaluate(() => __app.focus.x);
  await page.mouse.move(1364, 250);
  await page.waitForFunction(x => __app.focus.x > x + 4, focus);
  await page.mouse.move(700, 250);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => Math.abs(__app.focus.x - __app.myHero().x) < 1);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(x => __app.focus.x > x + 4, focus);
  await page.keyboard.up('ArrowRight');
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
  assert.deepEqual(result.lineup, ['sniper', 'sniper']);
  assert.equal(result.player, 0);
  assert.deepEqual(result.winner, [1]);
  assert.deepEqual(errors, []);
  console.log('Host seat controls, camera panning, Rykus HUD, and computer victory verified', result);
} finally {
  await browser.close();
  await server.close();
}
