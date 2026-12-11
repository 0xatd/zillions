import { startReviewServer } from './playability-static-server.mjs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

const out = process.env.QA_OUTPUT || '/tmp/zillions-hud';
mkdirSync(out, { recursive: true });
const viewports = [['laptop', 1366, 768], ['desktop', 1600, 900], ['wide', 1920, 1080], ['ultrawide', 2560, 1080], ['phone', 390, 844]];
const server = await startReviewServer();
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultTimeout(120000);
  await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
  await page.goto(server.url);
  await page.waitForFunction(() => window.__app?.ui);
  await page.evaluate(() => __app.applySettings({ quality: 'high' }));
  await page.locator('#a-play').click();
  await page.locator('.custom-map-row').first().click();
  await page.locator('#cu-join').click();
  await page.waitForFunction(() => window.__app?.game?.phase === 'found' && !__app._preparingBattlefield);
  await page.evaluate(() => {
    const app = window.__app;
    app.missionIntro = null;
    app.ui.hideMissionIntro();
    app._coach = null;
    app.ui.hideCoach();
    app.game.foundCity(0, 0);
    app.paused = true;
    app.renderer.setAnimationLoop(null);
  });
  await page.waitForTimeout(400);
  // Reading the deck rectangle alone misses the hero panel occupying the
  // same space as the orders. Hit-test each button at its visible center.
  const reachable = async (label, selector, count) => {
    const buttons = await page.locator(selector).evaluateAll(items => items.map(button => {
      const r = button.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return { name: button.innerText, reachable: r.width > 0 && r.height > 0 && button.contains(hit) };
    }));
    assert.equal(buttons.length, count);
    assert.deepEqual(buttons.filter(button => !button.reachable), [], label + ' blocked commands');
  };
  const measures = [];
  for (const [label, width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => __app.frame());
    const box = await page.evaluate(() => {
      const bar = document.querySelector('#command-deck');
      const map = document.querySelector('#minimap-wrap');
      const top = document.querySelector('#topbar');
      const rect = (node) => {
        const r = node.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      };
      return { bar: rect(bar), map: rect(map), top: rect(top), vw: innerWidth, vh: innerHeight };
    });
    const barCenter = box.bar.x + box.bar.w / 2;
    const topCenter = box.top.x + box.top.w / 2;
    assert.ok(Math.abs(barCenter - box.vw / 2) < 24, `${label} command bar is centered: ${JSON.stringify(box)}`);
    assert.ok(Math.abs(topCenter - box.vw / 2) < 24, `${label} resource bar is centered: ${JSON.stringify(box)}`);
    assert.ok(box.map.x < 40 || box.map.x + box.map.w > box.vw - 40, `${label} minimap stays in a corner`);
    assert.ok(box.map.y + box.map.h < box.bar.y || box.map.x + box.map.w < box.bar.x || box.map.x > box.bar.x + box.bar.w, `${label} minimap does not sit inside the command bar`);
    await reachable(label, '#stancebar button', 4);
    if (width >= 1600) {
      await page.evaluate(() => {
        const app = __app;
        const plot = app.game.plots.find(p => p.kind === 'house' && app.game.plotOffers(p).length);
        app._buildPlotId = plot.id;
        app._buildCardOpen = true;
        app.frame();
      });
      await page.locator('[data-build-choice]').first().waitFor();
      await reachable(label, '#buildbar button', 6);
      await reachable(label, '[data-build-choice], [data-build-close]', 2);
      await page.locator('[data-build-close]').click();
      await page.evaluate(() => __app.frame());
      await page.locator('#build-card').waitFor({ state: 'hidden' });
    }
    measures.push({ label, ...box, barCenter, topCenter });
    await page.screenshot({ path: `${out}/after-${label}.png` });
  }
  // The final viewport is a phone. Immediately opening a new point must
  // leave the choices readable, even while the level banner is still timed.
  const notice = await page.evaluate(async () => {
    const { xpForLevel } = await import('/src/config.js');
    const app = __app, hero = app.myHero();
    app.game.addXp(hero, xpForLevel(hero.level) - hero.xp);
    app._consumeEvents();
    app.ui.update(app.game, 0, { canOrder: true });
    const visible = () => document.querySelector('#hero-level-up').getBoundingClientRect().height > 0;
    const before = visible();
    document.querySelector('#upgradepanel .uphead').click();
    return { before, after: visible(), choices: document.querySelectorAll('.uprow:not(.hidden) .upbtn').length };
  });
  assert.deepEqual(notice, { before: true, after: false, choices: 4 });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ out, measures, errors }, null, 2));
} finally {
  await browser.close();
  await server.close();
}
