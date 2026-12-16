// Optional browser check. Includes real field input and pointer hit-testing.
// CHROME_PATH=/path/to/chromium node scripts/hero-hall-browser.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { bannerName } from '../src/briarford.js';
import { HEROES } from '../src/config.js';
import { LOCK_MARGIN } from '../src/pointer-lock.js';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const errors = [];
const shots = process.env.QA_OUTPUT;
const quality = process.env.PLAY_QUALITY || 'low';
try {
  const page = await browser.newPage({ viewport:{ width:1440, height:900 }, reducedMotion:'reduce', hasTouch:true });
  page.setDefaultTimeout(90000);
  page.on('pageerror', error => errors.push(error.message));
  const shot = async name => {
    if (shots) await page.screenshot({ path:shots + '/' + name + '.jpg', quality:94 });
  };
  await page.goto(server.url + '/?play=battles&quality=' + quality + '&assetBase=', { waitUntil:'domcontentloaded' });
  await page.waitForSelector('#a-conquest');
  await page.evaluate(() => document.fonts.ready);
  const initial = await page.inputValue('#a-hero');
  const options = () => page.locator('#a-hero option').evaluateAll(rows =>
    Object.fromEntries(rows.map(row => [row.value,row.textContent])));
  const titles = name => Object.fromEntries(Object.entries(HEROES).map(([k,h]) => [k,name(h)]));
  assert.deepEqual(await options(), titles(bannerName));
  await page.click('#a-classic');
  assert.deepEqual(await options(), titles(h => h.name));
  assert.equal(await page.inputValue('#a-hero'), initial);
  await page.click('#a-front');
  assert.deepEqual(await options(), titles(bannerName));
  assert.equal(await page.inputValue('#a-hero'), initial);
  const memories = () => page.evaluate(() => Object.entries(localStorage).filter(([key]) => /career|save|replay/.test(key)));
  const before = await memories();
  await page.click('#a-roster');
  await page.waitForSelector('#hero-hall[open] canvas');
  const names = await page.locator('#hall-roster button').evaluateAll(list => list.map(b => b.dataset.hero));
  assert.deepEqual(names.sort(), Object.keys(HEROES).sort());
  assert.equal(names.length, 20);
  for (const key of names) {
    await page.click('#hall-roster button[data-hero="' + key + '"]');
    assert.equal(await page.locator('#hall-spells button').count(), 4);
    const portrait = page.locator('#hall-roster button[aria-pressed=true]');
    assert.equal(await portrait.getAttribute('data-hero'), key);
    assert.equal(await page.textContent('#hall-name'),bannerName(HEROES[key]));
    assert.equal(await page.inputValue('#hall-link'),server.url + '/?hero=' + bannerName(HEROES[key]).toLowerCase());
    assert.ok(await page.textContent('#hall-text'));
    assert.equal(await page.locator('#hall-stage canvas').count(), 1);
  }
  for (const [width,height] of [[844,390],[667,375],[740,320]]) {
    await page.setViewportSize({width,height});
    await page.tap('#hall-roster [data-hero="tynor"]');
    await page.tap('#hall-poses [data-pose="attack"]');
    await page.tap('#hall-tabs [data-tab="play"]');
    const visible = await page.evaluate(() => {
      const body = document.querySelector('.hall-body').getBoundingClientRect();
      return ['#hall-roster [aria-pressed=true]','#hall-poses','#hall-stage'].every(selector=>{
        const rect = document.querySelector(selector).getBoundingClientRect();
        return rect.top >= body.top && rect.bottom <= body.bottom && rect.height > 0;
      });
    });
    assert.ok(visible,'landscape roster and animation stay in view at '+width);
  }
  await page.setViewportSize({width:1440,height:900});
  await page.click('#hall-tabs [data-tab="story"]');
  // Simulate a blocked clipboard without touching the host's clipboard.
  await page.evaluate(() => Object.defineProperty(navigator,'clipboard',{configurable:true, value:undefined}));
  await page.click('#hall-copy');
  await page.waitForSelector('#hall-link:visible');
  assert.equal(await page.evaluate(()=>document.activeElement.id), 'hall-link');
  await page.selectOption('#hall-filter','Magic');
  await page.click('#hall-roster [data-hero=iska]');
  await page.click('#hall-spells [data-spell=ice_break]');
  assert.equal(await page.textContent('#hall-ability h4'), 'Ice Break');
  await page.keyboard.press('Escape');
  await page.locator('#hall-stage canvas').waitFor({ state:'detached' });
  assert.equal(await page.inputValue('#a-hero'), initial);

  // Lock the first live frame so our near and far clicks share the same
  // visible opponent even on a CPU renderer. No changed stats or units.
  await page.evaluate(() => {
    __app.renderer.setAnimationLoop(null);
    __app.setFeel({ ...__app.feel(), lockMouse:false, edgePan:true });
  });
  await page.click('#a-explore');
  await page.click('#hall-roster [data-hero=kesh]');
  // The Practice button is in the bottom scrolling band in landscape.
  await page.setViewportSize({ width:844, height:390 });
  await page.click('#hall-practice');
  await page.waitForFunction(() => window.__app?.game?.conquest && !__app._startLock && !__app._preparingBattlefield);
  const draw = () => page.evaluate(() => __app.frame());
  const dwell = async (pinned, label) => {
    const nearEdge = await page.evaluate(margin => {
      const p = __app._pointer;
      return p?.in && Math.min(p.x, p.y, innerWidth - p.x, innerHeight - p.y) < margin;
    }, LOCK_MARGIN);
    assert.ok(nearEdge, label + ' must exercise edge panning');
    await draw();
    await page.waitForTimeout(180); // exceed the camera's 125 ms grace period
    await draw();
    assert.equal(await page.evaluate(() => __app._cameraPinned), pinned, label);
  };
  await dwell(true, 'entering Practice keeps the hero in view');
  await page.setViewportSize({ width:1440, height:900 });
  const practice = await page.evaluate(() => {
    const { game } = __app;
    return { level:game.hero.level, key:game.hero.key, log:game.inputLog, network:__app.netMode };
  });
  assert.equal(practice.level, 4);
  assert.equal(practice.key, 'kesh');
  assert.equal(practice.log, null);
  assert.ok(!practice.network);
  const readyState=()=>page.evaluate(()=>{
    const {game}=__app;
    return {seed:game.rngSeed, lineup:game.heroKeys, steps:game.steps, guards:game.zombies.length,
      spent:game.hero.skillPoints, waiting:__app._practice.waiting, log:game.inputLog};
  });
  const ready=await readyState();
  assert.equal(ready.steps,0);
  assert.equal(ready.waiting,true);
  assert.equal(ready.guards,8);
  // On desktop the same issue can occur at the top edge.
  await page.click('.speed[data-s="1"]');
  await dwell(true, 'pressing a toolbar button');
  const active = () => page.evaluate(() => document.activeElement?.tagName);
  assert.notEqual(await active(), 'BUTTON', 'clicking speed returns shortcuts to the field');
  await page.hover('#practice-run');
  await dwell(true, 'reading the Start tooltip');
  await page.click('#practice-run');
  await dwell(true, 'clicking Start');
  assert.ok((await readyState()).steps > 0);
  await page.mouse.move(1438,350);
  await dwell(false, 'moving to the rim still pans');
  await page.keyboard.press('Space');
  await dwell(true, 'Space centers the camera instead of pressing Retry');
  assert.ok((await readyState()).steps > 0);
  // Explicit keyboard focus must still activate the button.
  await page.focus('#practice-run');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => __app._practice?.waiting && !__app._startLock);
  await dwell(true, 'Retry pins the fresh hero');
  assert.deepEqual(await readyState(),ready);
  await shot('practice');
  await page.setViewportSize({ width:740, height:320 });
  await draw();
  await shot('practice-prompt-740');
  const promptClear = await page.evaluate(() => {
    const prompt = document.querySelector('#upgradepanel .uphead');
    const box = prompt.getBoundingClientRect();
    const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    const clear = selector => {
      const rect = document.querySelector(selector).getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 &&
        (rect.bottom <= box.top || rect.top >= box.bottom || rect.right <= box.left || rect.left >= box.right);
    };
    return box.height >= 40 && prompt.contains(top) &&
      ['#command-deck','#heroplate','#minimap-wrap','#hero-practice'].every(clear);
  });
  assert.ok(promptClear, 'upgrade prompt leaves portrait, vitals, map and practice buttons clear');
  await page.tap('.army-small');
  await draw();
  await shot('practice-orders-740');
  assert.ok(await page.locator('#stancebar .stance').evaluateAll(buttons => buttons.length === 4 &&
    buttons.every(button => {
      const box = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    })), 'the prompt leaves all four Army orders clickable');
  await page.tap('.army-small');
  await page.tap('#upgradepanel .uphead');
  await draw();
  await shot('practice-choices-740');
  assert.equal(await page.locator('#upgradepanel .upbtn:visible').count(), 4);
  await page.tap('#upgradepanel .uphead');
  await page.setViewportSize({ width:1440, height:900 });
  await draw();
  await page.keyboard.press('u');
  const upgrade = page.locator('#upgradepanel .upbtn');
  assert.deepEqual(await upgrade.locator('b').allTextContents(),
    ['Cinder Fan','Kiln Heart','Hot Blood','Caldera']);
  assert.match(await upgrade.first().innerText(), /77 → 110/);
  await shot('upgrades');
  await page.keyboard.press('r'); // Caldera is usable but its upgrade isn't.
  await draw();
  assert.deepEqual(await page.evaluate(() => [__app.game.hero.skillPoints, __app.pendingAbility ?? null]), [3,null]);
  await page.keyboard.press('e'); // Passive in the third display position, saved at slot 3.
  await draw();
  assert.deepEqual(await page.evaluate(() => [__app.game.hero.skillPoints,
    __app.game.hero.upgrades.passive2, __app.game.hero.upgrades.ult]), [2,1,0]);
  await page.keyboard.press('q');
  await draw();
  assert.equal(await page.evaluate(() => __app.game.hero.upgrades.aura), 1);
  assert.equal(await page.locator('[data-spell=cinder_fan].spell-tile .spell-ranks').innerText(), '◆');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#upgradepanel .uphead').getAttribute('aria-expanded'), 'false');
  const spot = async (target, lift = 0) => page.evaluate(({ target, lift }) => {
    const a = __app;
    const actor = target === 'post' ? a.game.conquest.sites[0] : a.game.heroes[2];
    const { x,z } = actor;
    const v = a._projectSelectionPoint(x, z, a.map.groundY(x,z)+lift, a.canvas.getBoundingClientRect());
    return [v.x, v.y];
  }, { target, lift });
  for (const elevation of [.28, 1.3, 2.29]) {
    const xy = await spot('rival', elevation);
    await page.mouse.move(...xy);
    await draw();
    assert.equal(await page.locator('#game').getAttribute('data-order'), 'attack');
    await page.mouse.click(...xy, { button:'right' });
    assert.ok(await page.evaluate(() => __app.game.hero.orderId === __app.game.heroes[2].id));
  }
  await shot('selected');
  await page.keyboard.press('s');
  await page.keyboard.press('q');
  const post = await spot('post');
  await page.mouse.move(...post);
  await draw();
  assert.equal(await page.locator('#game').getAttribute('data-order'), 'aim');
  assert.ok(await page.evaluate(() => __app._aimRibbon.mesh.visible));
  await shot('cone');
  await page.mouse.click(...post);
  await draw();
  assert.ok(await page.evaluate(() => __app.game.hero.abilCd > 0 && !__app._aimRibbon.mesh.visible));
  for (const [width, height] of [[844,390],[390,844],[320,568]]) {
    await page.setViewportSize({ width, height });
    await draw();
    // Keep the dismiss control present while hit-testing all four keys.
    await page.evaluate(() => __app.ui.showFieldBanner('Stopped', 'info', 5000));
    await page.waitForSelector('#toasts .toast-info .toast-close');
    const separate = await page.evaluate(() => {
      const notice = document.querySelector('#toasts .toast-info').getBoundingClientRect();
      return ['#hero-practice','#minimap-wrap'].every(selector => {
        const box = document.querySelector(selector).getBoundingClientRect();
        return notice.right <= box.left || notice.left >= box.right ||
          notice.top >= box.bottom || notice.bottom <= box.top;
      });
    });
    assert.ok(separate, 'status messages clear Practice controls at ' + width);
    for (const control of ['run','fill','swap','end']) {
      const onTop = await page.locator('#practice-' + control).evaluate(el => {
        const b = el.getBoundingClientRect();
        return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === el;
      });
      assert.ok(onTop, 'practice ' + control + ' at ' + width);
    }
    // On a software renderer the optional screenshot can outlast the
    // notice. Test its actual bounds before waiting for the encoder.
    await shot('touch-' + width);
  }
  await page.tap('#practice-fill');
  assert.notEqual(await active(), 'BUTTON', 'tap returns shortcuts to the field');
  assert.equal(await page.evaluate(() => __app.game.hero.abilCd), 0);
  assert.equal(await page.innerText('#practice-run'),'Retry');
  await page.evaluate(()=>{
    __app._hitFeel = {hold:.07,gap:0};
    __app._presentHold = true;
  });
  await page.tap('#practice-run');
  await page.waitForFunction(()=>__app._practice?.waiting&&!__app._startLock);
  await draw();
  assert.deepEqual(await readyState(),ready,'Retry must restore the opening');
  assert.ok(await page.evaluate(()=>!__app._presentHold && __app.unitMeshes.has(__app.myHero().id)),
    'A hit in the previous fight must not hide the new hero');
  await page.tap('#practice-run');
  await page.waitForTimeout(90);
  await draw();
  assert.ok((await readyState()).steps>0);
  // The pause-menu restart must preserve the same unrecorded practice.
  await page.tap('#b-menu');
  await page.tap('#p-restart');
  await page.tap('#room-confirm-leave');
  await page.waitForFunction(() => !__app._startLock && !__app.ui.pauseOpen && !__app._preparingBattlefield);
  await draw();
  assert.ok(await page.evaluate(() => __app._practice?.game === __app.game &&
    __app.game.hero.level === 4 && !__app.paused), 'Pause > Restart stays in level-four Practice');
  assert.deepEqual(await readyState(), ready, 'no career log, same seed and same lineup after restarting');
  assert.equal(await page.locator('#hero-practice').count(), 1);
  await page.tap('#practice-swap');
  await page.waitForSelector('#hero-hall[open]');
  assert.equal(await page.getAttribute('#hall-roster [aria-pressed=true]','data-hero'), 'kesh');
  assert.equal(await page.locator('#hero-practice').count(), 0);
  await page.tap('#hall-close');
  assert.deepEqual(await memories(), before);
  assert.equal(await page.inputValue('#a-hero'), initial);
  assert.deepEqual(errors, []);
  console.log('Hall, full roster, live practice, hero targeting, cone and phone controls passed.');
} finally {
  await browser.close();
  await server.close();
}
