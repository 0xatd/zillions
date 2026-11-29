import { startReviewServer } from './playability-static-server.mjs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

const out = process.env.QA_OUTPUT || '/tmp/zillions-hud';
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
  await page.waitForTimeout(400);
  const measures = [];
  for (const [label, width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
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
    measures.push({ label, ...box, barCenter, topCenter });
    await page.screenshot({ path: `${out}/after-${label}.png` });
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ out, measures, errors }, null, 2));
} finally {
  await browser.close();
  await server.close();
}
