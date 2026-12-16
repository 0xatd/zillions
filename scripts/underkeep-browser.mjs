// Private room, real WebRTC, two tabs. No real account, public service,
// application backdoor or special game rules are needed to run this test.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';

const server=await startReviewServer();
const out=process.env.QA_OUTPUT;
if(out) await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox',...(process.env.CI ? ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] : ['--use-angle=gl','--ignore-gpu-blocklist']),
    '--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const errors=[];
const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:process.env.CI ? .65 : 1,reducedMotion:'reduce'});
const shot=async(p,id)=>{
  if(!out || p.isClosed()) return;
  await p.bringToFront();
  await p.screenshot({timeout:12000,path:out+'/'+id+'.jpg',quality:92});
};
const click=(p,a)=>p.locator('[data-act="'+a+'"]:visible').first().click();
const fight=async p=>{
  await p.waitForSelector('.uk-hud');
  await p.waitForSelector('#countdown',{state:'hidden'});
};
const find=async(p,selector,pattern)=>{
  await p.waitForFunction(([sel,re])=>new RegExp(re).test(document.querySelector(sel)?.innerText||''),[selector,pattern]);
};
const pages=[];
async function tab() {
  const p=await context.newPage();
  pages.push(p);
  if(process.env.CI) {
    // Exercise the small GPU budget path when WebGL runs on a CPU.
    const cdp=await context.newCDPSession(p);
    await cdp.send('Emulation.setHardwareConcurrencyOverride',{hardwareConcurrency:4});
  }
  p.setDefaultTimeout(process.env.CI ? 120000 : 60000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  await p.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!==server.url) return route.abort();
    if(u.pathname==='/api/auth-config') return route.fulfill({json:{enabled:false}});
    return route.continue();
  });
  return p;
}
try {
  const h=await tab();
  await h.goto(server.url+'/?assetBase=');
  await h.click('#a-dungeon');
  await h.waitForSelector('.roster');
  assert.equal(await h.locator('.pick').count(),6);
  await h.waitForTimeout(450);
  await shot(h,'hall');
  await click(h,'guide');await h.keyboard.press('Escape');
  await click(h,'invite');
  const url=h.url();
  assert.match(url,/underkeep\.html\?room=[a-f0-9]{24}/);
  const g=await tab();
  await g.goto(url);
  await find(g,'.slot.me','You');
  console.log('Two players admitted.');
  await g.click('[data-seat="2"]');
  await g.click('[data-key="lina"]');
  await find(h,'.team-1','Mira');
  await click(g,'ready');
  await h.waitForSelector('[data-act=start]:enabled');
  await shot(h,'draft');
  await click(h,'start');
  await Promise.all([fight(h),fight(g)]);
  console.log('Both screens entered the match.');
  await g.keyboard.press('b');await g.click('[data-choose="tonic"]');await g.click('[data-trade]');
  await g.waitForSelector('[data-slot="0"]');
  await g.keyboard.press('Escape');
  for (const [p,x,z] of [[h,22,16],[g,58,48]]) {
    const m=await p.locator('.rc-map').boundingBox();
    await p.keyboard.press('a');
    await p.mouse.click(m.x+m.width*x/80,m.y+m.height*z/64);
  }
  await g.waitForTimeout(3200);
  await shot(h,'host');await shot(g,'guest');
  await g.reload();
  await fight(g);
  await g.waitForSelector('[data-slot="0"]');
  assert.match(await g.getAttribute('[data-slot="0"]','aria-label'),/tonic/i);
  assert.match(await g.innerText('.rc-name'),/Mira/);
  console.log('Rejoining preserves seat, team, hero and purchase.');
  // Do not confuse a still-visible pre-disconnect HUD with a restored seat.
  const prior=await g.locator('.uk-hud').elementHandle();
  await h.reload();
  await prior.waitForElementState('hidden');
  await fight(h);
  await fight(g);
  await find(g,'.rc-name','Mira');
  await g.waitForSelector('[data-slot="0"]');
  await g.keyboard.press('c');
  await h.keyboard.press('c');
  await Promise.all([find(h,'.uk-roster','Mira'),find(g,'.uk-roster','Fen')]);
  await h.waitForFunction(()=>document.querySelector('.uk-them')?.innerText.includes('Mira') &&
    !document.querySelector('.uk-them').innerText.includes('Mira · Bot'));
  await shot(h,'restored');await shot(g,'opponents');
  console.log('Host restoration and player return passed.');
  await g.keyboard.press('Escape');await g.click('.rc-pause');
  await click(g,'leave');await click(g,'confirm');
  await g.waitForSelector('.roster');
  assert.ok(!g.url().includes('room='));
  await find(h,'.uk-them','Mira · Bot');
  await h.keyboard.press('Escape');await h.click('.rc-pause');
  await click(h,'leave');await click(h,'confirm');
  await h.waitForSelector('.roster');
  assert.deepEqual(errors,[]);
  console.log('Independent exits and title recovery passed.');
} catch(e){
  console.error(e);
  for(const [i,p] of pages.entries()) {
    console.log('Tab',i,(await p.innerText('body')).slice(-450));
    await shot(p,'fail-'+i).catch(()=>{});
  }
  throw e;
}finally{await browser.close();await server.close();}
