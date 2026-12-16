// Stage a single chase on the open road. The click, selected target,
// sprint input, wind-up, hit, Stop and Hold all use live match code.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport:{ width:1280, height:760 }, hasTouch:true });
const errors = [];
page.setDefaultTimeout(90000);
page.on('pageerror', error => errors.push(error.message));
try {
  await page.route('**/*', r => new URL(r.request().url()).origin === server.url ? r.continue() : r.abort());
  for (const key of ['sven','sniper']) {
    await page.goto(server.url + '/?play=battles&quality=low&assetBase=', { waitUntil:'domcontentloaded' });
    await page.selectOption('#a-hero',key);
    await page.click('#a-conquest');
    await page.waitForFunction(() => window.__app?.game?.conquest && !__app._startLock
      && !__app._loadingZoom && !__app._preparingBattlefield && !__app.missionIntro);
    const target = await page.evaluate(() => {
      const a=__app, g=a.game, h=g.hero, f=g.heroes[3];
      a.renderer.setAnimationLoop(null);
      a.setFeel({ ...a.feel(), lockMouse:false, edgePan:false });
      g.units = g.heroes.slice();
      g.zombies = [];
      g.computerSeats = {};
      for (let p=0; p<4; p++) g.exec({ t:'hhalt', p, k:'stop' });
      Object.assign(h, { x:25, z:40.5, cooldown:0 });
      Object.assign(f, { x:h.x + g.heroRange(h) + .8, z:h.z });
      a._cameraPinned = a._cameraLock = a._recenter = false;
      a.focus.set((h.x+f.x)/2,0,h.z);
      a.paused = true;
      a.frame();
      a.frame();
      a.paused = false;
      const {x,y} = a._projectSelectionPoint(f.x,f.z,1.3,a.canvas.getBoundingClientRect());
      if (document.elementFromPoint(x,y) !== a.canvas) throw Error('Target obscured');
      return { x:Math.round(x), y:Math.round(y), id:f.id };
    });
    await page.mouse.click(target.x, target.y, { button:'right' });
    assert.equal(await page.evaluate(() => __app.myHero().orderId),target.id);
    await page.keyboard.down('Shift');
    const chase = await page.evaluate(() => {
      const a=__app, g=a.game, h=g.hero, f=g.heroes[3];
      a._updateHeroInput();
      g.exec({ t:'hdir', p:3, x:1, z:0 });
      g.events.length = 0;
      let inRange=0, drawn=0;
      for (let i=0; i<90; i++) {
        g.update(1/30);
        if (Math.hypot(f.x-h.x,f.z-h.z) <= g.heroRange(h)) inRange++;
        if (h.attack && h.moving) drawn++;
      }
      const hits = g.events.filter(e => e.type === 'heroimpact' && e.fromId===h.id && e.targetId===f.id);
      return { sprint:h.sprint, inRange, drawn, hits:hits.length };
    });
    console.log(key,chase);
    assert.ok(chase.sprint && chase.inRange && chase.drawn && chase.hits);
    await page.keyboard.up('Shift');
    for (const [key,order] of [['s','stop'],['h','hold']]) {
      await page.keyboard.press(key);
      assert.deepEqual(await page.evaluate(() => {
        const a=__app, g=a.game, h=g.hero, x=h.x;
        a._updateHeroInput();
        for (let i=0; i<30; i++) g.update(1/30);
        return [h.orderKind,h.orderId,h.x-x];
      }),[order,null,0]);
    }
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await server.close();
}
