import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport:{width:390,height:844}, hasTouch:true, reducedMotion:'reduce' });
page.setDefaultTimeout(60000);
const edges = (...keys) => page.evaluate(keys => {
  const pad = window.__pad;
  for (const key of keys) {
    pad.buttons[key] = { pressed:true };
    __app.ui.pollMenuPad();
    pad.buttons[key].pressed = false;
    __app.ui.pollMenuPad();
  }
  return [__app.ui._lastScreen, document.activeElement.id];
}, keys);
const A = 0, B = 1, up = 12, down = 13, left = 14, right = 15;
const errors = [];
try {
  page.on('pageerror', e => errors.push(e.stack));
  await page.route('**/*',route => new URL(route.request().url()).origin === server.url ? route.continue() : route.abort());
  await page.goto(server.url + '/?assetBase=&quality=low', { waitUntil:'domcontentloaded' });
  await page.locator('#a-story').waitFor();
  await page.evaluate(() => {
    window.__pad = { buttons:[], axes:[] };
    Object.defineProperty(navigator,'getGamepads',{ configurable:true, value:()=>[window.__pad] });
  });
  assert.equal(await page.locator('#screen-account .is-focus').getAttribute('id'), 'a-story');
  assert.equal((await edges(down))[1], 'a-dungeon');
  assert.equal((await edges(down))[1], 'a-play');
  assert.equal((await edges(down))[1], 'a-battles');
  assert.equal((await edges(A))[1], 'a-guided');
  assert.equal((await edges(B))[1], 'a-battles');
  await edges(A);
  await page.locator('#a-conquest').waitFor();
  assert.equal(await page.locator('#screen-account .is-focus').getAttribute('id'), 'a-guided');
  const hero = await page.inputValue('#a-hero');
  assert.equal((await edges(down,down,down,right))[1], 'a-difficulty');
  assert.equal(await page.inputValue('#a-difficulty'), 'brutal');
  assert.equal((await edges(left,up,up,up,up,up,A))[1], 'a-hero');
  assert.notEqual(await page.inputValue('#a-hero'), hero);
  assert.equal(await page.inputValue('#a-difficulty'), 'normal');
  assert.equal((await edges(left,down,down))[1], 'a-guided');
  // Leave the first standard controller idle. The second should drive
  // the same menus without a reconnect, even with a gap in the device list.
  await page.evaluate(() => {
    Object.assign(window.__pad,{index:2,mapping:'standard',axes:[0,0,0,0]});
    const idle={index:0,mapping:'standard',axes:[0,0,0,0],buttons:[]};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[idle,null,window.__pad]});
    __app.ui.pollMenuPad();
  });
  assert.equal(await page.inputValue('#a-hero'), hero);
  assert.ok(await page.evaluate(() => !__app.game));
  console.log('Play stays first. Hero and difficulty cycle without starting a game.');
  assert.equal((await edges(up,up,up,A))[1], 'hall-close');
  assert.equal((await edges(down))[1], 'hall-filter');
  await edges(down,A);
  assert.ok(await page.evaluate(() => document.activeElement.matches('#hall-roster [aria-pressed="true"]')));
  for (let row=0;row<10;row++) if ((await edges(down))[1] === 'hall-watch') break;
  assert.equal((await edges(A))[1], 'film-close');
  assert.equal((await edges(down,A))[1], 'film-slow');
  assert.equal(await page.locator('#hall-film video').evaluate(v => v.playbackRate), .5);
  assert.equal((await edges(B))[1], 'hall-watch');
  assert.ok(await page.locator('#hero-hall').isVisible());
  assert.ok(!await page.locator('#hall-film').isVisible());
  assert.equal((await edges(B))[1], 'a-roster');
  assert.equal((await edges(down,down,down,down,down))[1], 'a-teams');
  await edges(A);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.seat),'1');
  const ally = () => page.innerText('#teams-seats [data-seat="1"] b');
  const original = await ally();
  await edges(down,right,down,A);
  assert.ok(await page.evaluate(() => document.activeElement.matches('#teams-pool [aria-pressed="true"]')));
  assert.notEqual(await ally(),original);
  assert.equal((await edges(B))[1], 'a-teams');
  await edges(A);
  assert.equal(await ally(),original,'cancel leaves the original lineup in place');
  await edges(B);
  console.log('Hall, nested battle film, portrait rows, ally choice and cancel passed.');
  assert.equal((await edges(down))[1], 'a-difficulty');
  assert.equal((await edges(down,down,A))[1], 'a-link');
  assert.equal((await edges(down,down))[1], 'a-public');
  await edges(B);
  assert.ok(!await page.locator('#a-join-dialog').isVisible());
  // A local auth fixture exercises the guest prompt without any sign-in.
  await page.evaluate(() => __app.ui.setAccount({ ready:true, enabled:true, signedIn:false }));
  await edges(A,down,down,down,A);
  assert.match(await page.innerText('#a-link-error'), /Sign in to host/);
  assert.equal(await page.innerText('#a-siege-title'), 'Briarford');
  assert.equal(await page.evaluate(() => __app.ui._lastScreen), 'account');
  assert.equal((await edges(A))[1], 'a-google');
  await edges(B);
  assert.ok(!await page.locator('#account-card').isVisible());
  await page.evaluate(() => __app.ui.setAccount({ ready:true, enabled:false, signedIn:false, reason:'static' }));
  await edges(A,down,down,down,A);
  assert.match(await page.innerText('#a-link-error'), /Sign-in is unavailable/);
  assert.equal(await page.innerText('#a-link-error button'), 'Invite friends');
  await edges(B);
  console.log('Guest public hosting stays on Briarford and offers Account or a private invite.');
  await page.evaluate(() => {
    __app.ui.setAccount({ ready:true, enabled:true, signedIn:true, username:'local_fixture' });
    window.__create = __app.ui.cb.onCustomCreate;
    __app.ui.cb.onCustomCreate = options => { window.__hosted = options; };
  });
  await edges(A,down,down,down,A);
  assert.deepEqual(await page.evaluate(() => [window.__hosted?.mapId, window.__hosted?.visibility]), [1000008, 'public']);
  await edges(B);
  await page.evaluate(() => {
    __app.ui.cb.onCustomCreate = window.__create;
    __app.ui.setAccount({ ready:true, enabled:false, signedIn:false, reason:'static' });
  });
  await edges(A,down,down,A);
  await page.locator('#screen-custom.cu-rooms').waitFor();
  await edges(B);
  await page.locator('#a-conquest').waitFor();
  console.log('Join dialog closes and reopens, public rooms open and Back returns to title.');
  await edges(down,down,A);
  await page.locator('#screen-daily').waitFor();
  assert.equal((await edges(down))[1], 'daily-play');
  await edges(B);
  await page.locator('#a-conquest').waitFor();
  await edges(up,A);
  await page.locator('#screen-custom').waitFor();
  const focus = async selector => {
    for (let i=0;i<70;i++) {
      if (await page.evaluate(s => document.activeElement?.matches(s), selector)) return;
      await edges(down);
    }
    throw Error('Could not focus ' + selector);
  };
  await focus('[data-filter="labyrinth"]');
  await edges(A);
  await focus('.custom-map-row');
  assert.equal((await edges(A))[1], 'cu-join');
  assert.ok(await page.evaluate(() => !__app.game));
  await edges(A);
  await page.waitForFunction(() => __app.game?.levelId === 9001 && !__app._startLock && !__app._preparingBattlefield && !__app._loadingZoom);
  console.log('Custom filters, rows and explicit Play passed.');
  // Hold A across a battle ending. Do not release until results have had
  // several normal animation frames in which to consume it.
  await page.evaluate(() => {
    window.__pad.buttons[0] = {pressed:true};
    __app.game._gameOver(true);
    __app._consumeEvents();
  });
  await page.locator('#b-next-scenario').waitFor();
  await page.waitForFunction(() => __app.ui._pad?.accept === true);
  await page.evaluate(() => { window.__pad.buttons[0].pressed = false; __app.ui.pollMenuPad(); });
  assert.equal(await page.evaluate(() => __app.game.levelId),9001);
  assert.equal((await edges(down))[1], 'b-next-scenario');
  await edges(A);
  await page.waitForFunction(() => __app.game?.levelId === 9002 && !__app._startLock && !__app._preparingBattlefield && !__app._loadingZoom);
  await page.evaluate(() => { __app.game._gameOver(false); __app._consumeEvents(); __app.ui.pollMenuPad(); });
  assert.equal((await edges(down))[1], 'b-solo-retry', 'a loss defaults to Retry, not Skip');
  await edges(B);
  await page.locator('#screen-custom').waitFor();
  await edges(B);
  await page.locator('#a-conquest').waitFor();
  console.log('Daily and Custom Back, held A, Next, defeat Back and title return passed.');
  await edges(down,A);
  await page.locator('#screen-daily').waitFor();
  await edges(down,A);
  await page.waitForFunction(() => __app.game?.mode === 'daily' && !__app._preparingBattlefield && !__app._loadingZoom);
  await page.evaluate(() => { __app.game._gameOver(false); __app._consumeEvents(); __app.ui.pollMenuPad(); });
  await edges(B);
  await page.locator('#a-conquest').waitFor();
  assert.deepEqual(errors,[]);
  console.log('Daily Siege launched and returned to title via the controller.');
} catch (error) {
  console.error(await page.evaluate(() => [__app.ui._lastScreen,document.activeElement?.id,document.body.innerText.slice(-400)]));
  throw error;
} finally { await browser.close(); await server.close(); }
