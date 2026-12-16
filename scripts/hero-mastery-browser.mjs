// CHROME_PATH=/path/to/chromium node scripts/hero-mastery-browser.mjs
// Same scenes, inputs and HUD as play. Advance the game clock between
// inputs so that a slow software renderer cannot cost a spell window.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors = [];
const cases = [
  ['turtle',1440,900,'+35 shield for your partner'],
  ['vesper',1366,768,'+2 thread'],
  ['sniper',390,844,'Windstep ready again'],
  ['sniper',568,320,'Windstep ready again'],
];
try {
  for (const [key,width,height,reward] of cases) {
    const touch = width < 600;
    const page = await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
      reducedMotion:touch ? 'reduce' : 'no-preference'});
    page.setDefaultTimeout(90000);
    page.on('pageerror',e => errors.push(e.message));
    const press = selector => touch ? page.tap(selector) : page.click(selector);
    const tick = frames => page.evaluate(n => {
      const app = window.__app;
      for (let i=0;i<n;i++) app.frame();
    },frames);
    const screen = target => page.evaluate(which => {
      const app = window.__app, g = app.game;
      const {x,z} = which === 'post' ? g.conquest.sites[0]
        : which === 'back' ? {x:g.hero.x-3,z:g.hero.z} : g.heroes[which];
      const xy = app._projectSelectionPoint(x,z,app.map.groundY(x,z),app.canvas.getBoundingClientRect());
      if (!xy || document.elementFromPoint(xy.x,xy.y) !== app.canvas) throw Error('Obscured target '+which);
      return [xy.x,xy.y];
    },target);
    const cast = async (letter,spell,aim) => {
      if (touch) await press('.spell-tile[data-spell="'+spell+'"]');
      else await page.keyboard.press(letter);
      if (aim == null) return;
      const xy = await screen(aim);
      if (touch) await page.touchscreen.tap(...xy);
      else {
        await page.mouse.move(...xy);
        await tick(1);
        await page.mouse.click(...xy);
      }
    };

    await page.goto(server.url+'/?play=battles&quality=low',{waitUntil:'domcontentloaded'});
    await press('#a-roster');
    await press('#hall-roster [data-hero="'+key+'"]');
    await press('#hall-poses [data-pose="triumph"]');
    await press('#hall-practice');
    await page.waitForFunction(()=>__app._practice?.waiting && !__app._startLock);
    const seed = await page.evaluate(()=>__app.game.rngSeed);
    await press('#practice-mastery');
    await page.waitForFunction(()=>__app._practice?.mastery && !__app._startLock && !__app._loadingZoom);
    await page.evaluate(()=>{
      __app.renderer.setAnimationLoop(null);
      __app.clock.getDelta=()=>{__app.clock.elapsedTime+=1/30;return 1/30;};
    });
    await tick(9);
    assert.equal(await page.evaluate(()=>__app.game.steps),0);
    if (key==='sniper') {
      await cast('q','shrapnel',2);
      await tick(13);
      await cast('e','windstep','back');
      await tick(17);
      await cast('r','assassinate',2);
      await tick(66);
    } else if (key==='turtle') {
      await cast('w','bastion',1);
      await tick(3);
      const pose = () => page.evaluate(()=>{
        const a = __app, h = a.game.hero, actor = a.unitMeshes.get(h.id);
        return [a.game.steps, actor.cast?.t, actor.mesh.getObjectByName('hand_r').matrixWorld.toArray()];
      });
      await page.keyboard.press('p');
      await tick(1);
      const frozen = await pose();
      assert.ok(frozen[1] > 0);
      await tick(24);
      assert.deepEqual(await pose(),frozen);
      await page.keyboard.press('p');
      await tick(21);
      await cast('r','iron_circle');
      await tick(8);
    } else {
      await cast('w','silk_stream','post');
      await tick(15);
    }
    assert.equal(await page.evaluate(()=>__app.ui.practiceHint),'Mastery · '+reward);
    assert.equal(await page.innerText('#banners small'),reward);
    assert.equal(await page.evaluate(()=>__app.game.inputLog),null);
    assert.equal(await page.evaluate(()=>__app.game.rngSeed),seed);
    if (process.env.QA_OUTPUT) await page.screenshot({path:process.env.QA_OUTPUT+'/'+key+'-'+width+'.png'});
    if (touch) await press('#hero-roll');
    else await page.keyboard.press('v');
    await tick(2);
    assert.equal(await page.isDisabled('#hero-roll'),true);
    await tick(10);
    await press('#practice-fill');
    await tick(2);
    assert.equal(await page.innerText('#hero-roll span'),'Dodge');
    if (!touch) {
      // An order sent while down could reach the host after a respawn.
      // Record this one key in isolation, with the clock still stopped.
      await page.evaluate(()=>{
        __app.myHero().dead=true;
        __app.game.inputLog=[];
      });
      await page.keyboard.press('v');
      assert.deepEqual(await page.evaluate(()=>__app.game.inputLog),[]);
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log('Hall, live mastery, touch targeting, dodge and refill passed.');
} finally {
  await browser.close();
  await server.close();
}
