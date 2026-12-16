// Four isolated players on a local relay. Avoid GPU contention from four
// simultaneous WebGL canvases while testing seating, privacy and command flow.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { relay } from './coop-test-relay.mjs';

const server = await startReviewServer(), mail = await relay();
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pages = [], errors = [];
const heroes = ['sniper','tynor','tiger','scott'];
async function login(n, url) {
  const page = await browser.newPage({viewport:{width:1200, height:750}, reducedMotion:'reduce'});
  pages.push(page);
  page.on('pageerror', error => { errors.push(error.message); console.error(error); });
  page.setDefaultTimeout(65000);
  await page.addInitScript(base => {
    window.ZILLIONS_ASSET_BASE = location.origin;
    window.__zillionsShareRelay = base;
    localStorage.setItem('zillions_graphics_quality','low');
    window.RTCPeerConnection = function () { throw Error('Relay test'); };
  },mail.url);
  await page.route('**/*', route => [server.url,mail.url].includes(new URL(route.request().url()).origin)
    ? route.continue() : route.abort());
  await page.goto(server.url + '/?play=battles&quality=low&assetBase=',{waitUntil:'domcontentloaded'});
  await page.selectOption('#a-hero', heroes[n]);
  if (n === 0) await page.click('#a-friends');
  else {
    await page.click('#a-join');
    await page.fill('#a-link',url);
    await page.click('#a-join-form button');
    await page.waitForSelector('#share-ready');
  }
  await page.waitForFunction(() => window.__app?.renderer && document.querySelector('#room-roster .roomslot'));
  await page.evaluate(() => { __app.renderer.render = () => {}; });
  return page;
}
try {
  const host = await login(0);
  const link = await host.locator('#share-url').inputValue();
  assert.equal(new URL(link).origin,server.url);
  for (let i=1; i<4; i++) {
    const guest = await login(i,link);
    await host.waitForFunction(n => __app.peers.length === n && __app.peers.every(p=>p.open),i);
    await guest.waitForFunction(() => document.querySelector('#share-ready')?.disabled === false);
    console.log('Connected player', i+1);
  }
  for (const guest of pages.slice(1)) await guest.click('#share-ready');
  await host.waitForFunction(() => !document.querySelector('#s-start').disabled);
  assert.deepEqual(await host.locator('#room-roster .room-team').allTextContents(), ['West','West','East','East']);
  await host.click('#s-start');
  await Promise.all(pages.map(page=>page.waitForFunction(()=>__app.game?.conquest && !__app.startBarrier && __app.simFrame>20)));
  const roster = await Promise.all(pages.map(page=>page.evaluate(() => ({
    slot:__app.myPlayer, seats:__app.game.heroKeys,bots:__app.game.computerSeats,
  }))));
  console.log('Seated',roster);
  for (const [i, row] of roster.entries()) {
    assert.equal(row.slot,i);
    assert.deepEqual(row.seats,heroes);
    assert.deepEqual(row.bots,{});
  }
  // A private guest has Friends visible during battle. Leave the
  // minimap and the last spell reachable on either side of the breakpoints.
  for (const [width,height] of [[390,844],[568,320],[761,630],[844,390],[1100,700],[1160,720]]) {
    const guest = pages[1];
    await guest.setViewportSize({width,height});
    const trouble = await guest.evaluate(() => {
      const rect = sel => document.querySelector(sel).getBoundingClientRect();
      const social = rect('#social-entry');
      const issues = [];
      if (!social.width || !social.height) issues.push('missing Friends');
      for (const sel of ['#minimap-wrap','#banners','#command-deck']) {
        const area = rect(sel);
        if (social.x < area.right && social.right > area.x && social.y < area.bottom && social.bottom > area.y)
          issues.push('Friends overlaps ' + sel);
      }
      const abilities = rect('.hud-actions');
      const orders = rect('#command-orders');
      if (orders.width && abilities.y < orders.bottom && abilities.bottom > orders.y &&
          abilities.x < orders.right && abilities.right > orders.x) issues.push('orders over spells');
      return issues;
    });
    assert.deepEqual(trouble, [], 'guest viewport ' + width + 'x' + height + ': ' + trouble);
  }
  await pages[2].click('#ask-ally');
  await pages[2].click('[data-post="2"]');
  await pages[3].waitForSelector('[data-post="2"].help');
  assert.equal(await host.locator('[data-post="2"].help').count(),0);
  for (const [id, from, to, rival] of [[-1,0,1,2],[-2,3,2,1]]) {
    const selector = '[data-post="' + id + '"]';
    await pages[from].click('#ask-ally');
    await pages[from].click(selector);
    await pages[to].waitForSelector(selector + '.help');
    assert.equal(await pages[rival].locator(selector + '.help').count(),0);
    await pages[to].click('#ask-ally');
    await pages[to].click(selector);
    await pages[from].waitForFunction(()=>__app.game.conquest.pings[__app.myPlayer >> 1]?.ack);
    assert.ok(await pages[to].evaluate(()=>__app.myHero().orderX == null));
  }
  await Promise.all(pages.map(page => page.click('[data-post="0"]')));
  await host.waitForFunction(()=>{
    const g=__app.game, {x}=g.conquest.sites[0];
    return g.heroes.every(h=>h.orderX===x || Math.abs(h.x-x)<10);
  });
  // Test-only traffic. No account, public room, or external chat service.
  await pages[1].evaluate(()=>__app._sendGameChat('Local test'));
  await pages[3].getByText('Local test',{exact:true}).waitFor();
  await pages[3].click('#gamechat-log .chatwho');
  await pages[3].getByRole('button',{name:'Mute',exact:true}).click();
  await pages[1].waitForTimeout(850);
  await pages[1].evaluate(()=>__app._sendGameChat('Second local test'));
  await host.getByText('Second local test',{exact:true}).waitFor();
  assert.equal(await pages[3].locator('#gamechat-log .chatmsg').count(),0);
  assert.equal(await pages[1].locator('#gamechat-log .chatmsg').count(),2);
  assert.ok((await Promise.all(pages.map(page=>page.evaluate(()=>!__app.desynced)))).every(Boolean));
  assert.deepEqual(errors,[]);
  console.log('Four human heroes, both sides, post calls, local chat mute and orders passed.');
} finally { await browser.close(); mail.server.close(); await server.close(); }
