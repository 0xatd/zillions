import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { relay } from './coop-test-relay.mjs';

const server = await startReviewServer(), mail = await relay();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const out = process.env.QA_OUTPUT;
const errors = [];
const pages = [];
const shot = async (page, name) => { if (out) await page.screenshot({ path: out + '/' + name + '.png' }); };
async function client() {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  pages.push(page);
  page.setDefaultTimeout(60000);
  page.on('pageerror', error => { errors.push(error.message); console.error(error); });
  await page.addInitScript(url => {
    window.ZILLIONS_ASSET_BASE = location.origin;
    localStorage.setItem('zillions_graphics_quality', 'low');
    window.__zillionsShareRelay = url;
    window.RTCPeerConnection = function () { throw new Error('WebRTC blocked'); };
  }, mail.url);
  await page.route('**/*', route => [server.url, mail.url].includes(new URL(route.request().url()).origin)
    ? route.continue() : route.abort());
  return page;
}
// A constrained runner can skip the 3D draw passes during room verification.
// Keep the real renderer for local starts and all DOM checks.
async function configureRooms(page) {
  if (!process.argv.includes('--transport-only')) return;
  await page.waitForFunction(() => window.__app?.renderer);
  await page.evaluate(() => { __app.renderer.render = () => {}; });
}
const ready = page => page.waitForFunction(() => window.__app?.game?.conquest && !__app.game.over
  && !__app._startLock && !__app._preparingBattlefield && !__app._loadingZoom
  && (!__app.netMode || !__app.startBarrier && __app.simFrame >= 15), null, { timeout: 120000 });
const read = page => page.evaluate(() => ({
  heroes: __app.game.heroKeys, bots: __app.game.computerSeats, sides: __app.game.castleRelations.sides,
  difficulty: __app.game.diffKey, code: __app._shareCode, seat: __app.myPlayer, role: __app.mpRole,
}));
async function finish(page, seat) {
  await page.evaluate(i => {
    // Stage only the final hit and the scoreboard totals. Consume the normal end events.
    const game = __app.game;
    game.heroes[0].heroKills = 2;
    game.heroes[0].heroAssists = 1;
    game.conquest.captures = [2, 1];
    game.conquest.reinforcements = [8, 2];
    Object.assign(game.conquest.contributions[0],{damage:1543,healing:93.56,captures:2});
    Object.assign(game.conquest.contributions[1],{damage:284,healing:4142,shields:160,captures:1});
    Object.assign(game.conquest.contributions[2],{damage:2421,healing:283,captures:1});
    game._damageBuilding(game.hqFor(i), 99999);
    game.update(1/30);
    __app._consumeEvents();
  }, seat);
  await page.locator('.conquest-results').waitFor();
  assert.equal(await page.locator('.conquest-results h1').textContent(), seat === 2 ? 'Victory' : 'Defeat');
  assert.equal(await page.locator('.conquest-player').count(), 4);
  assert.deepEqual(await page.locator('.conquest-player').first().locator('td').allTextContents(), ['2','0','1']);
  assert.match(await page.locator('.conquest-side').first().innerText(), /2 captures · 8 troops/);
  assert.ok(await page.evaluate(() => __app._customBattle && !__app._match.ticket && !__app._soloSession
    && !localStorage.getItem('zillions_save') && !localStorage.getItem('zillions:last-custom-map')));
}
const title = page => page.waitForFunction(() => window.__app?.ui._lastScreen === 'account'
  && !window.__app.game && !new URL(location.href).searchParams.has('coop'));
try {
  if (out) await mkdir(out, { recursive: true });
  const host = await client();
  await host.goto(server.url + '/?play=battles&assetBase=&quality=low', { waitUntil: 'domcontentloaded' });
  await host.selectOption('#a-hero','tynor');
  await host.selectOption('#a-difficulty','brutal');
  await host.click('#a-conquest');
  await ready(host);
  const lineup = await read(host);
  assert.equal(lineup.heroes[0], 'tynor');
  assert.equal(lineup.difficulty, 'brutal');
  const seed = await host.evaluate(() => __app.game.rngSeed);
  await host.waitForFunction(() => __app.game.steps >= 15);
  const replay = await host.evaluate(async () =>
    (await import('/src/share-replay.js')).buildShareReplay(__app.game));
  assert.ok(replay, 'live game can be replayed');
  await finish(host, 2);
  await host.keyboard.press('Escape');
  await host.keyboard.press('v');
  assert.ok(await host.locator('#b-siege-rematch').isVisible());
  for (const [width, height] of [[1366,768], [844,390], [568,320], [320,568], [390,844]]) {
    await host.setViewportSize({ width, height });
    await host.waitForFunction(w=>innerWidth === w,width);
    await shot(host, 'result-' + width);
    assert.ok(await host.locator('.conquest-results .endactions button').evaluateAll(buttons =>
      buttons.every(b => {
        const { x,y,width,height } = b.getBoundingClientRect();
        return height >= 44 && b.contains(document.elementFromPoint(x+width/2,y+height/2));
      })), 'controls ' + width);
    assert.ok(await host.locator('.conquest-results').evaluate(e =>
      e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1), 'overflow ' + width);
  }
  for (const [width,height] of [[1366,768],[844,390],[568,320],[320,568],[390,844]]) {
    await host.setViewportSize({ width,height });
    await host.click('#b-field-report');
    await host.waitForSelector('#field-report[open]');
    for (const [key,total] of [['damage','1,543'],['captures','2'],['shields','0'],['healing','94']]) {
      await host.click('[data-measure="'+key+'"]');
      assert.equal(await host.locator('#field-report section:visible .compare-hero strong').first().textContent(),total);
      assert.equal(await host.locator('#field-report section:visible .compare-hero').count(),4);
      const tracks = await host.locator('#field-report section:visible .compare-track').evaluateAll(list=>
        list.map(el=>el.getBoundingClientRect().width));
      assert.ok(Math.min(...tracks)>80 && Math.max(...tracks)-Math.min(...tracks)<1,'chart scale '+width);
      assert.equal(await host.locator('#field-report section:visible .hero-medallion:visible').count(),4);
      assert.ok(await host.locator('#field-report').evaluate(el=>el.scrollHeight <= el.clientHeight+1
        && el.scrollWidth <= el.clientWidth+1),'comparison overflow '+width+' '+key);
    }
    await shot(host, 'stats-'+width);
    if (width===568) await host.keyboard.press('Escape');
    else await host.click('#report-close');
    assert.equal(await host.locator('#field-report[open]').count(),0);
  }
  assert.match(await host.locator('.conquest-career summary').textContent(), /1 of 1 won.*First victory/);
  await host.locator('.conquest-career summary').click();
  assert.match(await host.locator('.conquest-career').innerText(), /2 captures.*8 troops/);
  await shot(host, 'history-390');
  await host.setViewportSize({ width: 320, height: 568 });
  await host.locator('#b-clear-career').scrollIntoViewIfNeeded();
  await shot(host, 'history-320');
  assert.ok(await host.locator('.conquest-results').evaluate(e => e.scrollWidth <= e.clientWidth + 1));
  await host.setViewportSize({ width: 390, height: 844 });
  await host.click('#b-siege-rematch');
  await ready(host);
  assert.deepEqual(await read(host), lineup);
  assert.notEqual(await host.evaluate(() => __app.game.rngSeed), seed);
  await finish(host, 0);
  await host.keyboard.press('Escape');
  assert.ok(await host.locator('.conquest-results #b-restart').isVisible());
  await shot(host, 'loss');
  await host.click('#b-restart');
  await title(host);
  assert.match(await host.locator('#a-career').innerText(), /Lorn.*1 of 2 won/);
  await shot(host, 'title');
  await host.selectOption('#a-hero', 'draco');
  assert.ok(await host.locator('#a-career').isHidden());
  assert.equal(await host.locator('#a-career').textContent(), '');
  await host.selectOption('#a-hero', 'tynor');
  assert.match(await host.locator('#a-career').innerText(), /1 of 2 won/);
  console.log('Local victory, defeat, scoreboard, fresh rematch, progression isolation and hero records passed.');
  await host.evaluate(raw => __app.startReplay(raw), replay);
  await host.locator('#replay-seed').waitFor();
  const activeOrders = '.spell-tile:enabled, #stancebar button:enabled';
  await host.waitForFunction(selector => document.querySelectorAll('.spell-tile').length === 4
    && !document.querySelector(selector), activeOrders);
  await host.keyboard.press('a');
  assert.equal(await host.evaluate(() => !!__app._attackMoveArmed), false);
  await host.locator('#replay-seed').click();
  await ready(host);
  assert.deepEqual(await read(host), lineup);
  assert.ok(await host.evaluate(seed => __app.game.rngSeed === seed && __app._seedRun, seed));
  assert.equal(await host.locator('#stancebar button:enabled').count(), 4);
  assert.ok(await host.locator('.spell-tile:enabled').count());
  await finish(host, 2);
  assert.equal(await host.locator('.conquest-career, #b-siege-rematch').count(), 0);
  await host.click('#b-restart');
  await title(host);
  assert.match(await host.locator('#a-career').innerText(), /1 of 2 won/);
  console.log('Play this seed retained the full roster without updating the local record.');
  await host.setViewportSize({ width: 1280, height: 800 });
  await host.click('#a-conquest');
  await ready(host);
  await finish(host, 2);
  await host.locator('.conquest-career summary').click();
  await shot(host, 'history-desktop');
  host.once('dialog', dialog => dialog.accept());
  await host.click('#b-clear-career');
  assert.match(await host.locator('.conquest-career').innerText(), /cleared/);
  assert.ok(await host.evaluate(() => !localStorage.getItem('zillions:conquest:career:1')));
  console.log('Explicitly clearing the local record passed.');
  if (!process.argv.includes('--local-only')) {
    await host.evaluate(()=>{__app.profile.quickSetupDone=true;});
    await host.click('#b-conquest-invite');
    await host.waitForSelector('#share-url');
    await host.keyboard.press('Escape');
    assert.ok(await host.isVisible('#a-friends.is-focus:focus'));
    assert.ok(await host.evaluate(()=>!__app._shareLobby && !__app.ui._shareLive && !__app._tab.ownsLease()
      && !new URLSearchParams(location.search).has('coop')));
    await host.evaluate(()=>{__app.profile.quickSetupDone=false;});
    await host.click('#a-conquest');
    await ready(host);
    await finish(host,2);
    await host.click('#b-conquest-invite');
    await host.locator('#share-url').waitFor();
    console.log('Room opened.');
    const link = await host.locator('#share-url').inputValue();
    assert.equal(new URL(link).origin, server.url);
    const guest = await client();
    await guest.goto(link, { waitUntil: 'domcontentloaded' });
    const start = async () => {
      await Promise.all(pages.map(configureRooms));
      await guest.locator('#share-ready').click();
      console.log('Guest signaled Ready.');
      await host.waitForFunction(() => document.querySelector('#s-start')?.disabled === false);
      await host.click('#s-start');
      console.log('Host started.');
      await Promise.all(pages.map(ready));
      const data = await Promise.all(pages.map(read));
      assert.equal(data[0].heroes[0], 'tynor');
      assert.equal(data[0].difficulty, 'brutal');
      assert.deepEqual(data[0].heroes, data[1].heroes);
      assert.deepEqual(data.map(d => d.seat), [0,1]);
      assert.deepEqual(data.map(d => d.role), ['host','guest']);
      return data;
    };
    const first = await start();
    const session = await guest.evaluate(() => __app._shareSession);
    console.log('Friend joined from local results, same hero and difficulty.');
    await Promise.all(pages.map(page => finish(page, 2)));
    await shot(guest, 'guest');
    await guest.click('#b-invite-rematch');
    assert.ok(await guest.locator('#b-invite-rematch').isDisabled());
    console.log('Guest chose to rejoin.');
    await host.click('#b-invite-rematch');
    console.log('Host reopened the room.');
    await Promise.all(pages.map(page => page.waitForFunction(() => window.__app?._shareLobby
      && !__app.game && !__app._shareLobby.started)));
    await guest.getByText(/You're in as /).waitFor();
    const joined = await guest.evaluate(() => __app._shareSession);
    assert.notEqual(joined, session);
    // A guest can see the published invite while the reloaded host is
    // still setting up the room. Check readiness for that guest session.
    await host.waitForFunction(id => window.__app?._shareLobby?.seats.some(s => !s.host && s.session === id)
      && document.querySelector('#share-url'), joined);
    assert.ok(await host.locator('#s-start').isDisabled());
    assert.ok(await host.evaluate(() => __app._shareLobby.seats.every(s => s.host || !s.ready)));
    assert.deepEqual(await start(), first);
    console.log('Same room, lineup, new session and new Ready passed.');
    await Promise.all(pages.map(page => finish(page, 0)));
    await host.click('#b-restart');
    await Promise.all(pages.map(title));
    console.log('Both peers returned to the title.');
  }
  assert.deepEqual(errors, []);
} catch (error) {
  console.error(error);
  for (const [i, page] of pages.entries()) {
    console.error(await page.evaluate(() => [window.__app?.ui._lastScreen, document.body.innerText.slice(-1000)]).catch(() => null));
    await shot(page, 'failed-' + i).catch(() => {});
  }
  throw error;
} finally { await browser.close(); mail.server.close(); await server.close(); }
