// All listings below are local fixtures. Only the selected fallback actually
// starts a match, from the public browser reached through the title dialog.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { captureLocalFailure } from './capture-local-failure.mjs';
import { startReviewServer } from './playability-static-server.mjs';
import { CONQUEST_ID } from '../src/config.js';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({hasTouch:true, viewport:{width:390,height:844}, reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(90000);
  await page.route('**/*',r=>new URL(r.request().url()).origin === server.url ? r.continue() : r.abort());
  const browse = async classic => {
    await page.goto(server.url+'/?quality=low&assetBase=', {waitUntil:'domcontentloaded'});
    await page.tap('#a-battles');
    if (classic) await page.tap('#a-classic');
    await page.selectOption('#a-hero','sven');
    await page.selectOption('#a-difficulty','brutal');
    await page.tap('#a-join');
    await page.tap('#a-public');
    await page.locator('#cu-bots').waitFor();
  };
  await browse(true);
  await page.tap('#cu-bots');
  await page.locator('#castle-mode').waitFor();
  await browse(false);
  const bots = page.locator('#cu-bots');
  assert.match(await bots.textContent(),/Briarford/);
  const feed = (games, flags={}) => page.evaluate(({games,flags})=>{
    __app.ui.showCustomBrowser({games,...flags});
  },{games,flags});
  const full = {id:'full',status:'open',max_players:4,players:4,name:'Together'};
  const starting = {...full,id:'starting',status:'starting',players:2};
  const closed = {...full,id:'playing',status:'in_game'};
  const update = {...full,id:'past',protocol_compatible:false,players:1};
  for (const listings of [[full],[starting],[closed],[update],[full,starting,closed,update]]) {
    await feed(listings);
    assert.ok(await bots.isVisible());
  }
  await feed([full,{...closed,canRejoin:true}]);
  assert.ok(await bots.isHidden());
  await page.locator('#cu-live button').last().tap();
  assert.equal(await page.locator('#cu-join-live').textContent(),'Rejoin');
  assert.ok(await page.locator('#cu-join-live').isEnabled());
  await feed([full,{...full,id:'next',players:3,name:'Ready'}]);
  assert.ok(await bots.isHidden());
  await page.fill('#cu-search','Together');
  assert.ok(await bots.isVisible());
  await page.fill('#cu-search','');
  await feed([],{loading:true});
  assert.ok(await bots.isHidden());
  await feed([],{offline:true,signInRequired:true});
  assert.ok(await page.locator('#cu-sign-in').isVisible());
  await feed([],{offline:true});
  await bots.tap();
  await page.waitForFunction(level => __app.game?.levelId === level && !__app._startLock && !__app._preparingBattlefield, CONQUEST_ID);
  assert.deepEqual(await page.evaluate(()=>[__app.game.hero.key,__app.game.diffKey,__app.game.computerSeats]),
    ['sven','brutal',{1:'normal',2:'brutal',3:'brutal'}]);
  assert.deepEqual(errors,[]);
  console.log('Public browse, refresh, full, incompatible, starting, rejoin and offline fallback passed');
} catch (error) {
  await captureLocalFailure(browser);
  throw error;
} finally { await browser.close(); await server.close(); }
