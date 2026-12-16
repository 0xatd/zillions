// Local Chromium with a staged skirmish. Match time is held still so mouse,
// keyboard quick cast and touch all act on the same projection and ranges.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 },
    hasTouch: true, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(70000);
  await page.route('**/*', r => new URL(r.request().url()).origin === server.url ? r.continue() : r.abort());
  await page.goto(server.url + '/?play=battles&quality=low&assetBase=', { waitUntil: 'domcontentloaded' });
  await page.selectOption('#a-hero', 'sven');
  await page.click('#a-conquest');
  await page.waitForFunction(() => __app.game?.conquest && !__app._startLock
    && !__app._loadingZoom && !__app.missionIntro);
  const id = await page.evaluate(() => {
    const a = __app, g = a.game;
    const [hero, ally, foe] = g.heroes;
    a.renderer.setAnimationLoop(null);
    a._cameraPinned = a._cameraLock = a._recenter = false;
    g.units = g.heroes.slice();
    g.zombies = [];
    window.redraw = () => a.ui.update(g, 0, {canOrder: true, canClaim: true});
    window.arrange = crowded => {
      a._controlHero();
      g.exec({ t: 'hhalt', p: 0, k: 'hold' });
      hero.abilCd = 0;
      hero.spells.mana = hero.def.mana;
      hero.spells.effects = [];
      Object.assign(hero, { x: crowded === 'step' ? 31.5 : crowded ? 35 : 39, z: 40.5 });
      Object.assign(foe, { x: 40.5, z: 40.5 });
      Object.assign(ally, { x: crowded ? 41 : 20, z: 40.5 });
      a.focus.set(foe.x, a.map.groundY(foe.x, foe.z), foe.z);
      a.camDist = a._camDistTarget = innerWidth < 500 ? 68 : 37;
      a.paused = true;
      a.frame();
      a.frame();
      a.paused = false;
      redraw();
      const point = u => a._projectSelectionPoint(u.x, u.z, 1.3, a.canvas.getBoundingClientRect());
      const f = point(foe), b = point(ally);
      // Inside enemy snap range but a little closer to the ally.
      const x = Math.round(crowded === true ? .4 * f.x + .6 * b.x : f.x);
      const y = Math.round(f.y);
      if (document.elementFromPoint(x, y) !== a.canvas) throw Error('HUD obscures the target');
      return { x, y };
    };
    return foe.id;
  });
  const stage = crowded => page.evaluate(crowded => arrange(crowded), crowded);
  const redraw = () => page.evaluate(() => redraw());
  const orders = () => page.evaluate(() => __app.game.inputLog.map(([,c]) => c)
    .filter(c => c.p === 0 && ['horder', 'rally', 'callPost', 'armyRally', 'focus', 'cast'].includes(c.t)));
  const pending = () => page.evaluate(() => __app.pendingAbility);
  const reticle = () => page.evaluate(() => {
    const a = __app, foe = a.game.heroes[2];
    a._updateCombatCues();
    return a._combatCues.some(m => m.visible && m.position.x === foe.x && m.position.z === foe.z
      && m.material.color.getHex() === 0x72faff);
  });
  const advice = page.locator('#banners small');
  const ability = page.locator('#bigaction');
  const expected = { t: 'cast', p: 0, slot: 0, id };

  // The encounter starts on a move order, the very case where Focus used
  // to keep walking until the rival slipped out of range.
  const duel = await stage(false);
  await page.mouse.click(duel.x - 230, duel.y, { button: 'right' });
  assert.equal((await orders()).at(-1)?.k, 'move');
  await page.mouse.click(duel.x, duel.y);
  await redraw();
  assert.equal((await orders()).at(-1).k, 'move', 'inspection preserves the march');
  await page.locator('[data-focus-enemy="' + id + '"]').click({ timeout: 5000 });
  assert.deepEqual(await page.evaluate(() => {
    const h = __app.myHero();
    return [h.orderKind, h.orderX, h.focusId];
  }), ['hold', null, id]);

  const crowded = await stage(true);
  assert.ok(await page.locator('.field-score').isVisible(), 'score returns when inspection ends');
  const before = (await orders()).length;
  await page.evaluate(() => __app.ui.showFieldBanner('Keep under attack', 'bad', 10000));
  await ability.click();
  assert.match(await advice.innerText(), /Thunderclap/);
  await page.mouse.move(crowded.x, crowded.y);
  assert.ok(await reticle(), 'aim must show the legal target');
  await page.mouse.click(crowded.x, crowded.y);
  assert.doesNotMatch(await advice.innerText(), /Thunderclap/);
  assert.match(await page.locator('#toasts').innerText(), /Keep under attack/);
  await page.locator('#toasts .toast-bad .toast-close').first().click({timeout: 3000});
  assert.deepEqual((await orders()).slice(before), [expected], 'an ally cannot intercept an enemy spell');
  await stage(true);
  await ability.click({button:'right'});
  await page.mouse.move(crowded.x, crowded.y);
  await page.keyboard.press('q');
  assert.deepEqual((await orders()).slice(before), [expected, expected], 'keyboard quick cast must agree');
  await ability.click({button:'right'});
  assert.equal(await pending(), null);

  // A rival slipping into stealth while the pointer is down cannot be
  // targeted via the last frame's preview. A stun also rechecks on commit.
  await stage(true);
  await ability.click();
  await page.mouse.move(crowded.x, crowded.y);
  assert.ok(await reticle());
  await page.evaluate(() => { __app.game.heroes[2].weaveT = 1; });
  assert.equal(await reticle(), false);
  await page.mouse.click(crowded.x, crowded.y);
  assert.equal(await pending(), 0, 'a manual miss leaves the spell ready to retry');
  await page.evaluate(() => {
    __app.game.heroes[2].weaveT = 0;
    __app.myHero().spellBuffs = { stun: { kind:'stun', t:1, mods:{ stun:1 } } };
  });
  await page.mouse.click(crowded.x, crowded.y);
  assert.equal(await pending(), null);
  assert.equal((await orders()).length, before + 2);
  await page.evaluate(() => { __app.myHero().spellBuffs = {}; });
  await page.keyboard.press('q');
  assert.equal(await pending(), 0);
  await page.keyboard.press('a');
  assert.equal(await pending(), null, 'attack-move replaces aim');
  await page.mouse.click(crowded.x, crowded.y);
  assert.equal((await orders()).at(-1).k, 'attack');

  // Same screen overlap, no spell. A regular click still selects our hero.
  await stage(true);
  await page.evaluate(() => {
    __app.game.heroes[1].x = 20;
    __app.myHero().x = 41;
    __app._clearSelection();
  });
  await page.mouse.click(crowded.x, crowded.y);
  assert.ok(await page.evaluate(() => __app._heroIsOnlySelection()));
  console.log('Desktop focus, spell reticle, ordinary and quick casts, stealth, stun and attack-move passed');

  // Walking while aiming lets the hero move to one side of the camera.
  // The next click, two 30 Hz frames after the cast, still hits the rival.
  const follow = await stage(false);
  await page.keyboard.press('q');
  await page.evaluate(() => {
    const a = __app;
    a._cameraPinned = true;
    a.myHero().x = a.focus.x - 3.2;
    a._updateCamera(1/30);
  });
  await page.mouse.click(follow.x, follow.y);
  assert.deepEqual((await orders()).at(-1), expected);
  const drift = await page.evaluate(([x,y]) => {
    const a = __app, foe = a.game.heroes[2];
    a._updateCamera(1/30);
    a._updateCamera(1/30);
    const p = a._projectSelectionPoint(foe.x, foe.z, 1.3, a.canvas.getBoundingClientRect());
    return Math.hypot(x-p.x,y-p.y);
  }, [follow.x,follow.y]);
  await page.mouse.click(follow.x,follow.y,{button:'right'});
  console.log('Two-frame post-cast drift', drift.toFixed(1), 'px');
  assert.equal((await orders()).at(-1).id, id);
  assert.equal((await orders()).at(-1).k, 'attack');
  assert.ok(drift < 6);
  await page.evaluate(() => { __app._cameraPinned = false; });

  const walk = await stage('step');
  const amber = () => page.evaluate(() => {
    const a = __app, foe = a.game.heroes[2];
    a._updateCombatCues();
    return a._combatCues.some(m => m.visible && m.position.x === foe.x && m.position.z === foe.z
      && m.material.color.getHex() === 0xffbc51);
  });
  await ability.click();
  await page.mouse.move(walk.x,walk.y);
  assert.ok(await amber(), 'an amber walk preview on the foe');
  assert.match(await advice.innerText(), /Step into range/);
  await page.mouse.move(walk.x - 120,walk.y);
  assert.equal(await amber(), false);
  assert.doesNotMatch(await advice.innerText(), /Step into range/);
  await page.mouse.move(walk.x,walk.y);
  assert.ok(await amber());
  if (process.env.QA_OUTPUT) {
    await page.evaluate(() => __app.tacticalVisuals.render());
    await page.screenshot({path: process.env.QA_OUTPUT + '/amber.jpg'});
  }
  await page.mouse.click(walk.x,walk.y);
  assert.deepEqual((await orders()).at(-1), {...expected, stepIn:true});
  await redraw();
  assert.match(await advice.innerText(), /Moving to cast Thunderclap/);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => __app.myHero().orderKind),'stop');
  await stage('step');
  await page.mouse.move(walk.x,walk.y);
  await page.keyboard.press('q');
  await page.mouse.click(walk.x,walk.y);
  assert.ok(await page.evaluate(() => {
    const a=__app,g=a.game,h=a.myHero();
    g.exec({t:'hhalt',k:'stop',p:2});
    if (!h.spells.approach || h.abilCd>0) return false;
    for (let i=0;i<45 && !h.abilCd;i++) g.update(1/30);
    return !h.spells.approach && h.abilCd>0 && h.x>=33.5;
  }), 'cast only upon reaching range');
  console.log('Amber preview, cancellation and cast on arrival passed');
  const cdp = await page.context().newCDPSession(page);
  const finger = (type, point) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
  for (const [width, height] of [[390, 844], [844, 390], [568, 320], [320, 656]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => __app.camera.aspect === innerWidth / innerHeight);
    const near = await stage(false);
    await page.touchscreen.tap(near.x, near.y);
    await redraw();
    const geometry = await page.locator('.rival-orders button').evaluateAll(buttons => buttons.map(el => {
      const r = el.getBoundingClientRect(), card = el.closest('#selection-card').getBoundingClientRect();
      return [r.width, r.height, card.bottom - r.bottom, document.elementFromPoint(r.x+r.width/2, r.y+r.height/2) === el];
    }));
    assert.equal(geometry.length, 2);
    for (const [w, h, spare, hit] of geometry) assert.ok(w >= 44 && h >= 44 && spare >= -1 && hit);
    if (process.env.QA_OUTPUT) await page.screenshot({path: process.env.QA_OUTPUT + '/focus-' + width + '.jpg'});
    await page.locator('[data-focus-enemy="' + id + '"]').tap({ timeout: 3000 });
    assert.deepEqual((await orders()).at(-1), { t:'focus', p:0, id });
    const point = await stage(true);
    const start = (await orders()).length;
    await ability.tap({timeout:5000});
    await page.touchscreen.tap(point.x, point.y);
    assert.deepEqual((await orders()).slice(start), [expected], 'a tap casts exactly once');
    await stage(true);
    await ability.tap({timeout:5000});
    assert.equal(await pending(), 0, 'second touch primes the spell');
    await finger('touchStart', { x: point.x + 62, y: point.y });
    await finger('touchMove', point);
    await page.waitForFunction(({ x, y }) => Math.abs(__app._touchAim?.x - x) < 1
      && Math.abs(__app._touchAim?.y - y) < 1, point, { timeout: 2000 });
    assert.ok(await reticle(), 'dragging shows the candidate');
    if (process.env.QA_OUTPUT) {
      await page.evaluate(() => __app.tacticalVisuals.render());
      await page.screenshot({ path: process.env.QA_OUTPUT + '/drag-' + width + '.jpg' });
    }
    assert.equal((await orders()).length, start + 1, 'release commits the aim');
    await finger('touchEnd');
    assert.deepEqual((await orders()).slice(start), [expected, expected]);

    // No second command, box select, move, or long-press call on interruption.
    await stage(true);
    await ability.tap({timeout:5000});
    await finger('touchStart', point);
    const hud = await page.locator('[data-post="0"]').boundingBox();
    await finger('touchMove', { x: hud.x + hud.width / 2, y: hud.y + hud.height / 2 });
    await finger('touchEnd');
    assert.equal(await pending(), null);
    await ability.tap({timeout:5000});
    await finger('touchStart', point);
    await page.keyboard.press('p');
    await page.keyboard.press('p');
    await finger('touchEnd');
    assert.equal(await pending(), null);
    assert.doesNotMatch(await advice.innerText(), /Thunderclap/);
    assert.equal((await orders()).length, start + 2);
    const far = await stage('step');
    await ability.tap({timeout:5000});
    await finger('touchStart',far);
    await page.waitForFunction(() => __app._touchAim, null, {timeout:2000});
    assert.ok(await amber());
    await finger('touchEnd');
    assert.deepEqual((await orders()).at(-1),{...expected,stepIn:true});
    console.log(width, height, 'touch tap, slide, HUD release, pause and short walk passed');
  }
  await page.setViewportSize({width:1280, height:720});
  await page.goto(server.url + '/?play=battles&quality=low&assetBase=', { waitUntil:'domcontentloaded' });
  await page.selectOption('#a-hero', 'rowan');
  await page.click('#a-conquest');
  await page.waitForFunction(() => __app.game?.conquest && !__app._startLock
    && !__app._loadingZoom && !__app.missionIntro);
  await page.evaluate(() => __app.renderer.setAnimationLoop(null));
  const patch = () => page.evaluate(() => {
    const a = __app, g = a.game, hero = a.myHero();
    a._cameraPinned = a._cameraLock = a._recenter = false;
    a._controlHero();
    g.exec({t:'hhalt', p:0, k:'stop'});
    Object.assign(hero, {x:30.5, z:40.5});
    a.focus.set(43.5, a.map.groundY(43.5, 40.5), 40.5);
    a.camDist = a._camDistTarget = innerWidth < 500 ? 68 : 37;
    a.paused = true;
    a.frame();
    a.frame();
    a.paused = false;
    a.ui.update(g, 0, {canOrder:true, canClaim:true});
    const p = a._projectSelectionPoint(43.5, 40.5, 0, a.canvas.getBoundingClientRect());
    return {x:Math.round(p.x), y:Math.round(p.y)};
  });
  const marked = () => page.evaluate(() => {
    const a = __app;
    a._updateCombatCues();
    return a._combatCues.some(m => m.visible && m.material.color.getHex() === 0xffbc51
      && Math.hypot(m.position.x-43.5,m.position.z-40.5) < .2);
  });
  const spot = await patch();
  const mana = () => page.evaluate(() => __app.myHero().spells.mana);
  const full = await mana();
  await page.keyboard.press('q');
  await page.mouse.move(spot.x,spot.y);
  assert.ok(await marked(), 'preview the chosen patch');
  assert.match(await advice.innerText(), /Step into range/);
  await page.mouse.click(spot.x,spot.y);
  const placed = (await orders()).at(-1);
  assert.deepEqual(placed, {t:'cast', p:0, slot:0, x:placed.x, z:placed.z, stepIn:true});
  assert.equal(await pending(), null);
  assert.ok(await marked(), 'keep the patch marked after committing');
  await page.evaluate(() => __app.ui.update(__app.game, 0, {canOrder:true, canClaim:true}));
  assert.match(await advice.innerText(), /Moving to cast Thorn Seed/);
  await page.keyboard.press('Escape');
  assert.equal(await marked(), false);
  assert.equal(await mana(), full);

  await page.setViewportSize({width:390, height:844});
  const destination = await patch();
  await ability.tap({timeout:5000});
  await finger('touchStart', destination);
  await page.waitForFunction(() => __app._touchAim);
  assert.ok(await marked(), 'touch previews the same patch');
  await finger('touchEnd');
  const order = (await orders()).at(-1);
  assert.ok(order.stepIn);
  assert.equal(await mana(), full);
  assert.deepEqual(await page.evaluate(() => {
    const g = __app.game, hero = __app.myHero();
    for (let i=0; i<45 && hero.spells.approach; i++) g.update(1/30);
    return g.events.filter(e => e.type==='cast' && e.heroId===hero.id).map(e => [e.targetX, e.targetZ]);
  }), [[order.x, order.z]]);
  assert.ok(await mana() < full);
  assert.equal(await marked(), false);
  console.log('Ground spells stay marked through the approach and cast once on arrival');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
