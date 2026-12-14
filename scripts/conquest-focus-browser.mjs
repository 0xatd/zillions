// Exercise native focus changes and the real controller poll without a
// renderer. The contested post changes while its purchase button has focus.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--disable-gpu'] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route(server.url+'/focus',route=>route.fulfill({
    contentType:'text/html',body:'<main id="ui"></main>',
  }));
  await page.goto(server.url+'/focus');
  await page.evaluate(async () => {
    const { Game } = await import('/src/game.js');
    const { TerrainField } = await import('/src/terrain.js');
    const { levelById, CONQUEST_ID } = await import('/src/config.js');
    const { updateBanners } = await import('/src/conquest-hud.js');
    const { guidedStart } = await import('/src/guided-start.js');
    const level = levelById(CONQUEST_ID);
    const field = new TerrainField(level.seed,level.theme,level);
    const game = new Game(field,'casual',['sniper','aaron','sven','turtle'],null,
      level.id,'campaign',{ rngSeed:13800 });
    const calls = [];
    const ui = { root:document.querySelector('#ui'), _keyLabel:k=>k, overlayHidden:()=>true,
      cb:{ onStartCall(){}, onOutpost:(...args)=>calls.push(args),
        onPost(...args) { calls.push(args); ui.guide?.dismiss(); } } };
    const refresh = () => updateBanners(ui,game,0,true,true);
    refresh();
    const pads = [0,1].map(index=>({ index, mapping:'standard', axes:[0,0,0,0],
      buttons:Array.from({ length:16 },()=>({ pressed:false })) }));
    Object.defineProperty(navigator,'getGamepads',{ value:()=>pads });
    const poll = () => ui.banners.pollPad(true);
    poll();
    window.accept = () => {
      pads[1].buttons[0].pressed = true;
      poll(); poll();
      pads[1].buttons[0].pressed = false;
      poll();
      return calls.splice(0);
    };
    window.guide = () => { ui.guide = guidedStart({ ui,game }); };
    window.hold = contested => {
      for (const id of [1,2]) Object.assign(game.conquest.sites[id],
        { owner:0, guards:0, claimant:null, contested:id===1 && contested });
      refresh();
    };
    guide();
  });

  await page.focus('#guided-start .march');
  await page.keyboard.press('Tab');
  assert.ok(await page.locator('#guided-start .skip:focus').count());
  assert.deepEqual(await page.evaluate(()=>accept()),[]);
  assert.equal(await page.locator('#guided-start').count(),0);
  assert.deepEqual(await page.evaluate(()=>{ guide(); return accept(); }),[[2,false],[2,true]]);

  await page.evaluate(()=>hold(false));
  await page.click('#outposts');
  const menu = page.locator('#outpost-menu');
  assert.ok(await menu.locator('[data-site="1"][data-kind="camp"]:focus').count());
  await page.evaluate(()=>hold(true));
  assert.ok(await menu.locator('.close:focus').count());
  await page.keyboard.press('ArrowRight');
  assert.ok(await menu.locator('[data-site="2"][data-kind="camp"]:focus').count());
  await page.keyboard.press('o');
  assert.ok(await menu.isHidden());
  await page.evaluate(()=>hold(false));
  await page.click('#outposts');
  await page.evaluate(()=>hold(true));
  assert.deepEqual(await page.evaluate(()=>accept()),[]);
  assert.ok(await menu.isHidden(),'A after a contested purchase must close without buying another post');
  assert.deepEqual(errors,[]);
  console.log('Guided confirmation and contested Outposts focus passed.');
} finally {
  await browser.close();
  await server.close();
}
