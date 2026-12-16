// Exercise the cold load with a slow module, then a broken import and a
// retry. Real WebGL, the actual two game modes and a single browser tab.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { CASTLE_FLAGSHIP_ID } from '../src/config.js';

const server = await startReviewServer();
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport:{width:1280,height:768},reducedMotion:'reduce'});
  const models = [], errors = [];
  page.setDefaultTimeout(90000);
  page.on('pageerror', error => errors.push(error.message));
  let block;
  const pending = new Promise(resolve => { block = resolve; });
  let first = true;
  await page.route('**/*', async route => {
    const {origin, pathname} = new URL(route.request().url());
    if (origin !== server.url) return route.abort();
    if (pathname.endsWith('.glb')) models.push(pathname);
    if (pathname === '/src/captains/roster.js' && first) {
      first = false;
      await pending;
      return route.abort();
    }
    return route.continue();
  });
  await page.goto(server.url+'/?assetBase=&quality=low&hero=fen',{waitUntil:'commit'});
  await page.locator('#launch-screen').waitFor();
  assert.equal(await page.innerText('#launch-screen p'),'Opening the gates…');
  assert.equal(await page.locator('#launch-screen button').isVisible(),false);
  block();
  await page.locator('#launch-screen button').waitFor({timeout:20000});
  assert.match(await page.innerText('#launch-screen p'),/Couldn’t load/);
  await page.click('#launch-screen button');
  await page.waitForSelector('#a-conquest');
  assert.equal(await page.locator('#launch-screen').count(),0);
  assert.equal(await page.inputValue('#a-hero'),'sniper');
  await page.click('#a-roster');
  await page.click('#hall-roster [data-hero="scott"]');
  assert.match(await page.innerText('#hall-name'),/Cairn/);
  assert.deepEqual(models,[],'the title and Hall need no siege assets');

  await page.click('#hall-practice');
  await page.waitForFunction(()=>__app._practice?.waiting && !__app._startLock);
  assert.equal(await page.evaluate(()=>__app.myHero().def.name),'Cairn');
  const terrain = ['/assets/kit/european/bridge_span.glb','/assets/kit/european/prop_cliff.glb',
    '/assets/kit/european/prop_rock_a.glb','/assets/kit/european/prop_rock_b.glb'];
  assert.deepEqual(models,[],'Briarford generates its own scenery');
  assert.ok(await page.evaluate(async()=>{
    const {hasKit} = await import('/src/assets.js');
    return !hasKit('bridge_span') && !hasKit('prop_cliff') && !hasKit('hero_scott');
  }));
  await page.click('#practice-swap');
  await page.click('#hall-close');
  await page.click('#a-classic');
  await page.selectOption('#a-hero','scott');
  await page.click('#a-solo');
  await page.waitForFunction(()=>__app.game?.phase==='found' && !__app._startLock && !__app.missionIntro && !__app._loadingZoom);
  assert.deepEqual(await page.evaluate(()=>[__app.game.levelId,__app.myHero().def.name]),[CASTLE_FLAGSHIP_ID,'Scott English']);
  assert.ok(models.some(path=>path.includes('/art-marines/kit/')));
  assert.ok(models.some(path=>path.includes('/art-marines/hero_scott')));
  assert.ok(await page.evaluate(async()=>{
    const {hasKit,marineHeroLoaded} = await import('/src/assets.js');
    // Local working copies may contain only LFS pointers for the marine
    // GLB. Iron Rain still has the European fallback and the shared bridge.
    return (marineHeroLoaded('scott') || hasKit('hero_scott')) && hasKit('bridge_span');
  }));
  for (const path of terrain) assert.equal(models.filter(url=>url===path).length,1,path);
  assert.deepEqual(errors,[]);
  console.log('Retry, cold title, Cairn practice and Scott English in Iron Rain passed.');
} finally {
  await browser.close();
  await server.close();
}
