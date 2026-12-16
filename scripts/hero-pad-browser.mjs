// Feed a virtual standard gamepad through the browser's actual polling
// path. Freeze the fight between frames to make all 63 casts comparable.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
import { HEROES } from '../src/config.js';

const server=await startReviewServer();
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(70000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===server.url?r.continue():r.abort());
  let casts=0;
  for (const key of Object.keys(HEROES)) {
    await page.goto(server.url+'/?play=battles&quality=low&assetBase=',{waitUntil:'domcontentloaded'});
    await page.selectOption('#a-hero',key);
    await page.click('#a-conquest');
    await page.waitForFunction(()=>window.__app?.game?.conquest&&!__app._startLock
      && !__app._loadingZoom&&!__app._preparingBattlefield&&!__app.missionIntro);
    const skills=await page.evaluate(async()=>{
      const {heroAbilityEntries}=await import('/src/hero-abilities.js');
      const app=__app,g=app.game,h=g.hero;
      app.renderer.setAnimationLoop(null);
      app._cameraPinned=app._cameraLock=app._recenter=false;
      g.units=[...g.heroes];g.zombies=[];
      Object.assign(h,{level:10,x:34.5,z:40.5});
      g._refreshHeroDerived(h,false);
      Object.assign(g.heroes[2],{x:36.2,z:40.5});
      app.focus.set(35.5,app.map.groundY(35.5,40.5),40.5);
      app.camDist=app._camDistTarget=40;
      app.paused=true;app.frame();app.frame();app.paused=false;
      const buttons=Array.from({length:17},()=>({value:0,pressed:false}));
      const pad={index:0,axes:[0,0,0,0],mapping:'standard',buttons};
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
      const tick=()=>{
        app._updateHeroInput();
        app._updateCombatCues();
        app.ui.update(g,0,{canOrder:true,canClaim:true});
      };
      window.control=(index,down,x=0,z=0)=>{
        if (index!=null) buttons[index]={value:down?1:0,pressed:down};
        pad.axes[2]=x;pad.axes[3]=z;
        tick();
      };
      window.clearFight=()=>{
        app._cancelAim();
        g.exec({t:'hhalt',k:'hold',p:0});
        Object.assign(h,{x:34.5,z:40.5,abilCd:0,dodgeT:0,dodgeCd:0,weaveT:0,spellBuffs:{}});
        h.abilityCds.fill(0);
        h.spells.effects=[];
        h.spells.mana=h.def.mana||0;
        g.events.length=0;
        tick();
        g.inputLog.length=0;
      };
      window.walk=x=>{pad.axes[0]=x;tick()};
      window.orders=()=>g.inputLog.map(([,c])=>c);
      tick();
      return heroAbilityEntries(h.def).map(({position,slot,ability:a})=>({
        slot,position,key:a.key,passive:!!a.passive,targeted:a.target==='point'||a.target==='enemy',
      }));
    });
    for (const {slot,position,key:spell,passive,targeted} of skills) {
      const action=await page.evaluate(position=>{
        clearFight();
        control(4+position,true,.47);
        control(4+position,true,.47);
        const before=orders().length;
        const label=document.querySelectorAll('.spell-tile kbd')[position].textContent;
        const pending=__app.pendingAbility;
        control(4+position,false,.47);
        control(4+position,false,.47);
        return {before,pending,label,orders:orders(),cast:__app.game.events.filter(e=>e.type==='cast').map(e=>e.key)};
      },position);
      const where=spell+' '+JSON.stringify(action);
      if (passive) {assert.deepEqual(action.orders,[],where);continue}
      assert.equal(action.label,['LB','RB','LT','RT'][position],where);
      assert.equal(action.before,targeted?0:1,where);
      if (targeted) assert.equal(action.pending,slot,where);
      assert.equal(action.orders.length,1,where);
      assert.equal(action.orders[0].slot,slot,where);
      assert.ok(action.cast.includes(spell),where);
      casts++;
    }
    if (key==='sniper') {
      const motion=await page.evaluate(()=>{
        clearFight();
        walk(.86);walk(.88);walk(0);
        control(11,true,1);control(11,false);
        control(10,true,-1);control(10,false);
        return orders();
      });
      assert.deepEqual(motion.map(c=>c.t),['hdir','hdir','horder','dodge']);
      assert.equal(motion[0].x,1);
      assert.equal(motion[1].x,0);
      assert.equal(motion[2].id,await page.evaluate(()=>__app.game.heroes[2].id));
      assert.equal(motion[3].x,-1);
      const handoff=await page.evaluate(()=>{
        clearFight();
        walk(1);walk(.84);
        control(11,true,1);control(11,false);walk(.9);
        const chase=__app.myHero().orderKind;
        walk(0);walk(-.6);walk(0);
        control(4,true,1);
        return {chase,commands:orders(),hint:__app.ui.banners.aim};
      });
      assert.equal(handoff.chase,'attack');
      assert.deepEqual(handoff.commands.map(c=>c.t),['hdir','horder','hdir','hdir','hdir']);
      assert.equal(handoff.commands[0].s,true);
      assert.equal(handoff.commands[3].x,-1);
      assert.equal(handoff.commands[3].s,false);
      assert.match(handoff.hint,/Release LB/);
      await page.mouse.click(583,323);
      assert.equal(await page.evaluate(()=>{
        control(4,false);
        return orders().some(c=>c.t==='cast') || __app.pendingAbility!=null;
      }),false);
      const pair=await page.evaluate(()=>{
        clearFight();
        const primary=navigator.getGamepads()[0];
        const spare=structuredClone(primary);
        spare.index=2;
        const pads=[primary,null,spare];
        Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pads});
        const tick=()=>control(null,false);
        tick();
        spare.axes[0]=-.8;tick();tick();
        spare.axes[0]=0;tick();
        spare.axes[2]=.6;
        spare.buttons[4].pressed=true;tick();tick();
        const aimed=__app.pendingAbility;
        spare.buttons[4].pressed=false;tick();tick();
        walk(.8);walk(0);
        const first=orders();

        clearFight();
        spare.buttons[4].pressed=true;tick();
        const again=__app.pendingAbility;
        pads[2]=null;tick(); // disconnect mid-aim
        const cancelled=__app.pendingAbility==null;
        spare.buttons[4].pressed=false;pads[2]=spare;tick();
        control(4,true,.5);
        const primaryAim=__app.pendingAbility;
        // A different pad takes the same slot before another poll.
        pads[0]={...structuredClone(spare),index:0,id:'third'};tick();
        const replaced=__app.pendingAbility==null;
        pads[0]=primary;pads[2]=null;control(4,false);
        return {first,aimed,again,cancelled,primaryAim,replaced,after:orders()};
      });
      assert.equal(pair.aimed,0);
      assert.equal(pair.again,0);
      assert.equal(pair.primaryAim,0);
      assert.ok(pair.first.every(c=>c.p===0));
      assert.deepEqual(pair.first.map(c=>c.t),['hdir','hdir','cast','hdir','hdir']);
      assert.deepEqual(pair.first.filter(c=>c.t==='hdir').map(c=>c.x),[-1,0,1,0]);
      assert.equal(pair.cancelled,true);
      assert.equal(pair.replaced,true);
      assert.deepEqual(pair.after,[]);
      const cancel=await page.evaluate(()=>{
        clearFight();
        control(4,true,.5);control(1,true);control(1,false);control(4,false);
        control(4,true,.5);__app.paused=true;control(4,false);__app.paused=false;control(null,false);
        control(4,true,.5);navigator.getGamepads()[0].mapping='';control(4,false);
        return orders();
      });
      assert.deepEqual(cancel,[]);
      await page.keyboard.press('q');
      await page.evaluate(()=>control(null,false));
      assert.equal(await page.locator('#bigaction kbd').textContent(),'Q');
      await page.keyboard.press('Escape');
    }
    console.log(key,casts);
  }
  assert.equal(casts,63);
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await server.close();
}
