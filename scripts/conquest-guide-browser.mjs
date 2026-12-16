// Play the opening through the real local launch flow, without changing
// combat, money, hero stats or ownership. Only the last checks advance ticks.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { replayShare } from '../src/share-replay.js';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const errors = [], out = process.env.QA_OUTPUT;
try {
  if (out) await mkdir(out,{recursive:true});
  const page = await browser.newPage({ viewport:{width:1366,height:768}, hasTouch:true, reducedMotion:'reduce' });
  page.setDefaultTimeout(70000);
  page.on('pageerror',error => errors.push(error.message));
  await page.route('**/*',r => new URL(r.request().url()).origin === server.url ? r.continue() : r.abort());
  const card = page.locator('#guided-start');
  async function open() {
    await page.goto(server.url+'/?play=battles&quality=low&assetBase=',{waitUntil:'domcontentloaded'});
    await page.selectOption('#a-hero','sniper');
    await page.selectOption('#a-difficulty','brutal');
    await page.evaluate(()=>{__app._forcedSeed=13800;});
    await page.click('#a-guided');
    await card.waitFor();
    await page.waitForFunction(()=>!__app._startLock && !__app._loadingZoom);
    await page.waitForTimeout(800);
    const state = await page.evaluate(()=>{
      const a=__app, g=a.game;
      return [g.diffKey,a.ui.selectedDiff,!!a._practice,!!a.netMode,g.steps,g.inputLog.length];
    });
    assert.deepEqual(state,['casual','brutal',false,false,0,0]);
  }
  await open();
  for (const [width,height] of [[1366,768],[320,568],[568,320],[844,390]]) {
    await page.setViewportSize({width,height});
    assert.ok(await card.evaluate(box=>[...box.querySelectorAll('button')].every(b=>{
      const r=b.getBoundingClientRect();
      return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
        b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    })),'guide controls at '+width);
    assert.ok(await page.locator('#banners small').isHidden(),'no overlapping tip');
    assert.ok(await page.locator('#banners .march-step').isHidden(),'only one opening decision');
    assert.match(await card.innerText(),/You control Fen[\s\S]*South Ford[\s\S]*enemy Keep/);
    if (out) await page.screenshot({path:out+'/intro-'+width+'.jpg'});
  }
  await page.setViewportSize({width:1366,height:768});
  await page.evaluate(()=>__app.renderer.setAnimationLoop(null));
  await card.locator('.march').click();
  assert.ok(await card.isHidden());
  const log = () => page.evaluate(()=>__app.game.inputLog.map(([tick,c])=>[tick,c.t,c.p]));
  assert.deepEqual(await log(),[[0,'horder',0],[0,'callPost',0]]);
  const capture = await page.evaluate(async ()=>{
    const { setBannerAim }=await import('/src/conquest-hud.js');
    const { loadBinds }=await import('/src/keybinds.js');
    const a=__app,g=a.game,post=g.conquest.sites[2],steps=new Set();
    a.ui._binds={ ...loadBinds(), ability1:'k' };
    let sawSpell=false;
    while (g.steps<900 && post.owner!==0) {
      g.update(1/30);
      if (g.steps%10 && post.owner!==0) continue;
      a._consumeEvents();
      a.ui.update(g,0,{canOrder:true,canClaim:true});
      const {objective,advise,root}=a.ui.banners;
      const highlighted=root.querySelectorAll('[data-post].suggested');
      if (objective.hidden || !advise.hidden || highlighted.length!==1
        || Number(highlighted[0].dataset.post)!==a.ui.guide.target) throw Error('Lost guidance at tick '+g.steps);
      if (/Right-click/.test(objective.textContent)) throw Error('Mouse prompt on touch');
      const tiles=a.ui.root.querySelectorAll('.march-spell');
      if (a.ui.banners.step?.spell) {
        if (tiles.length!==1 || tiles[0].dataset.spell!=='shrapnel'
          || tiles[0].querySelector('kbd').textContent!=='K'
          || objective.querySelector('kbd').innerText!=='K') throw Error('Lost remapped spell binding');
        if (getComputedStyle(tiles[0]).outlineWidth==='0px') throw Error('Missing spell outline');
        setBannerAim(a.ui,'Aim Thorn Rain');
        if (!objective.hidden || tiles[0].classList.contains('march-spell')) throw Error('Aim must take priority');
        setBannerAim(a.ui);
        sawSpell=true;
      } else if (tiles.length) throw Error('Stale suggested spell');
      steps.add(objective.firstElementChild.textContent);
    }
    if (!sawSpell) throw Error('No suggested spell during the guard fight');
    return [post.owner,g.hero.heroDeaths,g.steps,[...steps].join(' / ')];
  });
  assert.match(capture[3],/Marching to South Ford.*Defeat the guards.*Hold South Ford.*South Ford won · \+3 troops/);
  assert.deepEqual(capture.slice(0,2),[0,0]);
  assert.ok(await page.locator('#outposts.available').isVisible());
  await page.click('#outposts');
  await page.click('#outpost-menu [data-site="2"][data-kind="camp"]');
  const replay = await page.evaluate(async () => {
    const g=__app.game;
    for(let i=0;i<650 && !g.over;i++) g.update(1/30);
    return (await import('/src/share-replay.js')).buildShareReplay(g);
  });
  const proof = replayShare(replay);
  assert.equal(proof.status,'verified');
  console.log('South Ford captured at tick',capture[2],'replay',replay.frames,proof.hash);
  await open();
  await page.click('#banners [data-post="1"]');
  await page.waitForFunction(()=>__app.game.steps>1);
  assert.ok(await card.isHidden());
  assert.equal(await page.evaluate(()=>__app.ui.guide.target),1);
  assert.match(await page.locator('#banners .march-step').innerText(),/North Ridge/);
  assert.deepEqual((await log()).filter(([,t])=>['horder','callPost'].includes(t)),[[0,'horder',0]]);
  assert.deepEqual(errors,[]);
  console.log('A different first order starts immediately without an automatic ally call.');
} finally { await browser.close(); await server.close(); }
