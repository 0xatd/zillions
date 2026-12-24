// The desktop title should lead into the current story, without a
// team draft or accidental click-through into an unrelated battle.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { startReviewServer } from './playability-static-server.mjs';

const out=process.env.QA_OUTPUT;
if (out) await mkdir(out,{recursive:true});
const server=await startReviewServer();
const br=await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:process.env.CI ? ['--use-angle=swiftshader','--enable-unsafe-swiftshader']
    : ['--no-sandbox','--ignore-gpu-blocklist','--use-angle=gl']});
try {
  const p=await br.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  p.setDefaultTimeout(75000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===server.url?r.continue():r.abort());
  const goto=()=>p.goto(server.url+'/?quality=low&assetBase=',{waitUntil:'domcontentloaded'});
  async function shot(name) {
    if (!out) return;
    await p.evaluate(()=>document.fonts.ready);
    await p.waitForTimeout(330);
    await p.screenshot({path:out+'/'+name+'.jpg',quality:94});
  }
  const press=key=>p.keyboard.press(key);
  const focused=async id=>assert.equal(await p.evaluate(()=>document.activeElement.id),id);
  const click=selector=>p.click(selector);
  const fits=async selector=>assert.ok(await p.locator(selector).evaluate(el=>{
    const r=el.getBoundingClientRect();
    return r.height && r.top>=0 && r.bottom<=innerHeight && r.x>=0 && r.right<=innerWidth &&
      el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  }),selector+' accessible at '+JSON.stringify(p.viewportSize()));
  await goto();
  await p.waitForSelector('#a-story');
  await shot('title');
  assert.equal(await p.locator('#screen-account .is-focus').getAttribute('id'),'a-story');
  assert.ok(await p.locator('#a-guided').isHidden());
  for (const [width,height] of [[1280,720],[1920,1080],[1366,768]]) {
    await p.setViewportSize({width,height});
    for(const selector of ['#a-story','#a-dungeon','#a-battles','#a-play','#nav-account']) await fits(selector);
  }
  for(const id of ['a-settings','a-credits','nav-account','a-play']) {
    await click('#'+id);
    await shot(id);
    await press('Escape');
    await focused(id);
  }
  await click('#a-battles');
  await focused('a-guided');
  await shot('battles');
  await click('#a-classic');
  await press('Escape');
  await focused('a-guided');
  await press('Escape');
  await focused('a-battles');
  await press('ArrowUp');
  await focused('a-play');
  await press('ArrowUp');
  await focused('a-dungeon');
  await press('ArrowUp');
  await focused('a-story');
  await press('Enter');
  await p.waitForSelector('.cover');
  assert.equal(await p.innerText('h1'),'The River Gate');
  assert.match(await p.innerText('.exchange'),/sister’s seat/);
  await fits('[data-do=opening]');
  await shot('river');
  await click('[data-do=map]');
  assert.equal(await p.locator('.itinerary li').count(),6);
  assert.equal(await p.locator('.itinerary li button:disabled').count(),5);
  assert.equal(await p.locator('.itinerary li.ahead').filter({hasText:'????'}).count(),5);
  assert.equal(await p.locator('a[href^="storyboard"]').count(),0);
  assert.doesNotMatch(await p.innerText('.itinerary'),/The Lockup|The Chain House|Gaoler/);
  assert.match(await p.innerText('li.current'),/River Gate/);
  await shot('journey');
  await press('Escape');
  await fits('[data-do=start]');
  await press('Enter');
  await p.waitForSelector('.rc-intro button');
  await press('Enter');
  await p.waitForSelector('.rc-intro',{state:'hidden'});
  await shot('battle');
  await click('.rc-pause');
  await click('[data-option=exit]');
  await click('[data-option=confirm]');
  // A completed siege in a different slot. Use the same save and
  // validation path as the real post-battle screen.
  await p.evaluate(async()=>{
    const {library,missionSetup,newRun,record,proceed}=await import('/src/crown/journey.js');
    const {createBattle}=await import('/src/crown/sim.js');
    const j=newRun(31);
    const g=createBattle(...missionSetup(j));
    g.time=g.mission.duration;
    g.outcome='won';
    const shelf=library(()=>localStorage);
    shelf.select(2);
    shelf.save(2,proceed(record(j,g)));
  });
  await click('nav .back');
  await p.waitForSelector('#a-story');
  assert.match(await p.innerText('#a-story'),/Continue campaign[\s\S]*The Lockup/);
  assert.match(await p.innerText('#a-synopsis'),/jailers/);
  await shot('resume');
  await press('Enter');
  await p.waitForSelector('.itinerary');
  assert.equal(await p.locator('li.ahead').count(),4);
  await press('Enter');
  await p.waitForSelector('.brief');
  assert.equal(await p.innerText('h1'),'The Lockup');
  await shot('lockup');
  await click('[data-do=map]');
  assert.equal(await p.locator('li.past').count(),1);
  assert.match(await p.innerText('li.current'),/The Lockup/);
  await shot('chapter-two');
  await click('[data-do=home]');
  await click('[data-do=saves]');
  await click('[data-do=slot-1]');
  await p.waitForSelector('.cover');
  await click('.back');
  await p.waitForSelector('#a-story');
  assert.match(await p.innerText('#a-story'),/Continue campaign[\s\S]*The River Gate/);
  await click('#a-story');
  await p.waitForSelector('.itinerary');
  assert.equal(await p.locator('li.ahead').count(),5);
  assert.deepEqual(errors,[]);
  console.log('Desktop title, secondary navigation, keyboard siege, campaign map, return and save slots passed.');
} finally {
  await br.close();
  await server.close();
}
