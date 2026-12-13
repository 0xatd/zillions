// Make a recording with two different seats on it. The guest's cast
// shortcuts must refer only to their own orders in the shared stream.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {CONQUEST_ID, levelById, SIM_DT} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
import {Game} from '../src/game.js';
import {buildShareReplay, replayShare} from '../src/share-replay.js';
import {startReviewServer} from './playability-static-server.mjs';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed,level.theme,level);
const seats = ['sniper','corvin','rowan','vesper'].map((k,i)=>({k,human:true,team:i>>1}));
const g = new Game(map,'normal',seats,null,level.id,'campaign',{rngSeed:77});
g.inputLog = [];
for (let step=0; step<920; step++) {
  const p = step===120 ? 0 : step===330 || step===810 ? 2 : null;
  if (p!==null) {
    const h = g.heroes[p];
    g.exec({t:'cast',p,slot:0,x:h.x+(p ? -6 : 6),z:h.z});
  }
  g.update(SIM_DT);
}
const replay = buildShareReplay(g);
assert.equal(replayShare(replay).status,'verified');
const server = await startReviewServer();
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const errors = [], models = [];
  page.setDefaultTimeout(75000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
    const {origin,pathname} = new URL(route.request().url());
    if (origin!==server.url) return route.abort();
    if (pathname==='/api/replay') return route.fulfill({json:{ok:true,replay}});
    if (pathname.endsWith('.glb')) models.push(pathname);
    return route.continue();
  });
  await page.goto(server.url+'/?quality=low&assetBase=&r=BriarfRd&seat=3');
  await page.waitForSelector('#watch-captain');
  await page.click('#replay-play');
  assert.equal(await page.isVisible('#pause-veil'),false);
  assert.equal(await page.evaluate(()=>__app.replay.paused),true);
  assert.match(await page.innerText('#watch-captain b'),/Rowan/);
  assert.equal(await page.locator('.watch-order').count(),1);
  assert.equal(models.length,4);
  for (const [w,h,t] of [[390,844,300],[568,320,780],[1280,720,300]]) {
    await page.setViewportSize({width:w,height:h});
    const button=page.locator('[data-spell="thorn_seed"].watch-order');
    assert.match(await button.getAttribute('title'),/2 orders/);
    await button.click();
    await page.waitForFunction(n=>!__app.replay.seeking && __app.replay.step>=n && __app.replay.speed===.5,t);
    assert.ok((await page.evaluate(()=>__app.replay.step))<t+50);
    await page.click('#replay-play');
    assert.ok(await page.evaluate(()=>__app.replay.paused && __app.replay.follow));
    assert.equal(await page.isVisible('#pause-veil'),false);
    assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#replaybar button')].every(b=>{
      const r=b.getBoundingClientRect();
      return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
        b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    })));
  }
  await page.locator('#replay-scrub').fill(String(replay.frames));
  await page.waitForFunction(()=>__app.replay.checked);
  assert.ok(await page.evaluate(()=>__app.replay.hashOk));
  assert.equal(await page.innerText('#replay-play'),'Replay');
  await page.click('#replay-play');
  await page.waitForFunction(()=>__app.replay.step>0 && __app.replay.step<100);
  await page.click('#replaybar [data-speed="8"]');
  await page.waitForFunction(()=>__app.replay.checked);
  assert.ok(await page.evaluate(()=>__app.replay.hashOk));
  assert.deepEqual(errors,[]);
  console.log('East replay, half-speed spell orders, pause, scrub, replay and final hashes passed.');
} finally {
  await browser.close();
  await server.close();
}
