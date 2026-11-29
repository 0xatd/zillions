import { startReviewServer } from './playability-static-server.mjs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

const out = process.env.QA_OUTPUT || '/tmp/zillions-menu-1366';
mkdirSync(out, { recursive: true });
const server = await startReviewServer();
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  page.on('pageerror', (error) => errors.push(error.message));
  const shot = async (name) => {
    await page.mouse.move(2, 2);
    await page.evaluate(() => {
      document.querySelector('#tooltip')?.classList.add('hidden');
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${out}/${name}.png` });
  };
  await page.goto(server.url);
  await page.locator('#a-play').waitFor({ state: 'visible' });
  await shot('title');
  await page.locator('#a-settings').click();
  await page.locator('#screen-settings').waitFor({ state: 'visible' });
  await page.locator('.stab[data-tab="video"]').click();
  await page.locator('#set-quality-active').waitFor({ state: 'visible' });
  await shot('settings');
  await page.locator('#set-back').click();
  await page.locator('#a-play').waitFor({ state: 'visible' });
  await page.locator('#a-play').click();
  await page.locator('.custom-map-row').first().click();
  await page.locator('#cu-join').waitFor({ state: 'visible' });
  await shot('play');
  await page.locator('#cu-invite').click();
  await page.locator('#share-url').waitFor({ state: 'visible' });
  await shot('host-join');
  await page.goto(server.url);
  await page.locator('#a-play').waitFor({ state: 'visible' });
  await page.locator('#a-play').click();
  await page.locator('.custom-map-row').first().click();
  await page.locator('#cu-join').click();
  await page.waitForFunction(() => window.__app?.game?.phase === 'found', null, { timeout: 45000 });
  await page.evaluate(() => {
    const app = window.__app;
    app.applySettings({ quality: 'high' });
    app.missionIntro = null;
    app.ui.hideMissionIntro();
    app._coach = null;
    app.ui.hideCoach();
    app.game.foundCity(0, 0);
    app.controlMode = 'fight';
  });
  await page.waitForTimeout(400);
  const box = await page.evaluate(() => {
    const bar = document.querySelector('#command-deck').getBoundingClientRect();
    const map = document.querySelector('#minimap-wrap').getBoundingClientRect();
    const top = document.querySelector('#topbar').getBoundingClientRect();
    return {
      barCenter: bar.x + bar.width / 2,
      topCenter: top.x + top.width / 2,
      mapRight: map.x + map.width,
      barLeft: bar.x,
      vw: innerWidth,
      tier: __app.tacticalVisuals.quality,
    };
  });
  assert.ok(Math.abs(box.barCenter - box.vw / 2) < 24, JSON.stringify(box));
  assert.ok(Math.abs(box.topCenter - box.vw / 2) < 24, JSON.stringify(box));
  assert.ok(box.mapRight < box.barLeft, 'minimap stays left of the centered bar');
  assert.equal(box.tier, 'high');
  await shot('match-hud');
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ out, box, errors }));
} finally {
  await browser.close();
  await server.close();
}
