// Make a recording with two different seats on it. The guest's cast
// shortcuts must refer only to their own orders in the shared stream.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {CONQUEST_ID, levelById, SIM_DT} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
import {Game} from '../src/game.js';
import {buildShareReplay, replayShare} from '../src/share-replay.js';
import {startReviewServer} from './playability-static-server.mjs';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed,level.theme,level);
const seats = ['sniper','corvin','rowan','vesper'].map((k,i)=>({k,human:true,team:i>>1}));
const g = new Game(map,'normal',seats,null,level.id,'campaign',{rngSeed:77});
g.inputLog = [];
for (let step=0; step<920; step++) {
  const p = step===120 ? 0 : step===330 || step===810 ? 2 : null;
  if (p!==null) {
    const h = g.heroes[p];
    g.exec({t:'cast',p,slot:0,x:h.x+(p ? -6 : 6),z:h.z});
  }
  g.update(SIM_DT);
}
const replay = buildShareReplay(g);
assert.equal(replayShare(replay).status,'verified');
const server = await startReviewServer();
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const errors = [], models = [];
  page.setDefaultTimeout(75000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
    const {origin,pathname} = new URL(route.request().url());
    if (origin!==server.url) return route.abort();
    if (pathname==='/api/replay') return route.fulfill({json:{ok:true,replay}});
    if (pathname.endsWith('.glb')) models.push(pathname);
    return route.continue();
  });
  await page.goto(server.url+'/?quality=low&assetBase=&r=BriarfRd&seat=3');
  await page.waitForSelector('#watch-captain');
  await page.click('#replay-play');
  assert.equal(await page.isVisible('#pause-veil'),false);
  assert.equal(await page.evaluate(()=>__app.replay.paused),true);
  assert.match(await page.innerText('#watch-captain b'),/Rowan/);
  assert.equal(await page.locator('.watch-order').count(),1);
  assert.deepEqual(models, [], 'a Briarford replay needs no siege model downloads');
  const actors = await page.evaluate(() => __app.game.heroes.map(hero => {
    const model = __app.unitMeshes.get(hero.id)?.mesh.userData;
    return [hero.key, model?.heroArt, typeof model?.captainPose];
  }));
  assert.deepEqual(actors, seats.map(({k}) => [k, 'briarford', 'function']));
  for (const [w,h,t] of [[390,844,300],[568,320,780],[1280,720,300]]) {
    await page.setViewportSize({width:w,height:h});
    const button=page.locator('[data-spell="thorn_seed"].watch-order');
    assert.match(await button.getAttribute('title'),/2 orders/);
    await button.click();
    await page.waitForFunction(n=>!__app.replay.seeking && __app.replay.step>=n && __app.replay.speed===.5,t);
    assert.ok((await page.evaluate(()=>__app.replay.step))<t+50);
    await page.click('#replay-play');
    assert.ok(await page.evaluate(()=>__app.replay.paused && __app.replay.follow));
    assert.equal(await page.isVisible('#pause-veil'),false);
    assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#replaybar button')].every(b=>{
      const r=b.getBoundingClientRect();
      return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
        b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    })));
  }
  await page.locator('#replay-scrub').fill(String(replay.frames));
  await page.waitForFunction(()=>__app.replay.checked);
  assert.ok(await page.evaluate(()=>__app.replay.hashOk));
  assert.equal(await page.innerText('#replay-play'),'Replay');
  await page.click('#replay-play');
  await page.waitForFunction(()=>__app.replay.step>0 && __app.replay.step<100);
  await page.click('#replaybar [data-speed="8"]');
  await page.waitForFunction(()=>__app.replay.checked);
  assert.ok(await page.evaluate(()=>__app.replay.hashOk));

  // After verifying the original tape, stage a real channel spanning two
  // chunks of a paused seek. Only a beat crossed in playback should sound.
  const review = await page.evaluate(()=>{
    const app=__app, session=app.replay, audio=app._fieldMagic.audio;
    app._seekReplay(0);
    app.frame();
    const game=app.game, [fen,,rowan]=game.heroes;
    Object.assign(fen,{x:26,z:40,orderKind:'stop',level:4});
    Object.assign(rowan,{x:34,z:40,orderKind:'stop'});
    session.replay={...session.replay,log:[[229,{t:'cast',p:0,slot:2,id:rowan.id,x:rowan.x,z:rowan.z}]]};
    const beats=[];
    audio.play=(_bus,_listener,_source,_key,cue,opts)=>{
      if (opts?.spell==='assassinate') beats.push(cue);
    };

    // Include a delayed ring and put real instances in each shared pool.
    let disposed=0;
    const spawn=()=>{
      const {x,z}=app.focus;
      app._spawnAbilityRing(x,z,{delay:.15});
      const ring=app.abilityFx.at(-1).mesh;
      for (const part of [ring.geometry,ring.material]) part.addEventListener('dispose',()=>disposed++);
      app.burst(x,1,z);
      app._spawnProjectile({fx:x,fz:z,tx:x+2,tz:z});
      app.spawnCorpse({x,z});
      app._updateParticles(0);
      app._updateProjectiles(.01);
      app._updateCorpses(0);
      return ring;
    };
    const counts=()=>[app.abilityFx.length,app.pcount,app.points.geometry.drawRange.count,
      app.projectiles.length,app._projCore.count,app._projTrail.count,app.corpses.length,app.corpseMesh.count];
    const ring=spawn(), before=counts();
    app._seekReplay(270);
    app.frame();
    const delay=()=>fen.spells.effects.find(e=>e.key==='assassinate')?.delay;
    const from=delay();
    app.frame();
    const to=delay(), paused=beats.slice(), after=counts(), released=!ring.parent && disposed===2;

    // Resume into the next beat, then jump over a lethal hit.
    session.paused=app.paused=false;
    session.speed=1;
    app._advanceReplay(.4);
    app._updateCombatCues();
    session.paused=app.paused=true;
    rowan.hp=1;
    app._seekReplay(320);
    app.frame();
    const fall=app.unitMeshes.has(rowan.id), reused=audio===app._fieldMagic.audio;

    // Leave with active cues and selection markers still on the board.
    const second=spawn();
    app._paintSelectionRings([fen]);
    app._showOrderMarker(fen.x,fen.z,'move');
    app.castleScore.update(game);
    const objects=[second,app._selectionRings.get(fen.id).group,app._orderMarker,...app._combatCues];
    app._returnToBriarford();
    return {before,after,from,to,paused,beats,reused,dead:rowan.dead,fall,released,disposed,
      menu:counts(),attached:objects.filter(o=>o.parent).map(o=>o.type),
      retained:Object.keys(app).filter(k=>app[k]===game || app[k]?.game===game),magic:!!app._fieldMagic};
  });
  assert.ok(review.before.every(n=>n>0));
  assert.ok(review.from>1.06 && review.to<1.06 && review.to>.28);
  assert.deepEqual(review.paused,[]);
  assert.deepEqual(review.beats,['lock']);
  assert.ok(review.reused);
  assert.ok(review.dead && !review.fall);
  assert.ok([...review.after,...review.menu].every(n=>n===0));
  assert.ok(review.released);
  assert.equal(review.disposed,4);
  assert.deepEqual(review.attached,[]);
  assert.deepEqual(review.retained,[]);
  assert.equal(review.magic,false);
  assert.deepEqual(errors,[]);
  console.log('East replay, half-speed orders, final hashes, silent seeks, resumed sound and teardown passed.');
} finally {
  await browser.close();
  await server.close();
}
