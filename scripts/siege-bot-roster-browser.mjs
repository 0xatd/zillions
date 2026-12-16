import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { relay } from './coop-test-relay.mjs';
import { startReviewServer } from './playability-static-server.mjs';

const site = await startReviewServer();
const mail = await relay();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
});
const out = process.env.QA_OUTPUT;
const errors = [];
async function open(url) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true,
  });
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(relay => {
    window.ZILLIONS_ASSET_BASE = location.origin;
    window.__zillionsShareRelay = relay;
    window.RTCPeerConnection = function () { throw Error('Local relay only'); };
  }, mail.url);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  return page;
}
async function shot(page, name) {
  if (out) await page.screenshot({ path: out + '/' + name + '.jpg', quality: 90 });
}
try {
  if (out) await mkdir(out, { recursive: true });
  const host = await open(site.url + '/?quality=low');
  const tap = selector => host.locator(selector).tap();
  const slot = (seat, type) => host.selectOption(`[data-host-slot="${seat}"]`, type);
  const team = (seat, value) => host.selectOption(`[data-host-team="${seat}"]`, value);
  const start = host.locator('#s-start');
  await tap('#a-play');
  await host.locator('#cu-search').fill('Long Siege');
  await tap('.custom-map-row');
  await host.selectOption('#cu-rules', 'battle-or-ally');
  await tap('#cu-stage');
  assert.equal(await start.isDisabled(), true);
  assert.match(await host.locator('.room-side-guide').innerText(), /Computer/);
  await slot(2, 'computer');
  assert.ok(await start.isEnabled());
  await team(2, '0');
  assert.ok(await start.isDisabled(), 'the invasion is not a rival commander');
  await host.selectOption('[data-computer-hero="2"]', 'alexander');
  await host.selectOption('[data-computer-diff="2"]', 'brutal');
  await slot(3, 'computer');
  await slot(4, 'computer');
  await team(4, '2');
  assert.match(await host.locator('.room-roster-heading').innerText(), /1 ally bot · 2 enemy bots/);
  assert.match(await host.locator('#room-roster > .scripted-opponent').innerText(), /Always hostile/);
  assert.equal(await host.locator('.roomslots .roomslot').count(), 4);
  await team(1, '2');
  assert.deepEqual(await host.locator('.bot-side strong').allTextContents(), ['Enemy bot', 'Ally bot', 'Ally bot']);
  for (const [width, height] of [[1280, 720], [844, 390], [568, 320], [320, 568], [390, 844]]) {
    await host.setViewportSize({ width, height });
    await host.locator('.setup-scroll').evaluate(el => { el.scrollTop = 0; });
    await host.waitForTimeout(150);
    await shot(host, 'bots-' + width);
    const fits = await host.locator('.setup-scroll').evaluate(el =>
      el.scrollWidth <= el.clientWidth && [...el.querySelectorAll('.roomslot')].every(row => row.scrollWidth <= row.clientWidth));
    assert.ok(fits, 'horizontal overflow at ' + width);
    for (const selector of ['#s-back', '#s-invite', '#s-start', '#social-toggle']) {
      assert.ok(await host.locator(selector).evaluate(button => {
        const r = button.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight && button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }), selector + ' inaccessible at ' + width);
    }
  }
  await slot(4, 'open');
  await tap('#s-invite');
  await host.locator('#share-url').waitFor();
  assert.doesNotMatch(await host.locator('.room-side-guide').innerText(), /Set a slot to Open/);
  assert.equal(await host.locator('[data-computer-diff="2"]').inputValue(), 'brutal');
  assert.equal(await host.locator('[data-computer-hero="2"]').inputValue(), 'alexander');
  const guest = await open(await host.locator('#share-url').inputValue());
  await guest.locator('.roomslot.you').waitFor();
  assert.equal(await guest.locator('.roomslot.you .roomseat').innerText(), 'P4');
  assert.equal(await guest.locator('#room-roster select').count(), 0);
  assert.match(await guest.locator('.room-side-guide').innerText(), /host/);
  assert.match(await guest.locator('.slot-computer').first().innerText(), /Enemy bot · Alexander Thomas/);
  await shot(guest, 'guest');
  await team(4, '2');
  await team(2, '2');
  await guest.locator('.roomslot[data-side="Ally"]').nth(1).waitFor();
  assert.ok(await start.isDisabled());
  await team(2, '1');
  await guest.locator('.roomslot[data-side="Enemy"]').waitFor();
  await guest.locator('#share-ready').tap();
  await host.locator('#s-start:enabled').waitFor();
  await shot(host, 'invite');
  await guest.close();
  await host.close();

  const coop = await open(site.url + '/?play=battles&quality=low');
  await coop.locator('#a-classic').tap();
  await coop.locator('#a-host').tap();
  await coop.locator('#share-url').waitFor();
  await coop.selectOption('[data-host-slot="2"]', 'computer');
  assert.equal(await coop.locator('.bot-side strong').innerText(), 'Ally bot');
  assert.match(await coop.locator('.room-side-guide').innerText(), /Battle or Ally/);
  assert.equal(await coop.locator('[data-host-team]').count(), 0);
  await shot(coop, 'defend');
  await coop.selectOption('[data-host-slot="3"]', 'computer');
  await coop.selectOption('[data-host-slot="4"]', 'closed');
  assert.match(await coop.locator('.room-side-guide').innerText(), /Set a slot to Open/);
  assert.deepEqual(errors, []);
  console.log('Offline, host, guest, team changes and cooperative bots passed.');
} finally {
  await browser.close();
  mail.server.close();
  await site.close();
}
