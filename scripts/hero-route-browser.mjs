// Optional Chromium check. Stage the animation clock only, then run the
// players' ordinary orders through the real field, HUD and share replay.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { replayShare } from '../src/share-replay.js';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport:{ width:1440, height:900 } });
  page.setDefaultTimeout(60000);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(server.url + '/?quality=low&assetBase=', { waitUntil:'domcontentloaded' });
  await page.click('#a-portraits button[data-hero=iska]');
  await page.click('#a-conquest');
  await page.waitForFunction(() => window.__app?.game?.conquest && !__app._startLock
    && !__app._preparingBattlefield && !__app._loadingZoom);
  const spots = await page.evaluate(() => {
    const app=__app;
    app.renderer.setAnimationLoop(null);
    app.setFeel({ ...app.feel(), lockMouse:false, edgePan:false });
    app.clock.getDelta = () => .1;
    const {x,z} = app.game.hero;
    const point = (dx,dz) => {
      const X = x+dx, Z = z+dz;
      const v = app._projectSelectionPoint(X,Z,app.map.groundY(X,Z),app.canvas.getBoundingClientRect());
      return [v.x,v.y];
    };
    return [point(3.5,1.5),point(6,-1),point(8,2)];
  });
  const orders = () => page.evaluate(() => __app.game.inputLog.filter(([,c]) => c.t==='horder' && !c.p));
  const draw = () => page.evaluate(() => {
    __app.frame();
    return [__app._heroRoute?.pending.length || 0, __app.fieldArt?.markers?.visible || false];
  });
  const queue = async () => {
    await page.mouse.click(...spots[0],{ button:'right' });
    await page.keyboard.down('Shift');
    for (const xy of spots.slice(1)) await page.mouse.click(...xy,{ button:'right' });
    await page.keyboard.up('Shift');
    assert.deepEqual(await draw(),[2,true]);
  };
  await queue();
  assert.equal((await orders()).length,1);
  if (process.env.QA_OUTPUT) await page.screenshot({ path:process.env.QA_OUTPUT+'/waypoints.png' });
  await page.keyboard.press('s');
  assert.deepEqual(await draw(),[0,false]);
  await queue();
  await page.mouse.click(...spots[2],{ button:'right' });
  assert.deepEqual(await draw(),[0,false]);
  await queue();
  const before = await orders();
  for (let i=0; i<55; i++) {
    const [n] = await draw();
    if (!n) break;
  }
  const after = await orders();
  assert.equal(after.length,before.length+2);
  assert.ok(after.at(-1)[0] > after.at(-2)[0] && after.at(-2)[0] > before.at(-1)[0]);
  assert.deepEqual(await draw(),[0,false]);
  const record = await page.evaluate(async () =>
    (await import('/src/share-replay.js')).buildShareReplay(__app.game));
  assert.equal(replayShare(record).status,'verified');
  assert.deepEqual(errors,[]);
  console.log('Three Shift orders, Stop, replacement, markers and replay passed.');
} finally {
  await browser.close();
  await server.close();
}
