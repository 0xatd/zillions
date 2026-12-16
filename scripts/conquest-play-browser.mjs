// Real launcher, field orders, aimed spell, reinforcement, camp purchase,
// natural ending and replay. Advance fixed ticks between visible decisions.
// No sign-in, injected combat damage or scene replacement. Runs locally unless PLAY_URL is set.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { replayShare } from '../src/share-replay.js';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const errors = [], out = process.env.QA_OUTPUT;
const origin = process.env.PLAY_URL || server.url;
let page;
try {
  if (out) await mkdir(out, {recursive:true});
  page = await browser.newPage({viewport:{width:1440,height:900}, reducedMotion:'reduce'});
  page.setDefaultTimeout(100000);
  page.on('pageerror', e=>{ console.error(e); errors.push(e.message); });
  const shot = async label => {
    if (out) await page.screenshot({path:out+'/'+label+'.jpg',quality:92});
  };
  const start = Date.now();
  await page.goto(origin+'/?play=battles&quality='+(process.env.PLAY_QUALITY||'low')+(process.env.PLAY_URL ? '' : '&assetBase='),
    {waitUntil:'domcontentloaded'});
  await page.waitForSelector('#a-conquest');
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(700);
  await shot('Briarford');
  await page.selectOption('#a-hero','sniper');
  await page.selectOption('#a-difficulty','normal');
  // Exercise the opening that previously stranded Fen alone at South Ford.
  // Leave a deployed site's normal matchmaking and seed selection alone.
  if (!process.env.PLAY_URL) await page.evaluate(()=>{ __app._forcedSeed = 649576624; });
  await page.click('#a-conquest');
  await page.waitForFunction(()=>window.__app?.game?.conquest&&!__app._startLock&&!__app._loadingZoom&&!__app._preparingBattlefield);
  const ready = Date.now()-start;
  // Playwright sends absolute screen coordinates. After the first field
  // click a locked mouse expects relative movement instead. Exercise that
  // mode separately in conquest-pointer-lock-browser.mjs.
  await page.evaluate(()=>__app.setFeel({...__app.feel(),lockMouse:false}));
  await page.waitForSelector('#banners');
  await shot('West-Keep');
  const post = id => page.locator('#banners [data-post="'+id+'"]');
  await post(0).click();
  await page.waitForFunction(()=>__app.game.hero.orderKind==='attack');
  const advance = async seconds => page.evaluate(seconds=>{
    const app = __app,g = app.game;
    const start = performance.now();
    let tick=0;
    for (;tick<seconds*30&&!g.over;tick++) {
      g.update(1/30);
      if (tick%30===0 || g.over) app._consumeEvents();
    }
    return {tick,ms:performance.now()-start,time:g.time,over:g.over};
  },seconds);
  await advance(3);
  await page.waitForTimeout(450);
  await page.click('#bigaction');
  await page.waitForFunction(()=> __app.pendingAbility===0);
  const point = await page.evaluate(() => {
    const a=__app;
    const {x,z} = a.game.conquest.sites[0];
    const p=a._projectSelectionPoint(x,z,a.map.groundY(x,z),a.canvas.getBoundingClientRect());
    return [p.x,p.y];
  });
  await page.mouse.click(...point);
  await page.waitForFunction(()=>__app.game.hero.spells.charges[0].count<3);
  await page.waitForTimeout(550);
  assert.equal(await page.evaluate(()=>document.pointerLockElement===null),true,'The field click must keep absolute aiming active');
  await shot('Crossroads');
  // Ask Halvar to join the rotation before committing the hero. Repeating
  // the same solo attack into both defenders can lose without a first wave.
  await page.click('#ask-ally');
  await post(2).click();
  assert.ok(await page.evaluate(()=>__app.game.inputLog.some(([,c])=>
    c.t==='callPost' && c.site===2 && c.p===0)), 'ally called to South Ford');
  const samples=[];
  let level=false, camp=false, firstPost=false, purchase=false;
  for (let turns=0;turns<65;turns++) {
    const s = await page.evaluate(()=>{
      const a=__app, g = a.game,h = g.hero;
      const sites = g.conquest.sites;
      return {time:g.time, over:g.over, alive:!h.dead, posts: sites.filter(s=>s.owner===0).length,
        next: sites.filter(s=>s.owner!==0).sort((p,q)=>Math.hypot(h.x-p.x,h.z-p.z)-Math.hypot(h.x-q.x,h.z-q.z))[0]?.id,
        troops:g.conquest.reinforcements[0], level:h.level, points:h.skillPoints,
        cast:h.spells.charges[0].count, hp:h.hp, order:h.orderKind, keep:g.hqFor(2)?.hp,
        hunger:g.goldFor(0), peak:g.units.length, draws:a.renderer.info.render.calls};
    });
    if (s.over) break;
    if (s.alive && !level && s.points && await page.locator('.uphead').isVisible()) {
      await page.click('.uphead');
      const opt = page.locator('#upgradepanel .upbtn:enabled').first();
      if (await opt.isVisible()) {
        await opt.click();
        level = await page.evaluate(()=>__app.game.inputLog.some(([,c])=>c.p===0 && c.t==='heroUpgrade'));
      }
    }
    if (s.alive && !camp && await page.locator('.camp-order button').isEnabled()) {
      await page.click('.camp-order button');
      await page.waitForFunction(()=>__app.game.plots.some(p=>p.ownerSeat===0&&p.kind==='camp_militia'&&(p.work||p.tier===2)));
      camp=true;
    }
    if (camp && s.alive && !purchase && s.hunger >= 30 && await page.locator('.camp-order button[data-action="orders"]:enabled').count()) {
      await page.click('.camp-order button');
      const menu = page.locator('#war-orders[open]');
      if (await menu.isVisible()) {
        await shot('War-orders');
        const banner = menu.locator('.posts button:enabled').first();
        const choice = await banner.count() ? banner : menu.locator('.defend:enabled');
        if (await choice.count()) {
          await choice.click();
          purchase = await page.evaluate(()=>__app.game.conquest.orders.ready[0] > __app.game.time);
        } else await page.keyboard.press('Escape');
      }
    }
    if (!firstPost && s.troops) {
      firstPost=s.time;
      await shot('First-wave');
    }
    if (s.alive) {
      const pick = !firstPost ? 2 : s.posts >= 2 ? -2 : s.next;
      // On software-rendered high settings a hero can die while screenshots
      // or upgrades are in flight. Only issue orders for a living commander.
      if (pick != null && await post(pick).isEnabled() && await page.evaluate(()=>!__app.game.hero.dead)) {
        const box = await post(pick).boundingBox();
        if (box) await page.mouse.click(box.x + box.width/2,box.y + box.height/2);
      }
    }
    const sim = await advance(12);
    samples.push({...s,...sim});
    if (sim.over) break;
    await page.waitForTimeout(180);
  }
  await page.waitForSelector('.conquest-results h1');
  await shot('Battle-report');
  await page.click('#b-field-report');
  await page.click('#field-report [data-measure="map"]');
  const chart = page.locator('#compare-map');
  const clock = chart.locator('input');
  await clock.press('Home');
  assert.deepEqual(await chart.locator('.owner').allTextContents(),['Neutral','Neutral','Neutral']);
  await clock.press('End');
  const counts = await chart.locator('.sent').allTextContents();
  const final = await page.evaluate(()=>__app.game.conquest.reinforcements);
  for (const side of [0,1]) assert.equal(counts.reduce((n,v,i)=>i%2===side?n+Number(v):n,0),final[side]);
  await shot('Map-control');
  for (const [width,height] of [[320,568],[844,390],[568,320]]) {
    await page.setViewportSize({width,height});
    assert.ok(await page.locator('#field-report').evaluate(el=>el.scrollWidth<=el.clientWidth+1
      && el.scrollHeight<=el.clientHeight+1),'map fits '+width);
    await shot('Map-'+width);
  }
  await page.setViewportSize({width:1440,height:900});
  await page.click('#report-close');
  const recording = await page.evaluate(async () => {
    const {buildShareReplay}=await import('/src/share-replay.js');
    return buildShareReplay(__app.game);
  });
  assert.ok(recording);
  const result = replayShare(recording);
  const report = {
    ready,level,camp,purchase,firstPost,seed:recording.seed,orders:recording.log.length,
    frames:recording.frames,seconds:Math.round(recording.frames/30),
    hash:result.hash, replay:result.status, won:result.won,
    peakActors:Math.max(...samples.map(s=>s.peak)),peakDrawCalls:Math.max(...samples.map(s=>s.draws)),
    batchMsPerTick:samples.reduce((n,s)=>n+s.ms,0)/samples.reduce((n,s)=>n+s.tick,0),
  };
  console.log(JSON.stringify(report));
  if (out) {
    await writeFile(out+'/replay.json',JSON.stringify(recording));
    await writeFile(out+'/profile.json',JSON.stringify({report,samples}));
  }
  assert.equal(result.status,'verified');
  assert.equal(await page.locator('.conquest-results.win').count(),Number(result.won));
  assert.ok(camp && level && firstPost, 'An active game should fund a camp upgrade, a hero choice and a wave');
  assert.deepEqual(errors,[]);
} catch(error) {
  if (out && page && !page.isClosed()) {
    await page.screenshot({path:out+'/failure.png',timeout:5000}).catch(()=>{});
    const replay = await page.evaluate(async()=> (await import('/src/share-replay.js')).buildShareReplay(window.__app?.game)).catch(()=>null);
    if (replay) await writeFile(out+'/failure-replay.json',JSON.stringify(replay));
  }
  throw error;
} finally { await browser.close(); await server.close(); }
