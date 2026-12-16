// Solo team swaps use the title and a real match. Verify the same four
// seats and AI settings make it into the shared replay.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { replayShare } from '../src/share-replay.js';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  page.setDefaultTimeout(65000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(server.url+'/?play=battles&quality=low&assetBase=',{waitUntil:'domcontentloaded'});
  const tap = s => page.tap(s);
  const keys = () => page.locator('#teams-seats button').evaluateAll(seats=>seats.map(b=>b.dataset.hero));
  await tap('#a-teams');
  const initial = await keys();
  assert.deepEqual(initial,['sniper','draco','sven','corvin']);
  await tap('#teams-close');
  await page.selectOption('#a-difficulty','casual');
  await tap('#a-teams');
  assert.deepEqual(await keys(),['sniper','turtle','sven','danny']);
  await tap('#teams-close');
  await page.selectOption('#a-difficulty','normal');
  await tap('#a-teams');
  assert.deepEqual(await keys(),initial);
  assert.equal(await page.locator('#teams-pool button').count(),20);
  await tap('#teams-shuffle');
  const shuffled = await keys();
  assert.equal(shuffled[0],initial[0]);
  assert.ok(shuffled.slice(1).every(k=>!initial.includes(k)));
  await tap('#teams-close');
  await tap('#a-teams');
  assert.deepEqual(await keys(),initial);
  await page.selectOption('#teams-clash','2');
  assert.deepEqual(await keys(),['iska','torren','alexander','john']);
  await tap('#teams-seats [data-seat="1"]');
  await tap('#teams-pool [data-hero=john]');
  await tap('#teams-seats [data-seat="2"]');
  await tap('#teams-pool [data-hero=vesper]');
  const wanted = ['iska','john','vesper','torren'];
  assert.deepEqual(await keys(),wanted);
  await tap('#teams-save');
  assert.equal(await page.inputValue('#a-hero'),'iska');
  await page.reload({waitUntil:'domcontentloaded'});
  await tap('#a-teams');
  assert.deepEqual(await keys(),wanted);
  await page.keyboard.press('Escape');
  await tap('#a-classic');
  assert.equal(await page.isVisible('#a-teams'),false);
  await tap('#a-front');
  await page.selectOption('#a-difficulty','brutal');
  await tap('#a-conquest');
  await page.waitForFunction(()=>window.__app?.game?.conquest&&__app.game.steps>2&&!__app._loadingZoom&&!__app._startLock);
  await tap('#banners [data-post="2"]');
  await page.waitForSelector('#join-march:visible');
  assert.equal(await page.textContent('#join-march'),'Call Hobb to South Ford');
  await tap('#join-march');
  await page.waitForFunction(()=>__app.game.conquest.pings[0]?.site===2 && __app.ui.banners.join.hidden);
  assert.equal(await page.evaluate(()=>__app.game.inputLog.filter(([,c])=>c.t==='horder').length),1);
  const match = await page.evaluate(async()=>{
    const g=__app.game;
    return { keys:g.heroKeys, seats:g.heroSetups.map(e=>e.computer||'player'),
      recording:(await import('/src/share-replay.js')).buildShareReplay(g) };
  });
  assert.deepEqual(match.keys,wanted);
  assert.deepEqual(match.seats,['player','normal','brutal','brutal']);
  assert.equal(replayShare(match.recording).status,'verified');
  assert.deepEqual(errors,[]);
  console.log('Solo opponents, bot swap, cancel, reload, difficulty, real command and team replay passed.');
} finally {
  await browser.close();
  await server.close();
}
