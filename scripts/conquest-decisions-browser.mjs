// Staged midgame. Test controls, not balance. Let the simulation validate
// every purchase, including stale, disabled and duplicate clicks.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { captureLocalFailure } from './capture-local-failure.mjs';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const out = process.env.QA_OUTPUT;
try {
  if (out) await mkdir(out,{recursive:true});
  const page = await browser.newPage({viewport:{width:1366,height:768},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  page.setDefaultTimeout(80000);
  const shot = async name => {
    if (out) await page.screenshot({path:out+'/'+name+'.jpg',quality:90});
  };
  await page.route('**/*',r=>new URL(r.request().url()).origin===server.url?r.continue():r.abort());
  await page.goto(server.url+'/?play=battles&quality=low&assetBase=',{waitUntil:'domcontentloaded'});
  if (!out) {
    await page.waitForFunction(()=>window.__app?.renderer);
    await page.evaluate(()=>{__app.renderer.render=()=>{};});
  }
  await page.selectOption('#a-difficulty','brutal');
  await page.selectOption('#a-hero','sniper');
  await page.click('#a-conquest');
  const ready = () => page.waitForFunction(()=>window.__app?.game?.conquest && !__app.game.over && !__app._startLock && !__app._preparingBattlefield && !__app._loadingZoom && __app.game.steps>2);
  await ready();
  await shot('keep');
  await page.tap('#b-menu');
  await page.tap('#p-help');
  const guide = page.locator('#screen-help');
  assert.match(await guide.innerText(), /Briarford[\s\S]*War orders[\s\S]*D-pad/);
  assert.doesNotMatch(await guide.innerText(), /Forward Camp|hives|chambers/);
  assert.equal(await guide.locator('[data-bind-label="stance_rally"]').innerText(), 'F4');
  assert.equal(await guide.locator('[data-bind-label="hero_upgrade"]').innerText(), 'U');
  await shot('briarford-help');
  await page.tap('#h-back');
  await page.tap('#p-resume');
  const commands = () => page.evaluate(()=>__app.game.inputLog.map(([,c])=>c)
    .filter(c=>['horder','uorder','armyRally','callPost','rally'].includes(c.t)));
  const before = await commands();
  await page.keyboard.press('F4');
  await page.tap('#banners [data-post="0"]');
  assert.deepEqual((await commands()).slice(before.length).map(c=>c.t),['armyRally']);
  const map = page.locator('#minimap-top');
  await page.keyboard.press('F4');
  await map.tap({position:{x:1,y:1}});
  assert.equal((await commands()).length,before.length+1);
  assert.ok(await page.evaluate(()=>__app._rallyArmed));
  await map.tap();
  assert.deepEqual((await commands()).slice(before.length).map(c=>c.t),['armyRally','armyRally']);
  assert.ok(!await page.evaluate(()=>__app._rallyArmed));
  for (const [id,x] of [[-1,14.5],[-2,65.5]]) {
    await page.keyboard.press('F4');
    const button = page.locator('#banners [data-post="'+id+'"]');
    await page.waitForFunction(id=>document.querySelector('#banners [data-post="'+id+'"]')
      .getAttribute('aria-label').includes('Rally camp troops'),id);
    await button.tap();
    const last = (await commands()).at(-1);
    assert.deepEqual([last.t,last.x],['armyRally',x]);
  }
  await page.keyboard.press('F4');
  await page.keyboard.press('F3');
  assert.ok(!await page.evaluate(()=>__app._rallyArmed));
  assert.deepEqual((await commands()).slice(before.length).map(c=>c.t),Array(4).fill('armyRally'));
  const scores = page.locator('#field-scoreboard');
  const menu = page.locator('#war-orders');
  const camp = page.locator('.camp-order button');
  const field = async () => {
    if (!await camp.isVisible()) await page.tap('.army-small');
    await camp.tap();
    await menu.waitFor({state:'visible'});
  };
  const price = () => page.evaluate(()=>__app.game.inputLog.filter(([,c])=>c.t==='fieldOrder').map(([,c])=>c.site));
  await page.evaluate(()=>{
    const g=__app.game;
    // Keep the field still during resize and focus checks.
    g.update=()=>{};
    g._construct(g.plots.find(p=>p.kind==='camp_militia'&&p.ownerSeat===0),true);
    g._creditSeat(0,100);
    const site=g.conquest.sites[0];
    for(const u of g.zombies) if(site.guardIds.includes(u.id)) u.dead=true;
    Object.assign(site,{owner:0,waveT:18});
  });
  await page.locator('.camp-order [data-action="orders"]').waitFor();
  await page.keyboard.press('p');
  await page.waitForFunction(()=>document.querySelector('.camp-order button').disabled);
  await page.keyboard.press('p');
  await page.waitForFunction(()=>!document.querySelector('.camp-order button').disabled);
  // Switch from a mouse or touch screen to a pad inside each modal.
  // Use the live HUD polling path and leave the second controller held
  // for two polls to detect bleed-through to the post commands.
  const pad = key => page.evaluate(key=>{
    const hud = __app.ui.banners;
    const buttons = Array.from({length:16},()=>({pressed:false,value:0}));
    const device = {index:1,id:'battle',mapping:'standard',axes:[0,0,0,0],buttons};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,device]});
    hud.pollPad(true);
    if (key!=null) {
      buttons[key]={pressed:true,value:1};
      hud.pollPad(true);
      hud.pollPad(true);
      buttons[key]={pressed:false,value:0};
      hud.pollPad(true);
    }
  },key);
  await page.getByRole('button',{name:'Scores',exact:true}).click();
  await pad(1);
  assert.ok(await scores.isHidden(),'B should close the scoreboard');
  await field();
  await pad(13);
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.site),'0');
  await pad(13);
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.site),'-1');
  await pad(1);
  assert.ok(await menu.isHidden(),'B must leave without purchasing');
  assert.deepEqual(await price(),[]);
  await field();
  await pad(0);
  assert.ok(await menu.isHidden(),'A should activate the selected Close button');
  assert.deepEqual(await price(),[]);
  await page.evaluate(()=>{delete navigator.getGamepads;});
  for(const [width,height] of [[1366,768],[860,640],[390,844],[320,568],[568,320]]) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(w=>innerWidth===w,width);
    const face = page.locator('#a-face .hud-portrait-static');
    const atlas = await face.evaluate(el=>getComputedStyle(el).backgroundSize);
    assert.match(atlas,/^(auto|400%) 400%$/, 'show only one captain at width '+width);
    await page.getByRole('button',{name:'Scores',exact:true}).tap();
    assert.equal(await scores.locator('.conquest-player').count(),4);
    assert.equal(await scores.locator('.war-record').count(),0);
    await shot('scores-'+width);
    await page.keyboard.press('Escape');
    assert.ok(await scores.isHidden());
    await field();
    assert.ok(await menu.locator('[data-site="2"]').isDisabled());
    assert.ok(await menu.locator('.defend').isEnabled());
    const fit = await menu.evaluate(m=>m.scrollWidth<=m.clientWidth+1 && m.getBoundingClientRect().bottom<=innerHeight+1);
    assert.ok(fit,'orders fit '+width);
    await shot('orders-'+width);
    await page.keyboard.press('q');
    assert.equal(await page.evaluate(()=>__app.pendingAbility ?? null),null);
    await page.keyboard.press('Escape');
    assert.ok(await menu.isHidden());
    assert.deepEqual(await price(),[]);
  }
  await page.setViewportSize({width:1366,height:768});
  await page.evaluate(()=>{
    const g=__app.game, site=g.conquest.sites[0];
    Object.assign(site,{owner:0,waveT:8});
    for (const hero of g.heroes) {
      if(hero!==g.hero) {hero.x=60; hero.z=40;}
    }
    Object.assign(g.hero,{x:site.x,z:site.z});
  });
  await field();
  await menu.locator('[data-site="0"]').tap();
  assert.deepEqual(await price(),[0]);
  await page.waitForSelector('#banners [data-post="0"].standard');
  await page.evaluate(()=>{
    const g=__app.game;
    delete g.update;
    g.conquest.sites[0].waveT=.01;
    __app.focus.x=g.hero.x;
    __app.focus.z=g.hero.z;
  });
  await page.waitForFunction(()=>__app.fieldArt.flags.get(0)?.aura.visible);
  await shot('escorting');
  await field();
  assert.ok(await menu.locator('.defend').isDisabled());
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{__app.game.conquest.orders.ready[0]=0;});
  await field();
  await menu.locator('.defend').tap();
  assert.deepEqual(await price(),[0,-1]);
  assert.equal(await page.evaluate(()=>__app.game.conquest.orders.reserves[0]),1);
  await page.evaluate(()=>{
    const a=__app,g=a.game;
    g._damageBuilding(g.hqFor(2),999999,g.hero);
  });
  await page.waitForSelector('.conquest-results.win');
  await shot('report');
  await page.tap('#b-new-rivals');
  await ready();
  const actors = () => page.evaluate(()=>[__app.game.heroKeys,__app.game.computerSeats,__app.game.diffKey]);
  const other = await actors();
  assert.deepEqual(other[0].slice(0,2),['sniper','draco']);
  assert.ok(other[0].slice(2).every(k=>!['tiger','turtle'].includes(k)));
  assert.deepEqual(other[1],{1:'normal',2:'brutal',3:'brutal'});
  assert.equal(other[2],'brutal');
  await page.evaluate(()=>{const g=__app.game;g._damageBuilding(g.hqFor(0),999999,g.heroes[2]);});
  await page.waitForSelector('.conquest-results.lose');
  await page.tap('#b-siege-rematch');
  await ready();
  assert.deepEqual(await actors(),other);
  assert.deepEqual(errors,[]);
  console.log('Scores, ESC, reserved gold, escort visibility, reserves, alternate rivals and exact rematch passed');
} catch (error) {
  await captureLocalFailure(browser);
  throw error;
} finally { await browser.close(); await server.close(); }
