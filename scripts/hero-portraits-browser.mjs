// Compare the real HUD crop against the source dimensions at the smallest
// and largest breakpoints. A more specific desktop rule must never use the
// old four-row scale on the second, two-row painting.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const errors=[];
try {
  const out=process.env.QA_OUTPUT;
  if (out) await mkdir(out,{recursive:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}, reducedMotion:'reduce'});
  page.setDefaultTimeout(60000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(server.url+'/?play=battles&assetBase=&quality=low',{waitUntil:'domcontentloaded'});
  await page.selectOption('#a-hero','corvin');
  await page.click('#a-conquest');
  await page.waitForFunction(()=>window.__app?.game?.conquest&&!__app._startLock
    && !__app._loadingZoom&&!__app._preparingBattlefield);
  const keys=await page.evaluate(async()=>{
    __app.renderer.setAnimationLoop(null);
    window.face=document.querySelector('#a-face .hud-portrait-static');
    window.dress=(await import('/src/briarford.js')).paintCaptain;
    return Object.keys((await import('/src/config.js')).HEROES);
  });
  assert.equal(keys.length,20);
  const face = page.locator('#a-face');
  assert.equal(await face.locator('[data-atlas=wilds]').count(),1);
  const sizes=[[1440,900],[1366,768],[1024,720],[800,600],[640,360],[390,844],[320,568]];
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(w=>innerWidth===w,width);
    const stats=await page.evaluate(keys=>{
      return keys.map(key=>{
        dress(face,key);
        const {backgroundImage,backgroundSize,visibility}=getComputedStyle(face);
        const rect=face.getBoundingClientRect(),frame=face.parentNode.getBoundingClientRect();
        return {key,atlas:face.dataset.atlas,size:backgroundSize,rect:[rect.width,rect.height],
          frame:[frame.width,frame.height],image:backgroundImage,visibility};
      });
    },keys);
    const margin = 10;
    for (const {key,atlas,size,rect,frame,image,visibility} of stats) {
      const context=width+' '+key;
      assert.equal(size,atlas==='wilds'?'300% 200%':'400% 400%',context);
      assert.ok(image.includes('briarford-'+atlas+'.webp'),context);
      assert.equal(visibility,'visible',context);
      assert.ok(rect[0]>25 && rect[1]>25 && rect[0]+margin>=frame[0] && rect[1]+margin>=frame[1],context);
      assert.ok(rect[0]/rect[1]>.935 && rect[0]/rect[1]<1.12,context+' '+rect.join('x'));
    }
    if (out && (width===1440 || width===390)) {
      for (const key of keys) {
        await page.evaluate(key=>dress(face,key),key);
        await face.screenshot({path:out+'/'+width+'-'+key+'.png'});
      }
    }
    console.log(width,stats[0].rect,stats[0].frame);
  }
  assert.deepEqual(errors,[]);
  console.log('Checked '+sizes.length*keys.length+' painted HUD crops.');
} finally {
  await browser.close();
  await server.close();
}
