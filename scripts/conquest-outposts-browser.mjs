// Start a normal solo match through the launcher. Freeze rendering between
// clicks for repeatable decisions. No territory or damage is injected.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { replayShare } from '../src/share-replay.js';

const server = await startReviewServer();
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const out = process.env.QA_OUTPUT;
try {
  const page = await browser.newPage({viewport:{width:1366,height:768}, hasTouch:true});
  const errors = [];
  page.setDefaultTimeout(60000);
  page.on('pageerror', e => { errors.push(e.message); console.error(e); });
  if (out) await mkdir(out, {recursive:true});
  const shot = async name => {
    if (out) await page.screenshot({path:out+'/'+name+'.jpg',quality:92});
  };
  const post = id => page.locator('#banners button[data-post="'+id+'"]');
  const trigger = page.locator('#outposts');
  const panel = page.locator('#outpost-menu');
  const build = kind => panel.locator('[data-site="2"][data-kind="'+kind+'"]');
  const orders = () => page.evaluate(() => __app.game.inputLog.map(row=>row[1]).filter(c=>c.t==='horder' && !c.p));
  const advance = (seconds = 0, stop = '') => page.evaluate(([seconds,stop]) => {
    const a = __app, g = a.game, s = g.conquest.sites[2];
    for (let i=0;i<seconds*30 && !g.over;i++) {
      if (stop==='capture' && s.owner===0 || stop==='down' && g.hero.dead
        || stop==='alive' && !g.hero.dead || stop==='wave' && g.conquest.scouts?.[0]
        || stop==='refit' && !s.contested && s.claimant==null && g.steps-s.outpost?.step >= 30*30) break;
      g.update(1/30);
      if (i%30 === 0) a._consumeEvents();
    }
    a.frame();
    a.ui.update(g,0,{canOrder:true,canClaim:true});
    return { down:g.hero.dead, owner:s.owner, kind:s.outpost?.kind,
      scouts:g.units.filter(u=>u.conquestPost===2 && u.key==='ranger' && u.ownerSeat===0).length,
      time:g.time, planned:a.ui.banners.returnPlan?.id };
  },[seconds,stop]);
  await page.route('**/*',r=>new URL(r.request().url()).origin===server.url ? r.continue() : r.abort());
  await page.goto(server.url+'/?play=battles&assetBase=&quality=low',{waitUntil:'domcontentloaded'});
  await page.selectOption('#a-hero','sniper');
  await page.selectOption('#a-difficulty','casual');
  await page.evaluate(()=>{
    __app._forcedSeed = 13800;
    // Only advance() should move the simulation. Even with the render
    // loop stopped, frame() otherwise consumes time spent on UI events.
    __app.clock.getDelta = () => 0;
  });
  await page.click('#a-conquest');
  await page.waitForFunction(()=>__app.game?.conquest && __app.ui.banners && !__app._startLock
    && !__app._preparingBattlefield && !__app._loadingZoom && !__app.missionIntro);
  await page.evaluate(()=>__app.renderer.setAnimationLoop(null));
  assert.equal(await page.evaluate(()=>__app.game.steps),0);
  // A render with unchanged game data must keep the text nodes. Replacing
  // these invalidates layout every frame, including between simulation ticks.
  assert.deepEqual(await page.evaluate(() => {
    const a=__app, names=['r-gold','r-army','army-status','a-lvl','hud-hp-text','hud-resource-text','locate-keep'];
    const labels=names.map(id=>document.getElementById(id));
    const before=labels.map(el=>el.firstChild);
    a.ui.update(a.game,0,{canOrder:true,canClaim:true});
    return names.filter((id,i)=>!before[i] || before[i]!==labels[i].firstChild);
  }),[]);
  await page.keyboard.press('o');
  assert.ok(await panel.isVisible());
  assert.ok(await build('camp').isDisabled());
  await page.keyboard.press('o');
  assert.ok(await panel.isHidden());
  await post(2).click();
  await advance();
  await page.click('#join-march');
  const south = await advance(28,'capture');
  assert.equal(south.owner,0,JSON.stringify(south));
  // The view can check either landmark without dropping a movement
  // order. Space wins immediately over an unexpired look.
  const glance = async () => page.evaluate(() => {
    const a=__app, g=a.game, ally=g.heroes[1], home=g.hqFor(0);
    a._updateCamera(1/30);
    const gap = target => Math.hypot(a.focus.x-(target.cx??target.x),a.focus.z-(target.cz??target.z));
    return { partner:gap(ally), me:gap(g.hero), keep:gap(home), pinned:a._cameraPinned };
  });
  const opening = await orders();
  await page.keyboard.press('k');
  const base = await glance();
  assert.ok(base.keep<12 && base.me>15 && base.pinned,JSON.stringify(base));
  await page.keyboard.press('Space');
  assert.ok((await glance()).me<1);
  await page.keyboard.press('j');
  assert.ok((await glance()).partner<1);
  await page.keyboard.press('Space');
  await post(1).click();
  await advance(2);
  await page.click('#ally-card');
  const teammate = await glance();
  assert.ok(teammate.partner<1 && teammate.me>3,JSON.stringify(teammate));
  await page.keyboard.press('Space');
  assert.ok((await glance()).me<1);
  assert.equal((await orders()).length,opening.length+1);
  await post(2).click();
  await page.keyboard.press('o');
  await page.keyboard.press('q');
  assert.equal(await page.evaluate(()=>__app.pendingAbility==null),true);
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.kind),'camp');
  await shot('choices');
  await page.keyboard.press('Enter');
  assert.equal((await advance()).kind,'camp');
  assert.ok(await panel.isHidden());
  await trigger.click();
  assert.ok(await build('spring').isDisabled());
  await page.keyboard.press('Escape');
  assert.ok(await panel.isHidden());
  // A mouse click must hand Space straight back to Follow. Native
  // keyboard activation should still restore focus to its opener.
  await page.keyboard.press('Space');
  assert.ok(await panel.isHidden(),'Space reopened Outposts after a pointer click');
  assert.ok((await glance()).me<1);
  await trigger.focus();
  await page.keyboard.press('Space');
  assert.ok(await panel.isVisible());
  await page.keyboard.press('Escape');
  assert.ok(await trigger.evaluate(el=>el===document.activeElement));
  assert.ok((await advance(21,'wave')).scouts>0);
  await shot('ranger');
  // Wave timing starts at capture. Refit starts at construction.
  const refit = await advance(30,'refit');
  assert.equal(refit.kind,'camp',JSON.stringify(refit));
  for (const [width,height] of [[390,844],[844,390],[320,656],[568,320]]) {
    await page.setViewportSize({width,height});
    await advance();
    await trigger.tap();
    assert.ok(await panel.isVisible());
    assert.ok(await panel.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    assert.ok(await build('spring').isEnabled());
    await shot('touch-'+width);
    if (width===568) await build('spring').tap();
    else await panel.locator('.close').tap();
    assert.ok(await panel.isHidden());
  }
  await page.setViewportSize({width:1366,height:768});
  await page.keyboard.press('Space');
  assert.ok(await panel.isHidden(),'Space reopened Outposts after a touch purchase');
  assert.equal((await advance()).kind,'spring');
  await shot('spring');
  await post(-2).click();
  assert.ok((await advance(80,'down')).down,'unescorted raid should fall');
  const recap = page.locator('#banners .last-fight');
  assert.ok(await recap.isVisible());
  assert.match(await recap.innerText(),/Damage · last 8s/);
  for (const [width,height] of [[390,844],[320,568],[540,720],[480,320],[568,320],[844,390]]) {
    await page.setViewportSize({width,height});
    assert.ok(await recap.isVisible());
    const overlaps = await recap.evaluate(box => {
      const rect = box.getBoundingClientRect();
      return ['#social-toggle','#minimap-wrap'].filter(selector => {
        const el = document.querySelector(selector);
        const r = el.getBoundingClientRect();
        return r.width && r.height && getComputedStyle(el).visibility === 'visible'
          && rect.left < r.right && rect.right > r.left && rect.top < r.bottom && rect.bottom > r.top;
      });
    });
    await shot('recap-'+width);
    assert.deepEqual(overlaps, [], 'damage recap at '+width);
  }
  await page.setViewportSize({width:1366,height:768});
  const before = await orders();
  await post(1).click();
  assert.equal((await advance()).planned,1);
  await post(1).click();
  assert.equal((await advance()).planned,undefined);
  await post(0).click();
  await post(-1).click();
  assert.equal((await advance()).planned,undefined);
  await post(1).click();
  await page.keyboard.press('Escape');
  assert.equal((await advance()).planned,undefined);
  await post(2).click();
  await post(0).click();
  await post(1).click({modifiers:['Shift']});
  assert.equal((await advance()).planned,0);
  assert.deepEqual(await orders(),before);
  await shot('return');
  assert.equal((await advance(20,'alive')).down,false);
  await advance(1);
  assert.ok(await recap.isHidden());
  const after = await orders();
  assert.equal(after.length,before.length+1);
  assert.deepEqual(after.at(-1),{t:'horder',p:0,k:'attack',x:40,z:40.5});
  const replay = await page.evaluate(async () => (await import('/src/share-replay.js')).buildShareReplay(__app.game));
  const proof = replayShare(replay);
  assert.equal(proof.status,'verified');
  assert.deepEqual(errors,[]);
  console.log('South Ford, scout, touch refit, planned return, replay',replay.frames,proof.hash);
} finally {
  await browser.close();
  await server.close();
}
