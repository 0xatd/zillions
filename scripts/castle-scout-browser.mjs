// Stage two deterministic points in an actual local bot match. Only browser
// gestures issue the tested orders. Run with CHROME_PATH=/usr/bin/chromium.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(90000);
  await page.goto(server.url + '/?play=battles&quality=low&assetBase=', { waitUntil: 'domcontentloaded' });
  await page.click('#a-classic');
  await page.click('#a-bots');
  await page.click('#s-start');
  await page.waitForFunction(() => __app.game?.castleBotsV2 && !__app._startLock && !__app._loadingZoom && !__app.missionIntro);
  await page.evaluate(async () => {
    const a = __app, g = a.game;
    a.renderer.setAnimationLoop(null);
    a.paused = false;
    g.zombies = [];
    const { scoutRide } = await import('/src/castle-scout-orders.js');
    window.refs = ['P01','P13','P14','played-SW','P08'].map(id => g.map.sites.findIndex(s => s.referenceId === id));
    window.arrive = (p, index, offset = 0) => {
      const point = g.map.sites[refs[index]];
      g.exec({ t:'hhalt', k:'hold', p });
      Object.assign(g.heroes[p], { x:point.x + offset, z:point.z + 3 });
    };
    window.hud = () => {
      a.ui._awareness = null;
      a.ui.update(g, 0, {canOrder:true, canClaim:true});
    };
    window.scoutChoice = () => {
      arrive(0, 0, -3);
      arrive(2, 0, 3);
      hud();
      if (!g.captureStatus(0)?.contested) throw Error('Expected a contested circle');
      const {index,x,z} = scoutRide(g,0);
      if (index === refs[0]) throw Error('Reroute returned to contested site');
      return { t:'horder', p:0, k:'move', x,z };
    };
  });
  const command = () => page.evaluate(() => __app.game.inputLog.at(-1)[1]);
  const layouts = [[1280,720], [390,844], [320,656], [568,320], [844,390]];
  const press = async (button, touch) => {
    const geometry = await button.evaluate(el => {
      const { x,y,width,height } = el.getBoundingClientRect();
      const hit = el.contains(document.elementFromPoint(x + width/2,y + height/2));
      return { width,height,hit,spare:el.clientWidth - el.scrollWidth };
    });
    assert.ok(geometry.hit && geometry.spare >= -1, JSON.stringify(geometry));
    if (touch) await button.tap({timeout:5000});
    else await button.click({timeout:5000});
  };
  for (const [width,height] of layouts) {
    await page.setViewportSize({width,height});
    const expected = await page.evaluate(() => scoutChoice());
    const button = page.locator('#site-capture button');
    assert.equal(await button.innerText(),'Ride to next ruin');
    await press(button, width !== 1280);
    assert.deepEqual(await command(),expected);
  }
  const target = await page.evaluate(async () => {
    const g = __app.game;
    const { tickOccupation } = await import('/src/castle-occupation.js');
    for (let seat = 0; seat < 4; seat++) arrive(seat,seat);
    tickOccupation(g,15);
    arrive(2,4);
    tickOccupation(g,15);
    // Keep the other two heroes outside friendly watch radii. A local
    // defence alert correctly takes priority over an ally's raid.
    arrive(2,4,-6);
    arrive(3,4,-5);
    g._damageBuilding(g.hqFor(2),1e6);
    const hall = g.hqFor(2);
    if (!hall?.expansionHall) throw Error('Missing surviving hall');
    arrive(1,4,5);
    g.exec({ t:'horder', p:1, k:'attack', rival:2, site:refs[4], x:hall.cx, z:hall.cz });
    return { t:'horder', p:0, k:'attack', rival:2, site:refs[4], x:hall.cx, z:hall.cz };
  });
  for (const [width,height] of layouts) {
    await page.setViewportSize({width,height});
    await page.evaluate(() => { arrive(0,0); hud(); });
    const join = page.locator('#join-raid');
    await press(join,width !== 1280);
    assert.deepEqual(await command(),target);
    await page.evaluate(() => { arrive(0,0); document.querySelector('#siege-orders').open = true; hud(); });
    const attack = page.getByRole('button',{name:/Attack Seat 3 outpost/});
    await attack.scrollIntoViewIfNeeded({timeout:5000});
    await press(attack,width !== 1280);
    assert.deepEqual(await command(),target);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
