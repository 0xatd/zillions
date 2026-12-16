import { startReviewServer } from './playability-static-server.mjs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

const out = process.env.QA_OUTPUT || '/tmp/zillions-play-menu';
mkdirSync(out, { recursive: true });
const viewports = [['laptop', 1366, 768], ['ultrawide', 2560, 1080], ['phone', 390, 844]];
const server = await startReviewServer();
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(server.url);
  await page.waitForFunction(() => window.__app?.ui);

  const shot = async (name) => {
    for (const [label, width, height] of viewports) {
      await page.setViewportSize({ width, height });
      await page.mouse.move(2, 2);
      await page.evaluate(() => {
        document.querySelector('#tooltip')?.classList.add('hidden');
        window.scrollTo(0, 0);
        for (const node of document.querySelectorAll('#overlay, .shell-screen, #screen-custom')) node.scrollTop = 0;
      });
      await page.waitForTimeout(180);
      await page.screenshot({ path: `${out}/${name}-${label}.png` });
    }
  };

  await shot('title');
  await page.locator('#nav-account').click();
  await page.locator('#account-card').waitFor({ state: 'visible' });
  await shot('account');
  await page.locator('#account-close').click();

  await page.locator('#a-play').click();
  await page.locator('.custom-map-row').first().click();
  await page.locator('#play-heroes .herocard').first().click();
  assert.equal(await page.locator('#cu-join').isEnabled(), true);
  assert.equal(await page.locator('#cu-create').isEnabled(), true);
  assert.equal(await page.locator('#screen-setup').isVisible(), false, 'solo setup is not a second menu');
  await shot('play');

  await page.locator('#cu-settings').click();
  await page.locator('#screen-settings').waitFor({ state: 'visible' });
  await shot('settings');
  await page.locator('#set-back').click();
  await page.locator('#screen-custom').waitFor({ state: 'visible' });

  await page.locator('#cu-back').click();
  await page.locator('#a-play').waitFor({ state: 'visible' });
  await page.locator('#a-credits').click();
  await page.locator('#screen-credits').waitFor({ state: 'visible' });
  await shot('credits');
  await page.locator('#screen-credits .info-back').click();
  await page.locator('#a-play').waitFor({ state: 'visible' });

  await page.evaluate(async () => {
    const { makeMmoCharacter, addMmoCharacter } = await import('/src/mmo-characters.js');
    addMmoCharacter(__app.profile, makeMmoCharacter('Menu Fixture', 'vanguard'));
    __app.ui.setProfile(__app.profile);
  });
  await page.click('#a-battles');
  await page.locator('#nav-armory').click();
  await page.locator('#screen-character-sheet').waitFor({ state: 'visible' });
  await shot('armory');
  await page.locator('#sheet-close').click();

  await page.evaluate(() => __app.applySettings({ quality: 'high' }));
  await page.locator('#a-play').click();
  await page.locator('.custom-map-row').first().click();
  await page.locator('#cu-join').click();
  await page.waitForFunction(() => window.__app?.game?.phase === 'found', null, { timeout: 45000 });
  await page.evaluate(() => {
    const app = window.__app;
    app.missionIntro = null;
    app.ui.hideMissionIntro();
    app._coach = null;
    app.ui.hideCoach();
    app.game.foundCity(0, 0);
    app.controlMode = 'fight';
  });
  await page.waitForTimeout(500);
  const quality = await page.evaluate(() => ({ choice: __app.tacticalVisuals.choice, tier: __app.tacticalVisuals.quality }));
  assert.equal(quality.choice, 'high');
  assert.equal(quality.tier, 'high');
  await shot('match');

  await page.locator('#b-menu').click();
  await page.locator('#screen-pause').waitFor({ state: 'visible' });
  await shot('pause');
  await page.locator('#p-help').click();
  await page.locator('#screen-help').waitFor({ state: 'visible' });
  await shot('help');
  await page.locator('#h-back').click();
  await page.locator('#p-resume').click();

  await page.evaluate(() => {
    const app = window.__app;
    const game = app.game;
    game.over = true;
    game.won = false;
    game.defeatCause = 'keep_destroyed';
    app.ui.showEnd(false, game.stats, game.threatLevel, game.levelId, game.mode, 0, { customBattle: true, local: true, grants: [], quests: [] }, game);
  });
  await page.locator('#b-restart').waitFor({ state: 'visible' });
  assert.equal((await page.locator('#b-restart').textContent()).trim(), 'Back');
  await shot('results');

  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ out, quality, errors }));
} finally {
  await browser.close();
  await server.close();
}
