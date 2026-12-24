// CHROME_PATH=/usr/bin/chromium node scripts/crown-campaign-browser.mjs
// Use the real app, renderer and title. Set up room checkpoints locally so
// this check doesn't depend on frame rate or spending 15 minutes in combat.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { bookKey, newRun, missionSetup, offers, proceed, record, stage } from '../src/crown/journey.js';
import { createBattle } from '../src/crown/sim.js';

function checkpoint(stop) {
  let j=newRun(32);
  for(let i=1;i<=stop;i++) {
    const g=createBattle(...missionSetup(j));
    g.hero.level=4;
    g.hero.items=['thorn'];
    g.outcome='won';
    j=record(j,g);
    if(i===stop) return j;
    j=proceed(j);
    if(stage(j)==='power') j=proceed(j,offers(j)[0].key);
    if(stage(j)==='path') j=proceed(j,i===2?'crypt':'bridge');
  }
}

const server=await startReviewServer();
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:process.env.CI ? ['--use-angle=swiftshader','--enable-unsafe-swiftshader']
    : ['--no-sandbox','--ignore-gpu-blocklist','--use-angle=gl']});
try {
  const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  p.setDefaultTimeout(75000);
  const errors=[];
  await p.addInitScript(()=>{
    const start=AudioBufferSourceNode.prototype.start;
    window.dialogueSources=[];
    AudioBufferSourceNode.prototype.start=function(...args) {
      // The first two shots contain a synthesized bell and two recorded
      // voices. A bell alone must never pass the campaign speech check.
      if(this.buffer?.duration>1)window.dialogueSources.push(this);
      return start.apply(this,args);
    };
  });
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{
    if(m.type()==='error' && /Shader Error|VALIDATE_STATUS|GL_INVALID/.test(m.text()))errors.push(m.text());
  });
  await p.route('**/*',route=>new URL(route.request().url()).origin===server.url?route.continue():route.abort());
  // Expose only this temporary browser's real simulation so we can exercise
  // both endings without playing through each room a second time.
  await p.route(server.url+'/src/crown/sim.js',route=>route.fulfill({
    contentType:'text/javascript',
    body:`export * from './sim.js?original';
      import {createBattle as create} from './sim.js?original';
      export function createBattle(...args) {return window.fight=create(...args);}`,
  }));
  const action=key=>p.locator('[data-do="'+key+'"]:visible').first().click();
  async function load(n) {
    await p.evaluate(([k,v])=>localStorage.setItem(k+':1',JSON.stringify(v)),[bookKey,checkpoint(n)]);
    await p.reload();
    await p.waitForSelector('.results');
  }
  async function leave() {
    await p.click('.rc-pause');
    await p.click('[data-option="exit"]');
    await p.click('[data-option="confirm"]');
    await p.waitForSelector('#challenge');
    assert.equal(await p.locator('#battle canvas').count(),0);
  }
  await p.goto(server.url+'/?quality=low&assetBase=',{waitUntil:'domcontentloaded'});
  await p.click('#a-story');
  await p.selectOption('#challenge','Standard');
  const enter=p.locator('#chronicle .primary');
  const color=()=>enter.evaluate(el=>getComputedStyle(el).color);
  await p.mouse.move(2,2);
  const ink=await color();
  await enter.hover();
  assert.equal(await color(),ink,'the primary action keeps its lettering on hover');
  await action('map');
  await action('opening');
  await p.waitForFunction(()=>document.querySelector('.story-film canvas')?.width>500);
  assert.equal(await p.locator('#battle canvas').count(),0,'watching from the map does not start a battle');
  await p.waitForFunction(()=>window.dialogueSources.some(s=>s.context.state==='running' && s.context.currentTime>.2));
  await p.click('.story-film .pause');
  await p.waitForFunction(()=>window.dialogueSources.at(-1).context.state==='suspended');
  assert.match(await p.textContent('.dialogue'),/Drop the gate/);
  await p.click('.story-film .next-line');
  assert.match(await p.textContent('.dialogue'),/sister/);
  await p.waitForFunction(()=>window.dialogueSources.length===2);
  await p.click('.story-film .volume');
  await p.click('.story-film .volume');
  await p.keyboard.press('Escape');
  await p.waitForSelector('.itinerary');
  await action('home');
  await action('start');
  await p.click('.rc-intro button');
  assert.equal(await p.locator('.story-film').count(),0);
  await p.waitForFunction(()=>window.dialogueSources[0].context.state==='closed');
  await p.mouse.click(680,360,{button:'right'});
  await p.keyboard.press('q');
  await p.mouse.click(670,245);
  await p.click('.rc-shop');
  await p.click('[data-close]');
  await leave();
  assert.equal(await p.inputValue('#challenge'),'Standard');
  // The same slot also advances in another tab. Even if the user picks
  // the same difficulty as that tab, the previous screen must go away.
  await p.evaluate(([key,j])=>localStorage.setItem(key+':1',JSON.stringify(j)),
    [bookKey,{...checkpoint(1),revision:2,level:'Veteran'}]);
  await p.selectOption('#challenge','Veteran');
  await p.waitForSelector('.results');
  await action('saves');
  assert.doesNotMatch(await p.innerText('[data-do="slot-1"]'),/Vesper/);
  await action('slot-1');
  await action('closing');
  await p.click('.story-film .cut');
  await action('take');
  await p.waitForSelector('.brief');
  await p.reload();
  await p.waitForSelector('.brief');
  assert.equal(await p.locator('.satchel [role="img"]').getAttribute('aria-label'),'Thorn ring');
  assert.match(await p.innerText('.company'),/Vesper/);
  await action('map');
  await action('opening');
  await p.click('.story-film .next-line');
  assert.match(await p.textContent('.dialogue'),/Vesper/);
  await p.click('.story-film .cut');
  await action('home');
  await action('start');
  await p.waitForSelector('.rc-pause');
  assert.equal(await p.locator('.story-film').count(),0);
  assert.match(await p.innerText('#battle'),/Vesper/);
  assert.equal(await p.locator('.rc-pack [data-slot]').getAttribute('aria-label'),'Inspect Thorn ring');
  await leave();
  await load(2);
  await action('take');
  await action('saves');
  assert.match(await p.innerText('[data-do="slot-1"]'),/Choose a gift/);
  await action('slot-1');
  const draft=await p.locator('.decision').allTextContents();
  assert.equal(draft.length,3);
  const saved=()=>p.evaluate(k=>localStorage.getItem(k+':1'),bookKey);
  const pending=await saved();
  await action('map');
  assert.equal(await p.locator('.ahead button:disabled').count(),4);
  assert.equal(await p.locator('.ahead[data-preview]').count(),0);
  await p.keyboard.press('Home');
  await p.waitForSelector('.itinerary [data-art="gate"]');
  await p.keyboard.press('End');
  await p.waitForSelector('.itinerary [data-art="cells"]');
  await p.keyboard.press('ArrowUp');
  await p.waitForSelector('.itinerary [data-art="cells"]');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.do),'replay-1');
  await p.keyboard.press('Enter');
  await p.selectOption('#challenge','Veteran');
  await action('start');
  await p.waitForSelector('.rc-ally');
  assert.equal(await p.evaluate(()=>window.fight.room),'cells');
  await p.evaluate(()=>Object.assign(window.fight,{outcome:'lost',reason:'Out of time'}));
  await p.waitForSelector('.replay');
  assert.equal(await p.inputValue('#challenge'),'Veteran');
  await action('start');
  await p.waitForSelector('.rc-ally');
  await p.evaluate(()=>{window.fight.outcome='won';});
  await p.waitForSelector('.replay');
  assert.match(await p.innerText('.replay'),/Mission cleared/);
  await action('map');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.do),'replay-1');
  await action('home');
  assert.equal(await saved(),pending);
  assert.deepEqual(await p.locator('.decision').allTextContents(),draft);
  await p.reload();
  assert.deepEqual(await p.locator('.decision').allTextContents(),draft);
  await p.locator('.decision').first().click();
  await action('take-kiln');
  await action('saves');
  await action('slot-2');
  await p.waitForSelector('.cover');
  await p.reload();
  await action('saves');
  await action('slot-1');
  assert.equal(await p.innerText('h1'),'The Cinder Vault');
  await load(6);
  await action('map');
  const before=await saved();
  assert.equal(await p.locator('[data-do^="film-"]').count(),6);
  assert.equal(await p.locator('[data-do^="replay-"]').count(),6);
  await action('replay-5');
  assert.equal(await p.innerText('h1'),'The Last Door');
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.do),'replay-5');
  await p.hover('[data-do="replay-0"]');
  await p.hover('[data-do="replay-2"]');
  await p.waitForSelector('.itinerary [data-art="crypt"]');
  await p.mouse.move(1,1);
  await p.waitForSelector('.itinerary [data-art="warden"]');
  assert.equal(await saved(),before);
  await action('film-sluice');
  assert.match(await p.textContent('.dialogue'),/letter/);
  await p.click('.story-film .cut');
  await action('story');
  await p.click('.story-film .cut');
  assert.equal(await saved(),before);
  await action('home');
  for(let i=0;i<3;i++) await action('knock');
  await action('take');
  await p.waitForSelector('.end');
  assert.equal(await p.locator('.story-film').count(),0);
  await action('map');
  await action('film-dawn');
  await p.waitForFunction(()=>document.querySelector('.story-film canvas')?.width>500);
  await p.waitForFunction(()=>window.dialogueSources.some(s=>s.context.state==='running' && s.context.currentTime>.2));
  await p.click('.story-film .pause');
  await p.waitForFunction(()=>window.dialogueSources.at(-1).context.state==='suspended');
  assert.match(await p.textContent('.dialogue'),/Bess/);
  for(let i=0;i<3;i++)await p.click('.story-film .next-line');
  assert.match(await p.textContent('.dialogue'),/borrow your ship/);
  await p.click('.story-film .cut');
  await action('home');
  await p.waitForSelector('.end');
  await p.reload();
  await action('land');
  await p.waitForSelector('.camp');
  assert.equal(await p.locator('.story-film').count(),0);
  await action('map');
  await action('coast');
  await p.waitForFunction(()=>document.querySelector('.story-film canvas')?.width>500);
  await p.click('.story-film .cut');
  await action('home');
  await p.reload();
  await action('build-well');
  await p.waitForSelector('.rc-shore');
  // Rill speaks as the player takes control of the coast.
  await p.waitForFunction(()=>window.dialogueSources.some(s=>s.buffer.duration>3 && s.context.state==='running'));
  assert.match(await p.innerText('.rc-goal'),/Gather timber/);
  assert.match(await p.innerText('.rc-shore'),/Water/);
  await leave();
  await action('map');
  assert.match(await p.innerText('li.current'),/Orosythos/i);
  const atCamp=await saved();
  await action('replay-0');
  await action('start');
  await p.click('.rc-intro button');
  await p.click('.rc-pause');
  await p.click('[data-option="exit"]');
  await p.click('[data-option="confirm"]');
  await p.waitForSelector('.itinerary');
  assert.equal(await saved(),atCamp);
  assert.equal(await p.locator('#battle canvas').count(),0);
  await load(6);
  for(let i=0;i<3;i++) await action('knock');
  await action('take');
  const cleared=await saved();
  await action('retell');
  await p.waitForSelector('.restart');
  await p.keyboard.press('Escape');
  assert.equal(await saved(),cleared);
  await action('again');
  await p.keyboard.press('Enter');
  await p.waitForSelector('.end');
  assert.equal(await saved(),cleared);
  await action('again');
  assert.equal(await saved(),cleared);
  await action('replace-cells');
  assert.doesNotMatch(await p.innerText('.company'),/Vesper/);
  assert.equal(await p.innerText('h1'),'The Lockup');
  await action('map');
  await p.click('nav [href^="storyboard"]');
  await p.click('a[href="#hearts"]');
  await p.waitForSelector('#page-hearts:visible');
  assert.equal(await p.locator('.bond figure').count(),3);
  await p.keyboard.press('ArrowRight');
  await p.waitForSelector('#page-gate:visible');
  await p.click('#index-open');
  await p.click('#chapters a[href="#warden"]');
  await p.waitForSelector('#page-warden:visible');
  await p.click('a.play');
  await p.waitForSelector('.brief');
  // Act on the new map before the browser has captured its first frame.
  // An interrupted transition must neither swallow input nor reject ready
  // without a handler.
  await p.emulateMedia({reducedMotion:'no-preference'});
  const beforeBrowse=await saved();
  await p.evaluate(()=>{
    const root=document.querySelector('#chronicle');
    const watch=new MutationObserver(()=>{
      if(!root.matches('.itinerary')) return;
      watch.disconnect();
      root.querySelector('[data-do="replay-0"]').click();
    });
    watch.observe(root,{childList:true});
    root.querySelector('[data-do="map"]').click();
  });
  await p.waitForSelector('.replay');
  await p.keyboard.press('Escape');
  await p.waitForSelector('.itinerary');
  await p.keyboard.press('Escape');
  await p.waitForSelector('.brief');
  assert.equal(await saved(),beforeBrowse);
  for (const [width,height] of [[320,568],[568,320],[390,844],[1024,768]]) {
    await p.setViewportSize({width,height});
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  }
  assert.deepEqual(errors,[]);
  console.log('Title, siege, shop, dungeon, replays, saved choices, final signal and book passed.');
} finally {
  await browser.close();
  await server.close();
}
