// CHROME_PATH=/usr/bin/chromium node scripts/hero-films-browser.mjs
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { startReviewServer } from './playability-static-server.mjs';
import { films } from '../src/hero-films.js';

const s=await startReviewServer();
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[], requests=[];
try {
  const p=await b.newPage({viewport:{width:1366,height:768},hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(70000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if (r.url().includes('/heroes/field/')) requests.push(r.url());});
  await p.goto((process.env.PLAY_URL || s.url)+'/?play=battles&quality=low&assetBase=',{waitUntil:'domcontentloaded'});
  await p.click('#a-explore');
  const watch=p.locator('#hall-watch'), film=p.locator('#hall-film'), video=film.locator('video');
  const select=key=>p.locator('#hall-roster [data-hero="'+key+'"]').click();
  const snap=async name=>{
    if(process.env.QA_OUTPUT) await p.screenshot({path:process.env.QA_OUTPUT+'/'+name+'.jpg',quality:94});
  };
  const keys=Object.keys(films);
  await select(keys[0]);
  assert.deepEqual(requests,[]);
  const visible=async control=>control.evaluate(el=>{
    const r=el.getBoundingClientRect(),at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return el.contains(at);
  });
  const sizes=[[1366,768],[390,844],[844,390],[320,568],[568,320],[768,1024],[1280,720]];
  for(const [i,key] of keys.entries()){
    const [width,height]=sizes[i%sizes.length];
    await p.setViewportSize({width,height});
    await select(key);
    await watch.scrollIntoViewIfNeeded();
    assert.ok(await visible(watch),key+' watch');
    if(i===1)await snap('watch');
    if(i===2 && await p.locator('#hall-audio').isVisible())await p.click('#hall-audio');
    const sound=(await p.getAttribute('#hall-audio','aria-pressed'))==='true';
    if (i===2 && sound) {
      // Open the film on the same turn as a spell sound. The Hall must
      // release its voice and the film must use the player's volume.
      assert.ok(await p.evaluate(() => {
        __app.audio.setVolume(.32);
        const proto = AudioBufferSourceNode.prototype, stop = proto.stop;
        let silenced = false;
        proto.stop = function(...args) { silenced=true; return stop.apply(this,args); };
        try {
          document.querySelector('#hall-spells button').click();
          document.querySelector('#hall-watch').click();
          return silenced;
        } finally { proto.stop = stop; }
      }), 'existing model preview stopped');
    } else await watch.tap();
    await p.waitForFunction(()=>{
      const v=document.querySelector('#hall-film video');
      return v.error || (!v.paused && v.currentTime>.09 && v.readyState>=2);
    },null,{timeout:12000});
    assert.deepEqual(await video.evaluate(v=>[v.error?.message||'',v.videoWidth,v.videoHeight,v.muted,v.playbackRate]),['',896,504,!sound,1],key);
    if (i===2 && sound) assert.equal(await video.evaluate(v=>v.volume),.32);
    assert.equal(await film.locator('#film-action').innerText(),films[key]);
    assert.ok(await visible(film.locator('#film-slow')),key+' speed');
    await film.locator('#film-slow').tap();
    assert.equal(await video.evaluate(v=>v.playbackRate),.5);
    if(i<7)await snap(key);
    assert.ok(requests.some(r=>r.endsWith('/'+key+'.mp4')));
    if(i%2===0)await p.keyboard.press('Escape');
    else await film.locator('#film-close').tap();
    await p.waitForFunction(()=>!document.querySelector('#hall-film[open]')&&!document.querySelector('#hall-film video').hasAttribute('src'));
    assert.ok(await p.isVisible('#hero-hall[open]'));
    assert.equal(await p.getAttribute('#hall-roster [aria-pressed=true]','data-hero'),key);
    console.log(key,width,height,sound?'sound on':'muted','normal and half speed passed');
  }
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('dialog[open]').count(),0);
  assert.deepEqual(errors,[]);
} finally {
  await b.close();
  await s.close();
}
