// Use a cold document for each entry. A warm module could hide an unwanted
// fetch in Watch. hero-launch-browser covers the later switch to Iron Rain.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport:{ width:1024, height:640 }, reducedMotion:'reduce' });
  page.setDefaultTimeout(60000);
  const errors = [], models = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    if (pathname.endsWith('.glb')) models.push(pathname);
    return origin === server.url ? route.continue() : route.abort();
  });
  const open = async () => {
    await page.goto(server.url+'/?play=battles&assetBase=&quality=low',{ waitUntil:'domcontentloaded' });
    await page.waitForSelector('#a-classic');
  };
  const checkValley = async () => {
    assert.ok(await page.evaluate(() => {
      const { terrain, scene, fieldArt, _culledProps } = __app;
      return terrain?.parent === scene && fieldArt?.posts.length === 3 &&
        ['sun-gate','causeway'].every(name =>
          terrain.getObjectByName('briarford-'+name)?.geometry.attributes.position.count > 0) &&
        _culledProps?.some(mesh => mesh.parent === terrain.getObjectByName('briarford-woods'));
    }), 'The valley needs its gate, causeway, woods and three posts');
    // A tower has no rebuild action. Keeping a preview around would show
    // a phantom tower to its owner when that building is destroyed.
    assert.deepEqual(await page.evaluate(() => {
      const { game, plotMeshes } = __app;
      const towers = game.plots.filter(plot => plot.kind === 'tower');
      return [towers.length, towers.filter(plot => plotMeshes.has(plot.id)).length,
        game.plots.some(plot => plot.kind === 'camp_militia' && plotMeshes.has(plot.id))];
    }), [4, 0, true], 'Only buildable plots should show construction previews');
    return models.splice(0);
  };

  await open();
  await page.click('#a-conquest');
  await page.waitForFunction(() => __app.game?.steps > 0 && !__app._startLock);
  const match = await checkValley();
  const replay = await page.evaluate(async () => (await import('/src/share-replay.js')).buildShareReplay(__app.game));
  assert.ok(replay?.frames);
  await page.keyboard.press('Escape');
  await page.click('#p-quit');
  await page.waitForSelector('#a-conquest');
  const retained = await page.evaluate(() => __app._culledProps?.map(mesh => mesh.name) ?? []);
  assert.ok(await page.evaluate(() => !__app.game && !__app.terrain && !__app.fieldArt));

  await open();
  await page.evaluate(raw => __app.startReplay(raw),replay);
  await page.waitForFunction(() => __app.replay?.checked);
  assert.ok(await page.evaluate(() => __app.replay.hashOk));
  const watch = await checkValley();
  assert.deepEqual({ match, retained, watch, errors }, { match:[], retained:[], watch:[], errors:[] });
  console.log('Cold Conquest and Watch generated the valley without GLBs. Menu cleanup and replay hash passed.');
} finally {
  await browser.close();
  await server.close();
}
