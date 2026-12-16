// Aim, cancel, invalid and valid quick casts, followed by a regular cast.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';
const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport:{width:1280,height:720}, reducedMotion:'reduce' });
  const errors = [];
  page.on('pageerror',error=>{errors.push(error);console.error(error);});
  await page.goto(server.url+'/?play=battles&quality=low&assetBase=',{waitUntil:'domcontentloaded'});
  await page.selectOption('#a-hero','sniper');
  await page.click('#a-conquest');
  await page.waitForFunction(()=>window.__app?.game?.conquest && !__app._startLock && !__app._loadingZoom);
  const waitSlot = slot => page.waitForFunction(slot => (__app.pendingAbility ?? null) === slot, slot);
  const ability = page.locator('#bigaction');
  const spells = () => page.evaluate(()=>__app.game.inputLog.filter(([,c])=>c.t==='cast' && !c.p).map(([,c])=>c));
  await ability.click();
  await waitSlot(0);
  await page.mouse.click(650,310,{button:'right'});
  await waitSlot(null);
  assert.equal((await spells()).length,0);
  await ability.click({button:'right'});
  await page.waitForSelector('#bigaction[data-quick]');
  assert.equal(await page.evaluate(()=>__app.pendingAbility ?? null),null);
  await page.keyboard.press('q');
  await waitSlot(null);
  assert.equal((await spells()).length,0,'a key over the HUD must not spend a charge');
  await page.mouse.move(710,350);
  await page.keyboard.press('q');
  await page.waitForFunction(()=>__app.game.hero.spells.charges[0].count === 2);
  assert.equal((await spells()).length,1);
  await waitSlot(null);
  await page.waitForFunction(()=>!__app.game.hero.abilCd);
  await ability.click();
  await waitSlot(0);
  await page.keyboard.press('Escape');
  await waitSlot(null);
  assert.equal((await spells()).length,1);
  await ability.click({button:'right'});
  await page.waitForSelector('#bigaction:not([data-quick])');
  await page.mouse.move(710,350);
  await page.keyboard.press('q');
  await waitSlot(0);
  await page.mouse.click(710,350);
  await waitSlot(null);
  assert.equal((await spells()).length,2);
  assert.deepEqual(errors,[]);
  console.log('Aimed, cancelled, blocked over the HUD, quick cast, reset and aimed again.');
} finally {
  await browser.close();
  await server.close();
}
