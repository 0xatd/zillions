// Smoke-test the complete WebGL page in fresh local browser profiles.
// Set CROWN_SHOTS to a directory to keep visual evidence of this run.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const shots=process.env.CROWN_SHOTS;
if (shots) await mkdir(shots,{recursive:true});

// Advance a separate battle with ordinary commands to reach the first room
// without waiting four and a half minutes in each browser. Only saves to
// Playwright's temporary loopback profile, never to a player's browser.
async function finishSiege() {
  const {newRun,missionSetup,record,proceed,library}=await import('/src/crown/journey.js');
  const {createBattle,advance,order,getPrice}=await import('/src/crown/sim.js');
  const shelf=library(()=>window.localStorage);
  const run=shelf.load(1) || newRun(2), game=createBattle(...missionSetup(run)), hero=game.hero;
  const buy=['thorn','boots','talon','brooch','blood','amber','comet','oak','oath'];
  const distance=u=>Math.hypot(u.x-hero.x,u.z-hero.z);
  while (!game.outcome && game.time<300) {
    if (hero.hp) {
      const enemy=game.units.filter(u=>u.side===1 && u.hp && !u.hidden).sort((a,b)=>distance(a)-distance(b))[0];
      if (enemy && distance(enemy)<=14) {
        for (const slot of [0,3]) if (!hero.cd[slot] && hero.level>slot) order(game,{type:'cast',slot,x:enemy.x,z:enemy.z});
      }
      if (distance(game.focus)>6) order(game,{type:'attack',x:game.focus.x,z:game.focus.z});
      if (buy.length && !getPrice(game,buy[0]).reason) order(game,{type:'buy',key:buy.shift()});
    }
    advance(game,1.5);
  }
  if (game.outcome!=='won') throw Error('Siege was lost before the dungeon. '+game.reason);
  const next=proceed(record(run,game));
  shelf.save(1,next);
  return game.stats.saved;
}

const server=await startReviewServer();
let browser;
try {
  browser=await chromium.launch({
    executablePath:process.env.CHROME_PATH || undefined,
    args:['--use-angle=gl','--ignore-gpu-blocklist'],
  });
  for (const [width,height,touch] of [[1366,768,false],[390,844,true]]) {
    const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
    const failures=[];
    p.on('pageerror',e=>failures.push(e.message));
    p.on('response',r=>{if (r.status()>=400) failures.push(r.status()+' '+r.url());});
    const shot=async name=>{
      if (shots) await p.screenshot({path:join(shots,width+'-'+name+'.png')});
    };
    const click=s=>touch?p.tap(s):p.click(s);
    const leave=async ()=>{
      await click('.rc-pause');
      await click('[data-option="exit"]');
      await click('[data-option="confirm"]');
      await p.waitForSelector('[data-do="start"]');
      assert.equal(await p.locator('.rc-hud').count(),0,'no abandoned controls');
    };
    await p.goto(server.url+'/crown.html');
    await click('[data-do="start"]');
    assert.equal(await p.locator('.story-film').count(),0,'starting a fight never opens a scene');
    await p.waitForSelector('.rc-intro');
    await shot('river-gate');
    if (touch) await click('[data-ability="0"]'); else await p.keyboard.press('q');
    await p.waitForSelector('.rc-aim');
    if (touch) await p.touchscreen.tap(width*.5,height*.305);
    else await p.mouse.click(width*.45,height*.256);
    await p.waitForSelector('.rc-pop.rc-gold');
    await p.waitForSelector('.rc-speech');
    await shot('dialogue');
    await click('.rc-shop');
    assert.match(await p.textContent('.rc-feature .rc-footnote'),/Items carry over.*gold before the siege ends/);
    await click('[data-choose="ward"]');
    await click('[data-trade]');
    await click('[data-close]');
    await click('[data-slot="0"]');
    await p.waitForSelector('.rc-pack',{state:'hidden'});
    await leave();
    assert.equal(await p.evaluate(finishSiege),63);
    await p.reload();
    await click('[data-do="start"]');
    assert.equal(await p.locator('.story-film').count(),0,'starting a fight never opens a scene');
    await p.waitForSelector('.rc-ally');
    const pack=()=>p.locator('.rc-pack [data-slot]').evaluateAll(els=>els.map(el=>el.getAttribute('aria-label')));
    const equipped=['Inspect Red briar','Use Star of the Ford','Use The Unbroken Oath'];
    assert.deepEqual(await pack(),equipped);
    await shot('lockup');
    assert.match(await p.innerText('.rc-time'),/Mission 2\/6/);
    await click('.rc-ally');
    await p.waitForSelector('.rc-return');
    await click('.rc-return');
    await p.waitForSelector('.rc-return',{state:'hidden'});
    await click('.rc-pause');
    await click('[data-option="retry"]');
    await click('[data-option="confirm"]');
    await p.waitForSelector('.rc-ally');
    assert.equal(await p.locator('.rc-hud').count(),1,'exactly one HUD after restart');
    assert.deepEqual(await pack(),equipped);
    await leave();
    assert.deepEqual(failures,[]);
    console.log(width+'×'+height+' campaign controls passed');
    await p.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
