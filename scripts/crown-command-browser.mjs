// Run with node scripts/crown-command-browser.mjs. Exercise pointer, keyboard
// and touch against the actual mission logic without a GPU or a live account.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const fixture = `<!doctype html>
<meta name="viewport" content="initial-scale=1,width=device-width">
<link rel="icon" href="data:,"><link rel="stylesheet" href="crown-battle.css">
<style>
@font-face {font-family:Rajdhani;src:url(assets/fonts/rajdhani-latin-600-normal.woff2);font-weight:600}
@font-face {font-family:Rajdhani;src:url(assets/fonts/rajdhani-latin-700-normal.woff2);font-weight:700}
body{margin:0;overflow:hidden}
#battle-ui,#battle-field{position:absolute;inset:0;width:100%;height:100%}
</style>
<canvas id="battle-field"></canvas><div id="battle-ui"></div>
<script type="module">
import {createBattle,advance} from './src/crown/sim.js';
import {mountBattle} from './src/crown/command.js';
import {voices} from './src/crown/voices.js';
const delve=location.pathname.endsWith('qa-delve');
const g = window.game = delve ? createBattle({
  id:3,kind:'delve',room:'crypt',pattern:1,title:'The Sunken Crypt',
  objective:'Defeat the two captains.',tip:'Clear the wardens first.'
},{
  companion:'vesper',powers:['gale','pierce'],carry:{level:4,xp:0,gold:200,items:['boots']},
}) : createBattle({
  id:1,title:'QA',kind:'hold',room:'gate',duration:270,objective:'Defend the Keep.',
  beats:[{...voices('gate').find(b=>b.speaker==='Fen'),at:.05}],
});
const scene = {
  center(x,z){window.look=[x,z]}, pan(){}, mark(){}, zoom(delta){window.zoomed=delta},
  ground(x,y){return {x:x*80/innerWidth,z:y*64/innerHeight}},
  project(x,z){return {x:x*innerWidth/80,y:z*innerHeight/64}},
};
const hud = window.hud = mountBattle(document.querySelector('#battle-ui'),g,scene,{
  onExit(){hud.dispose()}, onRetry(){window.retry=true},
});
window.frame = (dt=0) => {
  if (!hud.paused) advance(g,dt);
  hud.update(g,dt);
  return {paused:hud.paused,time:g.time,last:g.log.at(-1)?.[1],items:g.hero.items.slice()};
};
</script>`;

const failures = [];
const server = await startReviewServer();
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CHROME_PATH || undefined});
  for (const touch of [false,true]) {
    const viewport = touch ? {width:390,height:844} : {width:1280,height:720};
    const p = await browser.newPage({viewport,isMobile:touch,hasTouch:touch});
    p.setDefaultTimeout(6000);
    p.on('pageerror',e=>{failures.push(e.message); console.error(e);});
    p.on('response',r=>{ if(r.status()>=400) failures.push(r.url()); });
    await p.route('**/qa-*',r=>r.fulfill({contentType:'text/html',body:fixture}));
    await p.goto(server.url+'/qa-controls');
    await p.waitForSelector('.rc-intro');
    const frame = (dt=0) => p.evaluate(dt=>window.frame(dt),dt);
    const activate = selector => touch ? p.tap(selector) : p.click(selector);
    const press = key => p.keyboard.press(key);
    // The full sprite sheet is deliberately larger than its clipping box.
    // Confirm the loaded image covers each visible tile after responsive sizing.
    const checkTiles = async (selector,count) => {
      const cells=await p.locator(selector+' .rc-tile img').evaluateAll(async images=>{
        await Promise.all(images.map(img=>img.decode()));
        return images.filter(img=>{
          const r=img.getBoundingClientRect(), tile=img.parentElement.getBoundingClientRect();
          return tile.width && tile.height && r.left<=tile.left && r.top<=tile.top
            && r.right>=tile.right && r.bottom>=tile.bottom;
        }).length;
      });
      assert.equal(cells,count,selector+' painted tiles');
    };
    assert.equal((await frame(5)).time,0,'intro should stop the clock');
    await checkTiles('.rc-hero',1);
    await checkTiles('.rc-powers',5);
    await activate('.rc-shop');
    assert.ok(await p.isDisabled('[data-trade]'),'cannot overspend');
    await checkTiles('.rc-goods',11);
    await checkTiles('.rc-product',1);
    await activate('[data-close]');
    assert.ok((await frame(1)).paused,'closing shop should not start the battle');
    if (touch) await activate('[data-ability="0"]');
    else {
      await press('q');
      await press('Escape');
      assert.ok((await frame(1)).paused,'Escape cancels aim before opening menu');
      await press('q');
    }
    assert.ok((await frame(1)).paused);
    assert.ok(await p.isVisible('.rc-aim'));
    if (touch) {
      const cdp = await p.context().newCDPSession(p);
      const spread = async (type,points) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
      await spread('touchStart',[{id:1,x:169,y:350},{id:2,x:220,y:350}]);
      await spread('touchMove',[{id:1,x:130,y:350},{id:2,x:260,y:350}]);
      await spread('touchEnd',[]);
      assert.ok(await p.evaluate(()=>window.zoomed<0));
      assert.ok((await frame()).paused,'a pinch cannot cast the armed spell');
      await cdp.detach();
    }
    const point = [viewport.width*.5,viewport.height*30/64];
    if (touch) await p.touchscreen.tap(...point);
    else await p.mouse.click(...point);
    assert.equal((await frame()).last.type,'cast');
    assert.ok(!(await frame()).paused);
    assert.ok(await p.isVisible('.rc-pop.rc-gold'),'show gold at the kill');
    assert.ok((await frame(.3)).time>0);
    assert.match(await p.innerText('.rc-speech'),/Fen.*grate/i);
    await activate('.rc-pause');
    await activate('[data-option="lines"]');
    await activate('[data-close]');
    await frame();
    assert.ok(await p.isHidden('.rc-speech'));
    await activate('.rc-pause');
    await activate('[data-option="lines"]');
    await activate('[data-close]');
    await frame();
    assert.ok(await p.isVisible('.rc-speech'));
    if (touch) await p.touchscreen.tap(viewport.width*.55,viewport.height*.59);
    else await p.mouse.click(660,409,{button:'right'});
    assert.equal((await frame()).last.type,'move');
    if (!touch) {
      await press('a'); await p.mouse.click(640,405);
      assert.equal((await frame()).last.type,'attack');
      const unit = await p.evaluate(()=>window.game.units.find(u=>u.side && !u.hidden && u.hp>0 && u.z>15));
      await press('a');
      await p.mouse.click(unit.x*viewport.width/80,unit.z*viewport.height/64);
      assert.equal((await frame()).last.target,unit.id,'attack command locks a visible foe');
      await press('v');
      assert.equal((await frame()).last.type,'dodge');
      assert.equal(await p.innerText('[data-ability="4"] b'),'6');
      await activate('.rc-map');
      await frame();
      const [x,z]=await p.evaluate(()=>window.look);
      assert.ok(Math.abs(x-40)<1 && Math.abs(z-32)<1,'map center remains aligned with the world');
      await activate('.rc-return');
      await frame();
    }
    await p.evaluate(()=>{window.game.hero.gold=2000;});
    if (touch) await activate('.rc-shop'); else await press('b');
    const snapshot = await frame();
    assert.ok(snapshot.paused);
    assert.equal((await frame(3)).time,snapshot.time);
    for (const key of ['boots','thorn','talon','oak','brooch','amber','comet','ward']) {
      await activate('[data-choose="'+key+'"]');
      if (key==='talon') assert.match(await p.textContent('[data-trade]'),/Combine/);
      await activate('[data-trade]');
    }
    assert.deepEqual((await frame()).items,['talon','oak','brooch','comet','ward']);
    await activate('[data-choose="ward"]');
    await activate('[data-trade]');
    assert.ok(await p.isDisabled('[data-trade]'),'no seventh slot');
    if (touch) {
      await p.setViewportSize({width:568,height:320});
      const rect = await p.locator('[data-trade]').boundingBox();
      assert.ok(rect.y+rect.height<320,'shop action stays visible in landscape');
    }
    await activate('[data-owned="0"]');
    assert.match(await p.textContent('[data-trade]'),/Sell/);
    await activate('[data-trade]');
    await activate('[data-close]');
    assert.deepEqual((await frame()).items,['oak','brooch','comet','ward','ward']);
    if (touch) await activate('[data-slot="0"]'); else await press('1');
    assert.equal((await frame()).last.type,'use');
    assert.ok(await p.evaluate(()=>window.game.hero.shield>0));
    await frame(4);
    assert.ok(await p.isHidden('.rc-speech'),'expire the line after four simulated seconds');
    await activate('.rc-pause');
    assert.ok((await frame(1)).paused);
    await activate('[data-option="exit"]');
    await activate('[data-close]');
    assert.ok((await frame()).paused);
    await activate('[data-option="exit"]');
    await activate('[data-option="confirm"]');
    assert.equal(await p.locator('.rc-hud').count(),0);

    await p.setViewportSize(viewport);
    await p.goto(server.url+'/qa-delve');
    await p.waitForSelector('.rc-ally');
    assert.equal(await p.locator('.rc-keep').count(),0);
    assert.match(await p.innerText('.rc-ally'),/Vesper/);
    await checkTiles('.rc-ally',1);
    assert.match(await p.innerText('.rc-time'),/Mission 3\/6\s*2 lives/);
    assert.equal(await p.locator('.rc-empowered').count(),2);
    if (touch) await activate('.rc-ally');
    else {
      await p.hover('.rc-ally');
      assert.ok((await p.locator('.rc-tooltip').boundingBox()).y>0,'portrait tip fits below the ally panel');
      await press('k');
    }
    await frame();
    assert.ok(await p.evaluate(()=>window.look[0]===window.game.companion.x));
    assert.ok(await p.isVisible('.rc-return'));
    await activate('.rc-return');
    await frame();
    assert.ok(await p.isHidden('.rc-return'));
    await activate('[data-ability="1"]');
    await frame();
    if (touch) await p.touchscreen.tap(...point); else await p.mouse.click(...point);
    assert.equal((await frame()).last.slot,1);
    assert.equal(await p.textContent('[data-ability="1"] b'),'5','Second Wind shortens the cooldown');
    await p.evaluate(()=>{window.game.rescues=0;});
    await frame();
    assert.match(await p.innerText('.rc-time'),/Last life/);
    await activate('.rc-pause');
    assert.match(await p.innerText('.rc-ally-help'),/Wellspring/);
    await activate('.rc-help summary');
    assert.match(await p.innerText('.rc-help details'),/Skybreaker/);
    await activate('[data-option="shop"]');
    assert.match(await p.textContent('.rc-footnote'),/between dungeon rooms/);
    await activate('[data-close]');
    await activate('[data-option="exit"]');
    await activate('[data-option="confirm"]');
    assert.equal(await p.locator('.rc-hud').count(),0);
    if (!touch) {
      const sound=await p.evaluate(async()=>{
        // Observe Web Audio scheduling in an isolated test profile. No
        // synthetic browser clock or real four-minute wait is required.
        const {battleAudio,doorKnock}=await import('./src/crown/command-audio.js');
        const events=[], proto=AudioBufferSourceNode.prototype;
        const start=proto.start;
        proto.start=function(when) {
          const samples=this.buffer.getChannelData(0);
          events.push({at:when,peak:Math.max(...samples.map(Math.abs))});
          return start.call(this,when);
        };
        try {
          localStorage.setItem('zillions_settings',JSON.stringify({sfx:false}));
          doorKnock();
          const silent=events.length;
          localStorage.removeItem('zillions_settings');
          doorKnock();
          doorKnock(true);
          const reply=events.splice(0);
          const count=(kind,at)=>{
            const g={mission:{kind,id:kind==='hold'?1:2},room:kind==='hold'?'gate':'cells'};
            const audio=battleAudio(g,{music:0},[]);
            audio.start();
            for (const delta of [-1,0,.05,.3,.65,2]) {
              g.time=at+delta;
              if (delta===.3) {
                audio.pause(true); audio.update(); audio.pause(false);
              }
              audio.update();
            }
            audio.dispose();
            return events.splice(0).length;
          };
          const siege=count('hold',212),lockup=count('delve',15);
          const last=battleAudio({mission:{kind:'delve'}},{music:0},[]);
          last.toggle();
          doorKnock(true);
          last.dispose();
          return {silent,reply,siege,lockup,muted:events.length};
        } finally {proto.start=start;}
      });
      assert.equal(sound.silent,0);
      assert.equal(sound.muted,0);
      assert.equal(sound.siege,3);
      assert.equal(sound.lockup,3);
      assert.equal(sound.reply.length,4);
      assert.ok(sound.reply.every(e=>e.peak>.01 && e.peak<1));
      assert.deepEqual(sound.reply.slice(1).map(e=>Math.round((e.at-sound.reply[1].at)*1000)),[0,300,650]);
    }
    if (!touch) {
      await p.goto(server.url+'/qa-controls');
      await p.waitForSelector('.rc-intro');
      await activate('.rc-intro button');
      await frame(26);
      const objective=await p.evaluate(()=>({x:game.focus.x,z:game.focus.z}));
      assert.match(await p.innerText('.rc-hud'),/Right-click (here|the flag)/);
      await activate('.rc-goal');
      assert.equal((await frame()).last,undefined,'inspecting a lane sends no order');
      assert.ok(await p.isVisible('.rc-return'));
      await p.click('.rc-goal',{button:'right'});
      const sent=await frame();
      assert.deepEqual(sent.last,{type:'move',...objective});
      assert.ok(await p.isHidden('.rc-return'),'defending restores hero follow');
      assert.match(await p.innerText('.rc-hint'),/Moving/);
      await frame(5);
      assert.match(await p.innerText('.rc-hint'),/Wagon 2/);
      await frame(20);
      assert.match(await p.innerText('.rc-hint'),/Reinforce center · Wagon 2 in 9s/);
      assert.doesNotMatch(await p.innerText('.rc-hud'),/Right-click the flag/,'one successful defense teaches the flag');
      await p.reload();
      await p.waitForSelector('.rc-intro');
      for (const width of [1024,1140,1280]) {
        await p.setViewportSize({width,height:720});
        await p.locator('.rc-hud').evaluate((el,on)=>el.classList.toggle('rc-large',on),width>=1140);
        await press('w'); // A locked spell produces a real alert below the objective.
        const goal=await p.locator('.rc-goal').boundingBox();
        const news=await p.locator('.rc-news').boundingBox();
        assert.ok(news.y >= goal.y+goal.height+11,'keep the objective crest clear of alerts at '+width);
      }
      await p.focus('.rc-shop');
      await press('Enter');
      assert.ok(await p.isVisible('[data-trade]'),'Enter honors the focused control');
      assert.ok((await frame(1)).paused);
      await p.reload();
      await p.waitForSelector('.rc-intro');
      await press('Enter');
      assert.ok(!(await frame(1)).paused,'Enter on Take command starts play');
      assert.ok(await p.isVisible('.rc-speech'));
      assert.ok(await p.isHidden('.rc-lesson'),'dialogue owns the lower display');
      await press('Escape');
      await activate('[data-option="tips"]');
      assert.equal(await p.getAttribute('[data-option="tips"]','aria-checked'),'false');
      await p.reload();
      await p.waitForSelector('.rc-intro');
      await press('Enter');
      await frame(5);
      assert.ok(await p.isHidden('.rc-lesson'),'opt-out survives reload');
      await frame(21);
      assert.match(await p.innerText('.rc-hint'),/Reinforce/,'the banner also honors the lesson preference');
      await press('Escape');
      assert.equal(await p.getAttribute('[data-option="tips"]','aria-checked'),'false');
    }
    await p.close();
  }
  assert.deepEqual(failures,[]);
  console.log('Crown controls passed with mouse, keyboard and touch.');
} finally {
  await browser?.close();
  await server.close();
}
