// Real solo orders and natural combat. No injected damage or end states.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 650 }, hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(180000);
  const errors = [];
  page.on('pageerror', error => { console.error(error); errors.push(error); });
  await page.route('**/*', r => new URL(r.request().url()).origin === server.url ? r.continue() : r.abort());
  const tap = selector => page.locator(selector).tap();
  const shot = async name => {
    if (process.env.QA_OUTPUT) await page.screenshot({ path: process.env.QA_OUTPUT + '/' + name + '.png' });
  };
  const select = async route => {
    await tap('[data-filter="' + route + '"]');
    await tap('#cu-join');
    await page.waitForFunction(() => window.__app?.game && !__app.game.over && !__app._startLock
      && !__app._loadingZoom && !__app.missionIntro && __app._soloSession);
    await page.locator('#scenario-orders').waitFor();
  };
  const orders = () => page.evaluate(() => __app.game.inputLog.filter(([,c]) => c.t === 'horder').map(([,c]) => c));
  const state = () => page.evaluate(() => {
    const g = __app.game;
    return { level: g.levelId, time: Math.round(g.time), x: g.hero.x, z: g.hero.z, kills: g.stats.kills,
      soloTrial: g.soloTrial, hearts: g.stats.nests, won: g.won, choice: g.labyrinthChoices?.first, over: g.over };
  });
  await page.goto(server.url + '/?play=battles&assetBase=&quality=low', { waitUntil: 'domcontentloaded' });
  await page.selectOption('#a-hero','axe');
  await page.selectOption('#a-difficulty','casual');
  await tap('#a-play');
  await select('outposts');
  await shot('lane-open');
  assert.equal((await orders()).length, 0);
  await tap('.speed[data-s="2"]');
  await tap('#scenario-orders button');
  assert.equal((await orders()).at(-1).k, 'attack');
  await page.waitForFunction(() => __app.game.hero.x > 24);
  await shot('advance');
  await page.locator('#screen-results').waitFor();
  const lane = await state();
  console.log('Outposts', lane);
  assert.ok(lane.won);
  assert.equal(await page.locator('#scenario-orders').count(), 0);
  await shot('lane-win');
  await tap('#b-browse-route');
  assert.match(await page.locator('.custom-map-row.selected b').innerText(), /Howling Depth/);
  await page.setViewportSize({width: 390, height: 844});
  await select('labyrinth');
  const buttons = page.locator('#scenario-orders button');
  assert.equal((await state()).soloTrial, true);
  assert.equal(await buttons.count(), 2);
  assert.deepEqual(await orders(), []);
  await shot('fork');
  for (const [width,height] of [[320,568],[568,320],[667,375],[1024,650],[390,844]]) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(() => {
      const { game, camera, focus } = __app;
      const { x, z } = game.hero;
      const hero = focus.clone().set(x, game.map.groundY(x, z) + .8, z).project(camera);
      const deck = document.querySelector('#command-deck').getBoundingClientRect();
      return (1 - hero.y) * innerHeight / 2 + 12 < deck.top;
    }, null, { timeout: 12000 });
    await shot('fork-' + width);
    assert.ok(await buttons.evaluateAll(nodes => nodes.every(button => {
      const b = button.getBoundingClientRect();
      return b.height >= 44 && b.left >= 0 && b.right <= innerWidth
        && button.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2));
    })), 'reachable fork at ' + width);
  }
  await buttons.first().tap();
  const [order] = await orders();
  assert.equal(order.k, 'attack');
  assert.equal(order.x, 37.5);
  await page.waitForFunction(() => __app.game.labyrinthChoices.first === 'ash_bridge');
  assert.equal(await buttons.count(), 1);
  await shot('bridge');
  console.log('Entered', await state());
  await page.setViewportSize({width:1024,height:650});
  await tap('.speed[data-s="2"]');
  await page.locator('.blessbtn').first().waitFor();
  await shot('bless');
  await page.locator('.blessbtn').first().tap();
  await page.waitForFunction(() => __app.game.stats.nests === 1 && !__app.game.blessingOffers[0]);
  assert.match(await page.locator('#r-front').innerText(), /1\/4/);
  assert.match(await buttons.first().innerText(), /Blood Cross/);
  await shot('cleared');
  const first = await state();
  await tap('#b-menu');
  await tap('#p-quit');
  await page.locator('#cu-continue').waitFor();
  await page.reload({waitUntil:'domcontentloaded'});
  await tap('#a-continue');
  await page.waitForFunction(() => __app.game?.levelId === 9001 && !__app._startLock && __app._soloSession);
  assert.match(await buttons.first().innerText(), /Blood Cross/);
  assert.equal((await state()).soloTrial, true);
  assert.equal((await state()).hearts, 1);
  assert.equal((await state()).choice, 'ash_bridge');
  assert.ok((await state()).time >= first.time);
  console.log('First blessing and reload', await state());
  assert.deepEqual(errors, []);
} finally { await browser.close(); await server.close(); }
