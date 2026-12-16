// Two independent private-invite clients over a local relay. Commands, fog,
// reconnect and lockstep are live. The fast check stages alarms and results.
// Pass --endurance to play full matches and rematches instead.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { captureLocalFailure } from './capture-local-failure.mjs';
import { startReviewServer } from './playability-static-server.mjs';
import { relay } from './coop-test-relay.mjs';
import { replayShare } from '../src/share-replay.js';
import { replayPageHtml, replayPageModel } from '../api/replay-page.js';

const server = await startReviewServer(), mail = await relay();
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors = [], out = process.env.QA_OUTPUT;
const replayId = 'C4stL9Ab';

async function client(hero) {
  const page = await browser.newPage({viewport:{width:1280,height:720}, reducedMotion:'reduce'});
  page.setDefaultTimeout(70000);
  page.on('pageerror', err => { errors.push(err.message); console.error(err); });
  await page.addInitScript(base => {
    window.ZILLIONS_ASSET_BASE = location.origin;
    window.__zillionsShareRelay = base;
    localStorage.setItem('zillions_graphics_quality','low');
    window.RTCPeerConnection = function () { throw Error('Relay only'); };
  }, mail.url);
  await page.route('**/*', r => [server.url,mail.url].includes(new URL(r.request().url()).origin)
    ? r.continue() : r.abort());
  await page.goto(server.url+'/?play=battles&quality=low&assetBase=', { waitUntil:'domcontentloaded' });
  await page.selectOption('#a-hero', hero);
  return page;
}

async function configure(page) {
  await page.waitForFunction(() => window.__app?.renderer);
  // Keep the ordinary game loop and HUD. Skip GPU rasterization for CI.
  if (!out) await page.evaluate(() => { __app.renderer.render = () => {}; });
}
async function shot(page, name) {
  if (out) await page.screenshot({path:out+'/'+name+'.jpg'});
}
const startEnabled = (page, enabled=true) => page.waitForFunction(active => document.querySelector('#s-start')?.disabled === !active, enabled);
const ready = page => page.waitForSelector('#share-ready[aria-pressed="false"]:enabled');
const running = page => page.waitForFunction(() => __app.game?.conquest && __app.netMode && !__app.startBarrier && __app.simFrame > 20);
const roster = page => page.evaluate(() => {
  const a = __app, g = a.game;
  return { me:a.myPlayer, hero:a.myHero().key, heroes:g.heroKeys, bots:g.computerSeats, level:g.levelId, code:a._shareCode };
});
const fog = page => page.evaluate(async () => {
  const { rivalInView, fogVisionSources, visibleInFog } = await import('/src/fog-of-war.js');
  const a=__app, g=a.game, sight=fogVisionSources(g), home=g.hqFor(a.myPlayer), enemy=g.hqFor(a.myPlayer ? 0 : 2);
  return [g.heroes.map(h=>rivalInView(g,h)),visibleInFog(sight,home.cx,home.cz),visibleInFog(sight,enemy.cx,enemy.cz),a.focus.x>40];
});
async function agree(pages) {
  await Promise.all(pages.map(page => page.waitForFunction(() => __zillionsProbe().hashLog.length >= 2)));
  const [west, east] = await Promise.all(pages.map(page => page.evaluate(() => __zillionsProbe().hashLog)));
  const joined = east.filter(([frame]) => new Map(west).has(frame));
  assert.ok(joined.length >= 2);
  for (const [frame, hash] of joined) assert.equal(new Map(west).get(frame), hash);
  console.log('Agreed frames', joined.map(([frame]) => frame));
}
// Exercise the real share URL, Watch shell and player with local storage
// stubs. Neither an account nor an external replay service is used here.
async function share(page,seat=2,verified=null) {
  let record;
  await page.route(server.url+'/api/replay', r => {
    record = r.request().postDataJSON().replay;
    return r.fulfill({ json:{ok:true,id:replayId} });
  });
  const {url,note} = await page.evaluate(async () => {
    let note, url;
    __app.ui.setReplayShareNote = message => { note=message; };
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async link=>{ url=link; }}});
    await __app._shareReplay();
    return {url,note};
  });
  assert.equal(url,server.url+'/r/'+replayId+(seat ? '?seat='+(seat+1) : ''),note);
  assert.ok(record && record.log.some(([,c])=>c.p===2));
  if (verified) assert.deepEqual(record,verified);
  else assert.equal(replayShare(record).status,'verified');
  console.log(seat ? 'East' : 'West','recording verified',record.frames);
  return {url,record,seat};
}
async function watch({url,record,seat},full=false) {
  const viewer = await browser.newPage({viewport:{width:1280,height:720}});
  viewer.setDefaultTimeout(70000);
  viewer.on('pageerror', err=>{ errors.push(err.message); console.error(err); });
  await viewer.addInitScript(() => {
    window.ZILLIONS_ASSET_BASE = location.origin;
    localStorage.setItem('zillions_graphics_quality','low');
  });
  await viewer.route('**/*', r => {
    const request = r.request().url();
    if (request===url) {
      const model = replayPageModel({origin:server.url,id:replayId,row:{level_id:record.levelId,seed:record.seed},
        seat:new URL(url).searchParams.get('seat')});
      return r.fulfill({contentType:'text/html',body:replayPageHtml(model)});
    }
    if (request===server.url+'/api/replay?id='+replayId) return r.fulfill({json:{ok:true,replay:record}});
    return new URL(request).origin===server.url ? r.continue() : r.abort();
  });
  await viewer.goto(url,{waitUntil:'domcontentloaded'});
  await configure(viewer);
  await viewer.click('#replaybar [data-speed="4"]');
  if (full) await viewer.evaluate(()=>__app._seekReplay(__app.replay.replay.frames));
  await viewer.waitForFunction(()=>__app.replay?.checked);
  assert.deepEqual(await viewer.evaluate(()=>[__app.myPlayer,__app.replay.hashOk]),[seat,true]);
  if (full) {
    assert.equal(await viewer.evaluate(()=>__app.game.over),true);
    await viewer.evaluate(()=>__app._seekReplay(Math.floor(__app.replay.replay.frames/2)));
    await viewer.waitForFunction(()=>!__app.replay.seeking && !__app._presentHold);
    await checkHiddenRivals(viewer);
  }
  await viewer.evaluate(()=>__app._seekReplay(5));
  // The hero may have ended at the other Keep. The camera follows over
  // several animation frames after a rewind has rebuilt the battlefield.
  await viewer.waitForFunction(east=>!__app.replay.seeking && (__app.focus.x>40)===east,seat>=2);
  assert.deepEqual(await fog(viewer),seat ? [[true,true,false,false],true,false,true] : [[false,false,true,true],true,false,false]);
  await shot(viewer,seat ? 'watch' : 'watch-west');
  if (full) {
    assert.equal(await checkHiddenRivals(viewer),2,'start positions must not reveal either opposing hero');
    console.log('Finished Watch and rewind',seat ? 'East':'West',record.frames,record.hash);
    await viewer.close();
    return;
  }
  await viewer.click('#replay-seed');
  await viewer.waitForFunction(()=>__app._seedRun && __app.game?.conquest && !__app.replay);
  assert.deepEqual(await viewer.evaluate(()=>[__app.myPlayer,location.search,location.pathname]),[0,'','/']);
  console.log('Shared East Watch, rewind and fresh solo seed passed');
}
async function checkHiddenRivals(viewer) {
  return viewer.evaluate(async()=>{
    const { rivalInView, fogVisionSources, visibleInFog, hiddenByWeave } = await import('/src/fog-of-war.js');
    const a=__app, g=a.game, sight=fogVisionSources(g);
    let hidden=0;
    for (const [i,hero] of g.heroes.entries()) {
      if (hero.dead || !rivalInView(g,hero) || (!hiddenByWeave(g,hero) && visibleInFog(sight,hero.x,hero.z))) continue;
      hidden++;
      if (a.unitMeshes.get(hero.id)?.mesh.visible || !a.fieldArt.tags[i].tag.hidden)
        throw Error('Concealed hero visible in Watch at '+g.steps);
    }
    if (document.querySelector('#banners [data-post]:enabled, #ask-ally:not([hidden]), #upgradepanel:not(.hidden)'))
      throw Error('Action controls left active in Watch');
    return hidden;
  });
}
async function checkPair(pages, first) {
  const [host,guest] = pages;
  await guest.click('#ask-ally');
  await guest.click('[data-post="2"]');
  await guest.waitForSelector('[data-post="2"].help');
  await host.waitForFunction(()=>__app.game.conquest.pings[1]?.ack);
  assert.equal(await host.locator('[data-post="2"].help').count(),0);
  await guest.click('[data-post="1"]');
  await host.waitForFunction(()=>__app.game.heroes[2].orderZ===__app.game.conquest.sites[1].z);
  await guest.evaluate(()=>__app._sendGameChat('East here'));
  await host.getByText('East here',{exact:true}).waitFor();
  assert.equal(await guest.locator('#gamechat-log .chatmsg').count(),1);
  await agree(pages);
  const session = await guest.evaluate(()=>__app._shareSession);
  const t = Date.now();
  await guest.reload({waitUntil:'domcontentloaded'});
  await configure(guest);
  await running(guest);
  assert.notEqual(session, await guest.evaluate(()=>__app._shareSession));
  assert.deepEqual(await roster(guest),first[1]);
  await guest.click('[data-post="-1"]');
  // If the hero just respawned on the destination, the move can complete
  // before the next browser frame. Inspect both players' accepted orders.
  await Promise.all(pages.map(page=>page.waitForFunction(()=>
    __app.game.inputLog?.some(([,c])=>c.p===2 && c.t==='horder' && c.k==='move' && c.x>55))));
  await agree(pages);
  console.log('East restored and ordered in',Date.now()-t,'ms');
  const recording = await share(guest);
  const hostLog = await host.evaluate(steps=>__app.game.inputLog.filter(([step])=>step<steps),recording.record.frames);
  assert.deepEqual(hostLog.filter(([,c])=>c.p===2 && c.t==='horder').map(([,c])=>c.k),['attack','move']);
  assert.deepEqual(recording.record.log,hostLog,'catch-up commands must be recorded exactly once');
  assert.equal(JSON.stringify(recording.record).includes('East here'),false);
  console.log('Host and East inputs match',hostLog.length);
  // Freeze both clients before staging effects. A slow reload can overlap
  // a real attack, leaving the team's 20-second warning cooldown active.
  await Promise.all(pages.map(page=>page.evaluate(()=>__app.pause())));
  await Promise.all(pages.map(async page => {
    const text = await page.evaluate(() => {
      const a=__app, g=a.game;
      g._conquestWarnings = null;
      a.ui.conquestAlarm = null;
      for (const seat of [2,0]) {
        const keep = g.hqFor(seat);
        g._damageBuilding(keep, Math.min(3,keep.hp/2), g.heroes[2-seat]);
      }
      a._consumeEvents();
      // The HUD reads new messages at the end of its update, and the
      // next render promotes the defending side's alarm to the hint row.
      a.ui.update(g,a.myPlayer);
      a.ui.update(g,a.myPlayer);
      return document.querySelector('#banners small').textContent;
    });
    assert.match(text,page===guest ? /East Keep.*under attack/ : /West Keep.*under attack/);
    await page.evaluate(async()=>{
      const {finishCastleSides}=await import('/src/castle-rival-combat.js');
      const a=__app, g=a.game;
      g._damageBuilding(g.hqFor(0),999999,g.heroes[2]);
      // Keep defeat is queued until both teams' attacks have been applied.
      // Resolve that queue explicitly while the live clocks stay frozen.
      finishCastleSides(g);
      a._consumeEvents();
    });
    await page.waitForSelector('#b-invite-rematch');
    assert.equal(await page.locator('.conquest-results h1').textContent(),page===guest?'Victory':'Defeat');
    const last = await page.evaluate(async()=> (await import('/src/conquest-career.js')).conquestCareer().recent[0]);
    assert.equal(last.hero,page===guest?'sven':'sniper');
    assert.equal(last.won,page===guest);
  }));
  await guest.click('#b-invite-rematch');
  await host.click('#b-invite-rematch');
  await Promise.all(pages.map(async page => {
    await page.waitForFunction(()=>window.__app?._shareLobby && !__app._shareLobby.started && !__app.game);
    await configure(page);
  }));
  await ready(guest);
  await host.waitForSelector('[data-invite-side="opponents"][aria-pressed="true"]');
  assert.ok(await host.locator('#screen-setup.briarford-room').isVisible());
  await startEnabled(host,false);
  await guest.click('#share-ready');
  await startEnabled(host);
  await host.click('#s-start');
  await Promise.all(pages.map(running));
  assert.deepEqual(await Promise.all(pages.map(roster)),first);
  await agree(pages);
  await Promise.all(pages.map(page=>page.close()));
  await watch(recording);
}

try {
  const host = await client('sniper');
  await host.click('#a-friends');
  await configure(host);
  await host.waitForSelector('[data-invite-side="together"][aria-pressed="true"]');
  const link = await host.locator('#share-url').inputValue();
  await host.click('[data-invite-side="opponents"]');
  await startEnabled(host,false);
  await shot(host,'waiting');
  await host.setViewportSize({width:390,height:844});
  await shot(host,'waiting-phone');
  await host.click('[data-invite-side="together"]');
  await host.setViewportSize({width:1280,height:720});
  const guest = await client('sven'), pages = [host, guest];
  await guest.click('#a-join');
  await guest.fill('#a-link',link);
  await guest.click('#a-join-form button');
  await configure(guest);
  await ready(guest);
  assert.match(await guest.locator('#match-options-summary').textContent(), /Aldren/);
  assert.equal(await guest.locator('#herorow [data-key="sven"] b').textContent(),'Aldren');
  const me = guest.locator('.roomslot').filter({hasText:/\(you\)|\bYou\b/i});
  assert.equal(await me.locator('.room-team').innerText(),'West');
  await guest.click('#share-ready');
  await startEnabled(host);
  await host.click('[data-invite-side="opponents"]');
  await startEnabled(host,false);
  await me.locator('.room-team').filter({hasText:'East'}).waitFor();
  await ready(guest);
  assert.equal(await me.locator('.room-team').innerText(),'East');
  assert.equal(await guest.locator('[data-invite-side]').count(), 0);
  await Promise.all(pages.map((page,i)=>shot(page,'setup-'+i)));
  assert.equal(await guest.locator('.roomslot').filter({hasText:/bot/i}).count(),2);
  await guest.click('#share-ready');
  await startEnabled(host);
  await host.click('#s-start');
  await Promise.all(pages.map(running));
  const first = await Promise.all(pages.map(roster));
  console.log('Seated', first);
  assert.deepEqual(first.map(r=>r.me),[0,2]);
  assert.deepEqual(first.map(r=>r.hero),['sniper','sven']);
  for (const row of first) {
    assert.deepEqual(Object.keys(row.bots), ['1','3']);
    assert.equal(row.bots[1],row.bots[3]);
  }
  assert.deepEqual(await fog(host),[[false,false,true,true],true,false,false]);
  assert.deepEqual(await fog(guest),[[true,true,false,false],true,false,true]);
  if (process.argv.includes('--endurance')) {
    const { endurance } = await import('./conquest-endurance.mjs');
    await endurance({pages, configure, running, ready, startEnabled, roster, share, watch});
  } else await checkPair(pages,first);
  assert.deepEqual(errors,[]);
  console.log('Fresh Ready, East and West, private calls, reload, team outcome and rematch passed');
} catch (error) {
  await captureLocalFailure(browser);
  throw error;
} finally { await browser.close(); mail.server.close(); await server.close(); }
