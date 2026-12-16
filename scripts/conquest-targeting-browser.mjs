// Real canvas input against a crowded post. The selected rival's displaced
// nameplate is deliberately over an ally and a hostile soldier.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer(), errors = [];
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport:{ width:1280, height:760 }, reducedMotion:'reduce' });
page.setDefaultTimeout(90000);
page.on('pageerror', error => errors.push(error.message));

async function stage(key) {
  await page.goto(server.url + '/?play=battles&quality=low&assetBase=', { waitUntil:'domcontentloaded' });
  await page.selectOption('#a-hero',key);
  await page.click('#a-conquest');
  await page.waitForFunction(() => window.__app?.game?.conquest && !__app._startLock
    && !__app._loadingZoom && !__app._preparingBattlefield && !__app.missionIntro);
  return page.evaluate(() => {
    const a=__app, g=a.game, [hero,ally,foe,other]=g.heroes;
    a.renderer.setAnimationLoop(null);
    a.setFeel({ ...a.feel(), lockMouse:false, edgePan:false });
    a._cameraPinned = a._cameraLock = a._recenter = false;
    g.units = g.heroes.slice();
    g.zombies = [];
    for (let p=0; p<4; p++) g.exec({ t:'hhalt', p, k:'stop' });
    Object.assign(hero, { x:35, z:40.5 });
    for (const unit of [ally,foe,other]) Object.assign(unit, { x:40.5, z:40.5 });
    a.focus.set(foe.x,a.map.groundY(foe.x,foe.z),foe.z);
    a.paused = true;
    a.frame();
    a.frame();
    const tag = a.fieldArt.tags[2].tag;
    const b = tag.getBoundingClientRect(), x = Math.round(b.x + b.width / 2), y = Math.round(b.bottom - 3);
    const rect = a.canvas.getBoundingClientRect(), click = {clientX:x,clientY:y};
    if (tag.hidden || document.elementFromPoint(x,y) !== a.canvas) throw Error('Nameplate blocks the canvas');
    const ground = a._groundUnderPointer(click,rect,{terrainOnly:true});
    // Place both soldiers at the health strip, accounting for their height.
    for (const owner of [1,3]) {
      const u = g._spawnUnit('soldier',ground.x,ground.z,null,owner);
      let py=y;
      for (let i=0; i<3; i++) {
        py += y - (1-a._unitAimPoint(u).project(a.camera).y)*rect.height/2;
        Object.assign(u,a._groundUnderPointer({clientX:x,clientY:py},rect,{terrainOnly:true}));
      }
      if (a._unitPointerHit(u,click,rect).distance >= 6) throw Error('Soldier misses the label');
    }
    a.frame();
    a.paused = false;
    return {x,y,id:foe.id,ground};
  });
}

try {
  await page.route('**/*', r => new URL(r.request().url()).origin === server.url ? r.continue() : r.abort());
  const {x,y,id} = await stage('sven');
  const last = () => page.evaluate(() => __app.game.inputLog.at(-1)?.[1]);
  const hover = () => page.evaluate(() => {
    const a = __app;
    a._updateCombatCues();
    return a.fieldArt.tags[2].tag.classList.contains('targetable');
  });
  await page.mouse.move(x,y);
  assert.ok(await hover());
  if (process.env.QA_OUTPUT) await page.screenshot({path:process.env.QA_OUTPUT+'/nameplate.jpg'});
  await page.mouse.down();
  await page.evaluate(() => { __app.game.heroes[2].weaveT = 1; });
  await page.mouse.up();
  assert.notEqual(await page.evaluate(() => __app.ui._battlePanel?.id),id);
  await page.evaluate(() => { __app.game.heroes[2].weaveT = 0; });
  await page.mouse.click(x,y);
  assert.equal(await page.evaluate(() => __app.ui._battlePanel?.id),id);
  await page.evaluate(() => __app._controlHero());
  await page.mouse.click(x,y,{button:'right'});
  assert.equal((await last()).id,id);
  assert.equal((await last()).k,'attack');
  await page.keyboard.press('q');
  assert.ok(await hover());
  await page.evaluate(() => { Object.assign(__app.game.heroes[2],{x:75,z:4}); });
  assert.equal(await hover(),false,'last painted name cannot target a rival who moved into fog');
  await page.evaluate(() => { Object.assign(__app.game.heroes[2],{x:40.5,z:40.5}); });
  await page.evaluate(() => { __app.game.heroes[2].weaveT = 1; });
  assert.equal(await hover(),false);
  await page.mouse.click(x,y);
  assert.equal(await page.evaluate(() => __app.pendingAbility),0,'no fallback cast at a bystander');
  await page.evaluate(() => { __app.game.heroes[2].weaveT = 0; });
  await page.mouse.click(x,y);
  assert.deepEqual(await last(),{t:'cast',p:0,slot:0,id});
  await page.evaluate(() => { __app.myHero().abilCd = 0; });
  await page.click('#bigaction',{button:'right'});
  await page.mouse.move(x,y);
  const prior = await page.evaluate(() => __app.game.inputLog.length);
  await page.keyboard.press('q');
  assert.equal(await page.evaluate(() => __app.game.inputLog.length),prior+1);
  assert.deepEqual(await last(),{t:'cast',p:0,slot:0,id});
  await page.click('#bigaction',{button:'right'});
  await page.evaluate(() => {
    __app.myHero().abilCd = 0;
    __app.setFeel({...__app.feel(),lockMouse:true});
  });
  await page.mouse.click(310,245);
  await page.waitForFunction(() => document.pointerLockElement === __app.canvas);
  await page.evaluate(({x,y}) => {
    const a = __app, cursor = a.pointerLock.cursor();
    const move = new PointerEvent('pointermove',{ bubbles:true,pointerType:'mouse' });
    Object.defineProperties(move,{movementX:{value:x-cursor.x},movementY:{value:y-cursor.y}});
    a.canvas.dispatchEvent(move);
  },{x,y});
  assert.ok(await hover());
  await page.mouse.down({button:'right'});
  await page.mouse.up({button:'right'});
  assert.equal((await last()).id,id);
  assert.equal((await last()).k,'attack');
  await page.evaluate(() => document.exitPointerLock());
  console.log('Nameplate over soldiers: hover, inspect, attack, manual and quick cast, fog, stealth and captured mouse passed');

  const spot = await stage('rowan');
  await page.keyboard.press('q');
  await page.mouse.click(spot.x,spot.y);
  const order = await last();
  assert.equal(order.t,'cast');
  assert.equal(order.id,undefined);
  assert.ok(Math.hypot(spot.ground.x-order.x,spot.ground.z-order.z) < .03);
  assert.deepEqual(errors,[]);
  console.log('Ground spell through the same health strip passed');
} finally {
  await browser.close();
  await server.close();
}
