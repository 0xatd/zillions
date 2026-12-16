// Two independent players use the Hall in a private invite. Check the
// actual guest Ready handshake before and after an in-room hero change.
// CHROME_PATH=/path/to/chromium node scripts/hero-invite-browser.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { relay } from './coop-test-relay.mjs';
import { HEROES } from '../src/config.js';
import { bannerName, wilds } from '../src/briarford.js';

const server = await startReviewServer(), mail = await relay();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const errors = [], screens = process.env.QA_OUTPUT;
async function client(phone) {
  const page = await browser.newPage({ reducedMotion:'reduce', hasTouch:phone,
    viewport:phone ? { width:390,height:844 } : { width:1366,height:768 } });
  page.setDefaultTimeout(90000);
  page.on('pageerror',err => errors.push(err.message));
  await page.addInitScript(url => {
    window.ZILLIONS_ASSET_BASE = location.origin;
    localStorage.setItem('zillions_graphics_quality','low');
    window.__zillionsShareRelay = url;
    window.RTCPeerConnection = function () { throw new Error('Test relay'); };
  }, mail.url);
  await page.route('**/*',r => [server.url,mail.url].includes(new URL(r.request().url()).origin)
    ? r.continue() : r.abort());
  await page.goto(server.url+'/?play=battles&quality=low&assetBase=',{ waitUntil:'domcontentloaded' });
  await page.waitForSelector('#a-friends');
  // Leave the shared 3D Hall renderer running on both clients.
  if (!screens) await page.evaluate(() => { __app.renderer.render = () => {}; });
  return page;
}
const shot = async (p,n) => {
  if (screens) await p.screenshot({ path:screens+'/'+n+'.jpg', quality:94 });
};
const ready = page => page.waitForSelector('#share-ready[aria-pressed=false]:enabled');
async function select(page, key, touch) {
  const press = selector => touch ? page.tap(selector) : page.click(selector);
  if (!await page.locator('#room-explore').isVisible()) await press('#match-options summary');
  for (const id of ['#levelrow','#cultureseg']) assert.ok(await page.isHidden(id), id);
  assert.doesNotMatch(await page.innerText('#match-options-summary'),/European/);
  await press('#room-explore');
  await page.waitForSelector('#hero-hall[open] canvas');
  assert.ok(!await page.isVisible('#hall-practice'));
  assert.equal(await page.locator('#hall-roster button').count(),20);
  await press('#hall-roster button[data-hero='+key+']');
  assert.equal(await page.textContent('#hall-name'),bannerName(HEROES[key]));
  await shot(page,key+'-choice');
  await press('#hall-pick');
  await page.locator('#hero-hall[open]').waitFor({ state:'detached' });
  await page.waitForFunction(key=>__app.ui.selectedHero===key,key);
  assert.equal(await page.getAttribute('#herorow .sel','data-key'),key);
  assert.ok((await page.textContent('#match-options-summary')).includes(bannerName(HEROES[key])));
  if (await page.locator('#match-options[open]').count()) await press('#match-options summary');
}
try {
  const [host,guest] = await Promise.all([client(false),client(true)]);
  const released = async () => assert.ok(await host.evaluate(() =>
    !__app.ui._shareLive && !__app._shareLobby && !__app._tab.ownsLease()
    && !new URLSearchParams(location.search).has('coop')));
  // Title invites are a shortcut. Both exits must close the lobby and
  // return keyboard and gamepad focus to the same button, even on a replay.
  for (const returning of [false, true]) {
    await host.evaluate(done => { __app.profile.quickSetupDone = done; }, returning);
    if (returning) await host.keyboard.press('Enter');
    else await host.click('#a-friends');
    await host.waitForSelector('#s-back');
    assert.ok(await host.evaluate(() => __app.ui._shareLive && __app._tab.ownsLease()));
    if (returning) await host.click('#s-back');
    else await host.keyboard.press('Escape');
    assert.ok(await host.isVisible('#a-friends.is-focus:focus'));
    await released();
  }
  // A reload loses the transient button, but Back must still tear down
  // the room. Use a real rejoin and a guest invite with no live host.
  for (const escape of [false,true]) {
    await host.click('#a-friends');
    await host.waitForSelector('#share-url');
    await host.reload({waitUntil:'domcontentloaded'});
    await host.waitForSelector('#share-url');
    await host.evaluate(()=>{__app.profile.quickSetupDone=true;});
    if (escape) await host.keyboard.press('Escape');
    else await host.click('#s-back');
    assert.ok(await host.isVisible('#a-join:focus'));
    await released();
  }
  await guest.goto(server.url+'/?coop=abcde23456&custom=1',{waitUntil:'domcontentloaded'});
  await guest.waitForSelector('#share-back');
  await guest.evaluate(()=>{
    __app.profile.quickSetupDone=true;
    __app.ui.setAccount({enabled:true,ready:true,signedIn:true,needsUsername:true});
  });
  assert.ok(await guest.isVisible('#share-back'), 'username hydration leaves a private invite in place');
  await guest.evaluate(()=>__app.ui.setAccount({enabled:true,ready:true,signedIn:true,username:'guest_fixture'}));
  assert.ok(await guest.isVisible('#share-back'));
  await guest.keyboard.press('Escape');
  await guest.waitForSelector('#a-join:focus');
  assert.ok(await guest.evaluate(()=>!__app.ui._shareLive && !location.search.includes('coop=')));
  await host.click('#a-play');
  for (const escape of [true, false]) {
    await host.click('#cu-invite');
    await host.waitForSelector('#s-back');
    if (escape) {
      await host.evaluate(() => __app.ui._confirmRoomExit());
      await host.keyboard.press('Escape');
      assert.ok(await host.isHidden('#room-confirm'));
      assert.ok(await host.isVisible('#s-back'));
      assert.ok(await host.evaluate(() => __app.ui._shareLive && __app._tab.ownsLease()));
      await host.keyboard.press('Escape');
    } else await host.click('#s-back');
    assert.ok(await host.isVisible('#cu-invite:focus'));
    await released();
  }
  const escapeInvite = async trigger => {
    await host.waitForSelector('#share-url');
    assert.ok(await host.evaluate(() => __app.ui._shareLive && __app._tab.ownsLease()));
    await host.keyboard.press('Escape');
    assert.ok(await host.isVisible(trigger + ':focus'), 'return to ' + trigger);
    await released();
  };
  await host.locator('.custom-map-row').filter({ hasText:'Twin Outposts' }).click();
  await host.selectOption('#cu-rules', 'practice');
  await host.click('#cu-stage');
  await host.selectOption('[data-host-slot="2"]', 'computer');
  await host.click('#s-invite');
  await escapeInvite('#cu-stage');
  await host.click('#cu-back');
  await host.click('#a-classic');
  await host.click('#a-host');
  await escapeInvite('#a-host.is-focus');
  await host.click('#a-bots');
  await host.selectOption('[data-host-slot="4"]', 'open');
  await host.click('#s-invite');
  await escapeInvite('#a-bots.is-focus');
  await host.click('#a-front');
  await host.evaluate(() => { __app.profile.quickSetupDone = false; });
  await host.click('#a-friends');
  await host.click('[data-invite-side=opponents]');
  const link = await host.locator('#share-url').inputValue();
  await guest.tap('#a-join');
  await guest.fill('#a-link',link);
  await guest.tap('#a-join-form button');
  await ready(guest);
  const peers=[host,guest];
  const seated=async keys => {
    await Promise.all(peers.map(page=>page.waitForFunction(keys => {
      const seats=__app._shareLobby?.seats;
      return seats?.length===2 && seats.every((s,i) => s.hero===keys[i] && (s.host || !s.ready));
    },keys)));
    await ready(guest);
    assert.ok(await host.isDisabled('#s-start'));
  };
  for(let i=0;i<wilds.length;i+=2) {
    const pair=wilds.slice(i,i+2);
    await select(host,pair[0],false);
    await select(guest,pair[1],true);
    await seated(pair);
    await guest.tap('#share-ready');
    await host.waitForSelector('#s-start:enabled');
    console.log(pair.join(' vs ')+' · guests and host agree after Ready.');
  }
  await Promise.all(peers.map((p,i)=>shot(p,'ready-'+i)));
  await host.click('#s-start');
  await Promise.all(peers.map(p=>p.waitForFunction(()=>__app.game?.conquest && __app.netMode
    && !__app.startBarrier && __zillionsProbe().hashLog.length >= 2,null,{timeout:130000})));
  const data=await Promise.all(peers.map(p=>p.evaluate(()=>({key:__app.myHero().key, seat:__app.myPlayer,
    heroes:__app.game.heroKeys, hash:__zillionsProbe().hashLog, practice:!!__app._practice}))));
  assert.deepEqual(data.map(d=>d.seat),[0,2]);
  assert.deepEqual(data.map(d=>d.key),wilds.slice(-2));
  assert.deepEqual(data[0].heroes,data[1].heroes);
  assert.ok(data.every(d=>!d.practice));
  const west=new Map(data[0].hash), shared=data[1].hash.filter(([n])=>west.has(n));
  assert.ok(shared.length>=2);
  for(const [n,hash] of shared) assert.equal(west.get(n),hash);
  assert.ok(await guest.evaluate(() => {
    // Long relay diagnostics must shrink before the Menu wraps under the posts.
    const net = document.querySelector('#netdiag');
    const text = net.textContent;
    net.textContent = '⚠ relay 128ms · J104 · B3/5';
    const posts = document.querySelector('#banners > div').getBoundingClientRect();
    const menu = document.querySelector('#b-menu').getBoundingClientRect();
    net.textContent = text;
    return menu.height > 0 && menu.right <= innerWidth && menu.bottom <= posts.top;
  }), 'guest Menu is fully visible at 390px');
  // A reconnect notice shares the line beneath the five field orders.
  for (const page of peers) {
    const visible = await page.evaluate(() => {
      const line = () => [...document.querySelectorAll('#banners small, #join-march, #waitind')]
        .filter(el => el.getClientRects().length).map(el => el.id || el.tagName);
      __app.ui.setWaiting(false);
      const before = line();
      __app.ui.setWaiting(true, 'Waiting for the next host update…', {retry:true});
      const waiting = line();
      __app.ui.setWaiting(false);
      return {before, waiting, after:line()};
    });
    assert.deepEqual(visible.waiting, ['waitind']);
    assert.deepEqual(visible.after, visible.before);
  }
  assert.deepEqual(errors,[]);
  console.log('Independent desktop and phone picks, guest Ready reset and shared battle verified.');
} finally {
  await browser.close();
  mail.server.close();
  await server.close();
}
