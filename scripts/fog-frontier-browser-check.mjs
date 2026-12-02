import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const output = process.env.QA_OUTPUT || '/tmp/zillions-fog-frontier';
await mkdir(output, { recursive: true });
const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(server.url + '/?assetBase=');
  await page.locator('#a-play').click();
  await page.getByRole('button', { name: 'Play solo' }).click();
  await page.waitForFunction(() => __app.game && !__app._preparingBattlefield);
  await page.mouse.move(1060, 240);
  const fixture = await page.evaluate(async () => {
    const { fogVisionSources, visibleInFog } = await import('/src/fog-of-war.js');
    const app = __app, game = app.game, hero = app.myHero();
    app._finishMissionIntro();
    app._pendingLessons = false;
    app._coach = null;
    app.ui.hideCoach();
    game.foundCity(0, 0);
    game.setStance('defend');
    game.zombies = [];
    app.paused = true;
    app._cameraPinned = false;
    app._recenter = false;
    const home = { x: hero.x, z: hero.z };
    const recordedSight = fogVisionSources(game);
    const site = game.nodes.find(node => !node.offMap && game._safeTile(node.x, node.z)
      && Math.hypot(node.x - hero.x, node.z - hero.z) > 34 && !visibleInFog(recordedSight, node.x, node.z));
    if (!site) throw Error('The fixture needs a reachable scout position outside founding vision.');
    const contact = game._spawnZombie('walker', site.x + 1, site.z, false);
    app.focus.set((home.x + site.x) / 2, 0, (home.z + site.z) / 2);
    app.camDist = 75;
    app._camDistTarget = null;
    return { home, site: { x: site.x, z: site.z }, id: contact.id, x: contact.x, z: contact.z };
  });

  const settle = async () => {
    await page.waitForFunction(() => {
      const app = __app;
      return app.fogOfWar?.exploration && app.ui._mmExploredMemory === app.fogOfWar.exploration
        && app.ui._mmExploredRevision === app.fogOfWar.exploration.revision;
    });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  const contact = () => page.evaluate(async fixture => {
    const { fogVisionSources, visibleInFog } = await import('/src/fog-of-war.js');
    const app = __app, game = app.game;
    const tile = Math.floor(fixture.z) * game.map.size + Math.floor(fixture.x);
    const current = game.zombies.find(zombie => zombie.id === fixture.id);
    return {
      present: !!current,
      visible: visibleInFog(fogVisionSources(game), fixture.x, fixture.z),
      remembered: app.fogOfWar.exploration.tiles[tile],
      rendered: app.horde.sets.walker.body.count + (app.impostors.batches.get('walker')?.mesh.count || 0),
    };
  }, fixture);

  await settle();
  assert.deepEqual(await contact(), { present: true, visible: false, remembered: 0, rendered: 0 });
  await page.screenshot({ path: output + '/01-unexplored.png' });

  await page.evaluate(({ site }) => {
    const app = __app;
    Object.assign(app.myHero(), site);
    app.focus.set(site.x, 0, site.z);
    app.camDist = 36;
  }, fixture);
  await settle();
  assert.deepEqual(await contact(), { present: true, visible: true, remembered: 255, rendered: 1 });
  await page.screenshot({ path: output + '/02-live-sight.png' });

  await page.evaluate(({ home, site }) => {
    const app = __app;
    Object.assign(app.myHero(), home);
    app.focus.set(site.x, 0, site.z);
  }, fixture);
  await settle();
  assert.deepEqual(await contact(), { present: true, visible: false, remembered: 255, rendered: 0 });
  await page.screenshot({ path: output + '/03-explored.png' });

  // Feed the current snapshot to the guest recovery path without requiring a
  // second browser or network relay. That path replaces the real Game object.
  await page.evaluate(async () => {
    const app = __app, previous = app.game;
    app._fogFixturePrevious = previous;
    app.netMode = true;
    app.mpRole = 'guest';
    await app._onGuestMsg({ t: 'resync', snap: previous.snapshot(), you: app.myPlayer, frame: 0 });
  });
  await page.waitForFunction(() => !__app._resyncing && !__app._preparingBattlefield
    && __app.netMode && __app.game !== __app._fogFixturePrevious);
  await settle();
  assert.deepEqual(await contact(), { present: true, visible: false, remembered: 255, rendered: 0 });

  assert.deepEqual(errors, []);
  console.log('Battlefield and minimap retain local exploration through guest recovery. Enemies draw only within current sight.');
} finally {
  await browser.close();
  await server.close();
}
