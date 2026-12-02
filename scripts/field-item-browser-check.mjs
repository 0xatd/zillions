import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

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
  await page.locator('.custom-map-row').filter({ hasText: 'Twin Outposts' }).click();
  await page.getByRole('button', { name: 'Play solo' }).click();
  await page.waitForFunction(() => __app.game?.level?.laneTest && !__app._preparingBattlefield);
  const item = await page.evaluate(async () => {
    const { itemInfo } = await import('/src/config.js');
    const { rollItemKey, itemLines } = await import('/src/items.js');
    const app = __app;
    app.setFeel({ ...app.feel(), lockMouse: false });
    const key = rollItemKey('scatter_mk2', 71, 12, 2);
    app.game.giveItem(app.myHero(), key);
    app.game.giveItem(app.myHero(), 'oath_blade');
    const info = itemInfo(key);
    return { key, name: info.name, rarity: info.rarityName, modifier: itemLines(info)[0] };
  });

  const tooltip = page.locator('#tooltip');
  const slot = page.getByRole('button', { name: 'View ' + item.name, exact: true });
  await slot.hover();
  await tooltip.waitFor({ state: 'visible' });
  for (const text of [item.name, item.rarity, item.modifier]) assert.ok((await tooltip.innerText()).includes(text));

  await slot.click();
  const pack = page.locator('#battle-details-content');
  const drop = page.getByRole('button', { name: 'Drop ' + item.name, exact: true });
  await drop.waitFor({ state: 'visible' });
  assert.match(await pack.innerText(), /Z drops the newest find/);
  await drop.click();
  await page.waitForFunction(key => __app.game.loot.some(loot => loot.key === key && __app.lootMeshes?.has(loot.id)), item.key);
  assert.deepEqual(await page.evaluate(() => __app.myHero().pack), ['oath_blade'], 'only the chosen slot is dropped');
  await page.locator('#battle-details-close').click();
  // Let the hotkey/drop placement operate normally. Move the hero away from
  // pickup range so the cache remains available for the hover checks.
  await page.evaluate(key => {
    const app = __app, hero = app.myHero(), loot = app.game.loot.find(cache => cache.key === key);
    const safe = [3, -3, 4, -4].map(offset => loot.x + offset).find(x => app.game._safeTile(x, loot.z));
    if (safe == null) throw Error('The test needs clear ground near the dropped cache.');
    hero.x = safe;
    hero.z = loot.z;
    app._cameraPinned = false;
  }, item.key);

  const lootScreen = async (lift = 0) => page.evaluate(({ key, lift }) => {
    const app = __app;
    const loot = app.game.loot.find(entry => entry.key === key);
    const mesh = app.lootMeshes.get(loot.id);
    const point = mesh.position.clone();
    point.y += lift;
    point.project(app.camera);
    const bounds = app.canvas.getBoundingClientRect();
    return { x: bounds.left + (point.x + 1) * bounds.width / 2, y: bounds.top + (1 - point.y) * bounds.height / 2 };
  }, { key: item.key, lift });

  let spot = await lootScreen();
  await page.mouse.move(spot.x, spot.y);
  await tooltip.waitFor({ state: 'visible' });
  assert.ok((await tooltip.innerText()).includes(item.modifier));
  const originalPosition = await page.evaluate(key => {
    const loot = __app.game.loot.find(cache => cache.key === key);
    const original = [loot.x, loot.z];
    [loot.x, loot.z] = [47.5, 47.5];
    return original;
  }, item.key);
  await tooltip.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(key => {
    const app = __app, loot = app.game.loot.find(cache => cache.key === key);
    return app.lootMeshes.get(loot.id)?.visible;
  }, item.key), false, 'unseen loot is hidden by fog');
  await page.evaluate(({ key, originalPosition }) => {
    const loot = __app.game.loot.find(cache => cache.key === key);
    [loot.x, loot.z] = originalPosition;
  }, { key: item.key, originalPosition });
  await page.mouse.move(spot.x + 100, spot.y);
  await tooltip.waitFor({ state: 'hidden' });

  const away = { x: 710, y: 210 };
  await page.evaluate(() => __app.setFeel({ ...__app.feel(), lockMouse: true }));
  await page.mouse.click(away.x, away.y);
  await page.waitForFunction(() => document.pointerLockElement === __app.canvas);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  spot = await lootScreen(1.5);
  const locked = await page.evaluate(target => {
    const app = __app;
    const cursor = app.pointerLock.cursor();
    const event = new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' });
    Object.defineProperties(event, {
      movementX: { value: target.x - cursor.x },
      movementY: { value: target.y - cursor.y },
    });
    app.canvas.dispatchEvent(event);
    return { pointer: app._pointer, target, ownHit: document.elementFromPoint(app._pointer.x, app._pointer.y)?.id,
      item: app._lootUnderPointer(app._pointer.x, app._pointer.y)?.key };
  }, spot);
  assert.equal(locked.item, item.key, JSON.stringify(locked));
  assert.equal(locked.ownHit, 'game', JSON.stringify(locked));
  await tooltip.waitFor({ state: 'visible', timeout: 5000 }).catch(async e => {
    throw Error(e.message + JSON.stringify(await page.evaluate(() => {
      const a = __app, p = a._pointer;
      return { p, locked: a.pointerLock.isLocked(), result: a._lootUnderPointer(p.x, p.y),
        paused: a.paused, over: a.game.over, overlay: a.ui.overlayHidden(), dialog: document.querySelector('dialog[open]')?.id,
        hit: document.elementFromPoint(p.x, p.y)?.id };
    })));
  });
  assert.ok((await tooltip.innerText()).includes(item.name), 'locked virtual cursor can hover loot');
  await page.evaluate(() => {
    __app.setFeel({ ...__app.feel(), lockMouse: false });
    document.exitPointerLock();
  });
  await tooltip.waitFor({ state: 'hidden' });

  await page.waitForFunction(key => __app.game.loot.find(loot => loot.key === key)?.cool <= 0, item.key);
  spot = await lootScreen();
  await page.mouse.click(spot.x, spot.y, { button: 'right' });
  await page.waitForFunction(key => __app.myHero().pack.includes(key), item.key);
  assert.ok(!await page.evaluate(key => __app.game.loot.some(loot => loot.key === key), item.key));
  assert.deepEqual(errors, []);
  console.log('Field pack drop, rolled item details, locked hover and pickup passed.');
} finally {
  await browser.close();
  await server.close();
}
