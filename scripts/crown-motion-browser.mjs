// CHROME_PATH=/usr/bin/chromium node scripts/crown-motion-browser.mjs
// The reduced-motion campaign suite can't catch frozen video, a missing
// projector or a decoder that keeps playing after the player leaves.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server=await startReviewServer();
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:process.env.CI ? ['--use-angle=swiftshader','--enable-unsafe-swiftshader']
    : ['--no-sandbox','--ignore-gpu-blocklist','--use-angle=gl']});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{
    if(/Shader Error|Scene unavailable|Dialogue unavailable|Using story illustrations|soundtrack unavailable/.test(m.text()))errors.push(m.text());
  });
  await page.addInitScript(()=>{
    const start=AudioBufferSourceNode.prototype.start;
    window.sources=[];
    AudioBufferSourceNode.prototype.start=function(...args){
      window.sources.push({seconds:this.buffer.duration,ctx:this.context});
      return start.apply(this,args);
    };
  });
  await page.goto(server.url+'/crown.html');
  await page.waitForSelector('#challenge');
  const show=async names=>{
    await page.evaluate(async ids=>{
      const {watch,scenes}=await import('./src/crown/film.js');
      const j={companion:'turtle',route:['gate','cells','crypt','sluice','bridge','warden']};
      const [film]=scenes(j,['dawn']);
      film.shots=ids.map(id=>film.shots.find(s=>s.id===id));
      const start=document.createElement('button');
      start.id='screening';
      start.onclick=()=>{start.remove();watch(j,[film]);};
      document.body.prepend(start);
    },names);
    await page.focus('#screening');
    await page.keyboard.press('Enter');
  };
  const ready=mode=>page.waitForFunction(m=>document.querySelector('.story-film canvas:not([aria-busy])')?.dataset.mode===m,mode);
  const snap=async name=>{
    if(process.env.QA_OUTPUT)await page.screenshot({path:process.env.QA_OUTPUT+'/'+name+'.jpg',quality:94});
  };
  const pixels=()=>page.locator('.story-film canvas').evaluate(c=>c.toDataURL('image/jpeg',.45));
  const moving=async mode=>{
    await ready(mode);
    const a=await pixels();
    await page.waitForTimeout(340);
    assert.notEqual(a,await pixels(),mode+' must advance');
  };
  await show(['reunion','hunt','boat','beach']);
  await moving('stage');
  await page.click('.pause');
  await snap('live');
  await page.click('.next-line');
  await ready('movie');
  await page.click('.pause');
  await moving('movie');
  await page.click('.pause');
  await page.waitForFunction(()=>window.sources.at(-1)?.ctx.state==='suspended');
  await snap('hunt');
  const a=await pixels();
  await page.waitForTimeout(260);
  assert.equal(a===await pixels(),true,'pause freezes the displayed frame');
  await page.click('.next-line');
  await ready('movie');
  assert.match(await page.textContent('.dialogue'),/eight names/);
  await page.click('.pause');
  await moving('movie');
  await page.waitForTimeout(1040);
  await snap('rill');
  const music=await page.evaluate(()=>window.sources.filter(s=>s.seconds>33).length);
  assert.ok(music>=4,'both music and weather follow both cuts');
  await page.click('.next-line');
  await moving('stage');
  await snap('beach');
  await page.click('.cut');
  await page.waitForFunction(()=>window.sources.at(-1).ctx.state==='closed');
  // Cancel while metadata is pending, then try a failed decode with the
  // same player controls. The animated deck must still tell the story.
  const url='**/motion/boat.mp4';
  let release;
  const hold=new Promise(resolve=>{release=resolve;});
  await page.route(url,async route=>{await hold;await route.abort();});
  await show(['boat']);
  await page.waitForSelector('.story-film canvas[aria-busy]');
  await page.click('.cut');
  release();
  assert.equal(await page.locator('.story-film').count(),0);
  await show(['boat']);
  await moving('stage');
  await snap('fallback');
  await page.click('.cut');
  await page.emulateMedia({reducedMotion:'reduce'});
  await show(['boat']);
  await ready('illustration');
  const frame=await pixels();
  await page.waitForTimeout(300);
  assert.equal(frame===await pixels(),true);
  await page.click('.animate');
  await moving('stage');
  await page.click('.cut');
  assert.deepEqual(errors,[]);
  console.log('Live stage, movie, pause, next, layered sound, disposal, missing clip and reduced motion passed');
}finally{
  await browser.close();
  await server.close();
}
