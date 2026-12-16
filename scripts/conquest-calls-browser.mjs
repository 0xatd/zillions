// Exercise the real Conquest launcher and physical pointer/keyboard paths.
// A virtual standard gamepad supplies buttons to the browser polling code.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const out = process.env.QA_OUTPUT;
  if (out) await mkdir(out, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => { errors.push(error.message); console.error(error); });
  page.setDefaultTimeout(90000);
  await page.route('**/*', route => new URL(route.request().url()).origin === server.url
    ? route.continue() : route.abort());
  await page.addInitScript(() => {
    window.pad = { buttons: Array.from({ length: 16 }, () => ({ pressed: false })), axes: [0, 0, 0, 0] };
    navigator.getGamepads = () => [pad];
  });
  await page.goto(server.url + '/?play=battles&assetBase=&quality=low', { waitUntil: 'domcontentloaded' });
  await page.click('#a-conquest');
  await page.waitForFunction(() => __app.game?.conquest && __app.ui.banners && !__app._startLock
    && !__app._preparingBattlefield && !__app._loadingZoom && !__app.missionIntro);
  await page.evaluate(async () => {
    const a = __app;
    a.renderer.setAnimationLoop(null);
    const { Vector3 } = await import('/vendor/three.module.js');
    a._cameraPinned = a._cameraLock = a._recenter = false;
    window.postPoint = id => {
      const post = a.game.conquest.sites[id];
      a.focus.set(post.x, a.map.groundY(post.x, post.z), post.z);
      a.camDist = a._camDistTarget = 36;
      a.frame();
      a.frame();
      const at = new Vector3(post.x, a.map.groundY(post.x, post.z), post.z).project(a.camera);
      const x = (1 + at.x) * innerWidth / 2, y = (1 - at.y) * innerHeight / 2;
      if (document.elementFromPoint(x, y) !== a.canvas) throw Error('Field obscured by HUD');
      return { x, y };
    };
    window.refresh = () => a.ui.update(a.game, 0, { canOrder: true, canClaim: !a.paused && a.ui.overlayHidden() });
  });
  const shot = async name => { if (out) await page.screenshot({ path: out + '/call-' + name + '.jpg' }); };
  const calls = () => page.evaluate(() => __app.game.inputLog.map(([, command]) => command).filter(c => c.t === 'callPost'));
  const heroOrders = () => page.evaluate(() => __app.game.inputLog.filter(([, c]) => ['uorder', 'horder'].includes(c.t)).length);
  const call = page.locator('#ask-ally');
  const armed = () => call.getAttribute('aria-pressed');
  const focused = () => page.evaluate(() => document.activeElement?.dataset?.post);
  const pressed = button => page.evaluate(button => {
    pad.buttons[button].pressed = true;
    refresh();
    refresh();
    pad.buttons[button].pressed = false;
    refresh();
  }, button);
  // Keep the first-wave suggestion out of ongoing captures and calls.
  const tips = await page.evaluate(() => {
    const { game:g, ui } = __app, h = g.hero, field = g.conquest, ford = field.sites[2];
    const read = () => { refresh(); return ui.banners.advise.textContent; };
    const prev = { dead:h.dead, reviveT:h.reviveT, heroDeaths:h.heroDeaths };
    Object.assign(h, { dead:true, reviveT:7, heroDeaths:1 });
    const tips = [read()];
    ford.contested = true;
    tips.push(read());
    ford.contested = false;
    ford.claimant = 1;
    tips.push(read());
    ford.claimant = null;
    field.captures[0]++;
    tips.push(read());
    field.captures[0]--;
    Object.assign(h, prev);
    refresh();
    return tips;
  });
  assert.match(tips[0], /Return in 7s.*Call your ally to South Ford/);
  for (const text of tips.slice(1)) assert.doesNotMatch(text, /South Ford/);
  const center = await page.evaluate(() => postPoint(0));
  const before = await heroOrders();
  await page.keyboard.down('Shift');
  await page.mouse.click(center.x, center.y);
  await page.keyboard.up('Shift');
  await page.evaluate(() => { refresh(); __app._updateCombatCues(); });
  assert.equal((await calls()).length, 1);
  assert.equal(await heroOrders(), before);
  assert.deepEqual(await page.evaluate(() => {
    const g = __app.game, site = g.conquest.sites[0];
    return [g.conquest.pings[0]?.site, g.conquest.pings[1],
      __app._combatCues.some(m => m.visible && m.position.x === site.x && m.position.z === site.z
        && m.scale.x > site.radius && m.renderOrder > __app.fogOfWar.mesh.renderOrder)];

  }), [0, null, true]);
  await call.click();
  assert.equal(await armed(), 'true');
  await page.keyboard.press('Escape');
  assert.equal(await armed(), 'false');
  assert.equal(await page.evaluate(() => !!__app.ui.pauseOpen), false);
  await call.click();
  await page.mouse.click(center.x, center.y, { button: 'right' });
  assert.equal(await armed(), 'false');
  assert.equal(await heroOrders(), before);
  await call.click();
  await page.keyboard.press('p');
  await page.evaluate(() => refresh());
  assert.equal(await armed(), 'false');
  assert.ok(await call.isDisabled());
  await pressed(3);
  assert.equal(await armed(), 'false');
  await page.keyboard.press('p');
  await page.evaluate(() => refresh());
  await pressed(3);
  assert.equal(await armed(), 'true');
  assert.equal(await focused(), '0');
  await pressed(14);
  assert.equal(await focused(), '1');
  await pressed(0);
  assert.equal(await armed(), 'false');
  assert.equal((await calls()).length, 2, 'held controller buttons must not repeat');
  assert.equal(await heroOrders(), before);
  await pressed(3);
  await pressed(1);
  assert.equal(await armed(), 'false');
  await page.locator('[data-post="1"]').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await focused(), '0');
  await page.keyboard.press('Enter');
  assert.equal(await heroOrders(), before + 1);
  const target = () => page.evaluate(() => [__app.myHero().orderX, __app.myHero().orderZ]);
  const march = await target();
  assert.deepEqual(march, await page.evaluate(() => {
    const s = __app.game.conquest.sites[0];
    return [s.x, s.z];
  }));
  await page.evaluate(() => { __app.minimapT = 0; __app.frame(); });
  await shot('desktop');

  const touch = await page.context().newCDPSession(page);
  const press = (type, point) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
  for (const [width, height] of [[390, 844], [320, 656], [844, 390]]) {
    await page.setViewportSize({ width, height });
    const point = await page.evaluate(() => postPoint(2));
    const prior = (await calls()).length;
    await press('touchStart', point);
    await page.waitForTimeout(550);
    await press('touchEnd');
    await page.evaluate(() => { __app.minimapT = 0; __app.frame(); });
    assert.equal((await calls()).length, prior + 1, 'one call per long press');
    assert.deepEqual(await target(), march, 'call must leave the hero order alone');
    assert.equal(await page.evaluate(() => __app.game.conquest.pings[0]?.site), 2);
    await shot(width);
    await press('touchStart', point);
    await press('touchMove', { x: point.x + 32, y: point.y + 6 });
    await press('touchEnd');
    assert.equal((await calls()).length, prior + 1, 'a box selection must not send a ping');
    await call.tap();
    await page.touchscreen.tap(point.x, point.y);
    assert.equal((await calls()).length, prior + 2);
    assert.equal(await armed(), 'false');
    console.log('Verified world calls at', width, height);
  }
  const alarm = await page.evaluate(() => {
    const a = __app, g = a.game;
    const tower = seat => g.buildings.find(b => b.ownerSeat === seat && b.kind === 'tower');
    const ally = tower(1), enemy = tower(3);
    // Seeing our attack does not make it a warning. A simultaneous attack
    // on the allied bot's tower must reach our feed, minimap and audio.
    Object.assign(g.heroes[0], {x:enemy.cx-4,z:enemy.cz});
    g.events.length = 0;
    g._damageBuilding(enemy,5,g.heroes[0]);
    g._damageBuilding(ally,5,g.heroes[2]);
    const before = a.ui.pings.length;
    let sounds = 0;
    a.audio.underattack = () => sounds++;
    // Clash with an ordinary notification and the outstanding teammate
    // call. The next HUD frame must prioritize the team warning.
    g.msg('Upgrade complete.', 'info');
    a._consumeEvents();
    refresh();
    refresh();
    return { sounds, expected:[ally.cx,ally.cz],
      alert:document.querySelector('#banners button.alarm')?.dataset.post,
      pings:a.ui.pings.slice(before).map(({x,z})=>[x,z]),
      text:document.querySelector('#banners small').textContent };
  });
  assert.equal(alarm.sounds, 1);
  assert.deepEqual(alarm.pings,[alarm.expected]);
  assert.equal(alarm.text,'West Keep · South tower is under attack!');
  assert.equal(alarm.alert,'-1');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
