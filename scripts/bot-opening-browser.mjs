import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const out = process.env.QA_OUTPUT;
  if (out) await mkdir(out, { recursive: true });
  for (const [phone, coop] of [[false, false], [true, false], [true, true]]) {
    const viewport = phone ? { width: 390, height: 844 } : { width: 1280, height: 720 };
    const page = await browser.newPage({ viewport, hasTouch: phone, isMobile: phone, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    page.setDefaultTimeout(50000);
    const capture = page.locator('#site-capture');
    const act = selector => page.locator(selector)[phone ? 'tap' : 'click']();
    const shot = async label => {
      console.log(viewport.width, label, await capture.innerText(), await capture.boundingBox());
      if (out) await page.screenshot({ path: out + '/' + label + (coop ? '-coop' : '') + (phone ? '-phone' : '') + '.jpg' });
    };
    await page.goto(server.url + '/?play=battles&quality=low&assetBase=', { waitUntil: 'domcontentloaded' });
    await act('#a-classic');
    await act('#a-bots');
    if (coop) await page.selectOption('#castle-mode', 'campaign');
    await act('#s-start');
    await page.waitForFunction(() => __app.game?.castleBotsV2 && !__app._startLock && !__app._loadingZoom && !__app.missionIntro);
    await act('#site-capture button');
    await page.waitForFunction(() => __app.game.heroes[0].orderKind === 'move' || __app.game.captureStatus(0));
    await page.evaluate(() => {
      const g = __app.game;
      for (let i = 0; i < 900 && !g.hqFor(0); i++) g.update(1 / 30);
    });
    await page.waitForFunction(() => __app.game.hqFor(0) && document.querySelector('#site-capture button').textContent === 'View Militia Camp');
    await shot('camp');
    assert.doesNotMatch(await page.locator('#messages').innerText(), /founds the city|Queued for builders|raised:|Stay inside an empty ruin/);
    assert.equal(await page.locator('#buildhint').isVisible(), false);
    const gold = await page.evaluate(() => __app.game.goldFor(0));
    await act('#site-capture button');
    const choice = '#build-card [data-build-choice="build"]';
    await page.waitForSelector(choice);
    await page.waitForFunction(() => document.querySelector('#site-capture span').textContent.includes('Choose Build'));
    await shot('confirm');
    assert.ok(await page.evaluate(() => __app.game.goldFor(0)) >= gold, 'Viewing the plot must not spend gold');
    assert.match(await page.locator(choice).innerText(), /Militia Camp/i);
    const order = await page.evaluate(() => {
      const g = __app.game, plot = g.plots.find(p => p.id === __app._buildPlotId);
      return { seat: plot.ownerSeat, kind: plot.kind, pending: !!plot.work, approved: g.commanderBases[0].crew.approved };
    });
    assert.deepEqual(order, { seat: 0, kind: 'camp_militia', pending: false, approved: [] });
    await act(choice);
    await page.waitForSelector('#site-capture progress[aria-label="Construction progress"]');
    await shot('builder');
    await page.evaluate(() => {
      const g = __app.game;
      for (let i = 0; i < 600 && !g.units.some(u => !u.hero && u.ownerSeat === 0); i++) g.update(1 / 30);
    });
    await page.waitForFunction(label => document.querySelector('#site-capture button').textContent === label, coop ? 'Push' : 'Follow');
    await shot('troops');
    assert.match(await capture.innerText(), /troops? defending/i);
    assert.equal(await page.evaluate(() => __app.game.stanceFor(0)), 'defend');
    await act('#site-capture button');
    await page.waitForFunction(coop => __app.game.stanceFor(0) === (coop ? 'attack' : 'guard')
      && document.querySelector('#site-capture b').textContent.includes(coop ? 'advancing' : 'following'), coop);
    await shot(coop ? 'push' : 'follow');
    assert.match(await capture.innerText(), coop ? /front.*diamond/ : /enemy Keep.*visible.*Teams.*Attack/i);
    assert.doesNotMatch(await page.locator('#messages').innerText(), /forms the army around|pushes the lanes/);
    assert.equal(await page.locator('#build-card').isVisible(), false);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
