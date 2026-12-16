import {startReviewServer} from './playability-static-server.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const out=process.env.QA_OUTPUT||'/tmp/zillions-custom-navigation';mkdirSync(out,{recursive:true});
const server=await startReviewServer();
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 for(const [name,width,height] of [['laptop',1366,768],['phone',390,844],['landscape',844,390]]) {
  if(process.env.QA_VIEWPORT&&process.env.QA_VIEWPORT!==name)continue;
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(server.url);await page.waitForFunction(()=>window.__app?.ui);
  const badge = page.locator('#players-online');
  const verifySocialEntry = async (label) => {
    assert.equal(await badge.innerText(), label);
    const [count, friends] = await Promise.all([badge.boundingBox(), page.locator('#social-toggle').boundingBox()]);
    assert.ok(count && friends && count.x >= 0 && friends.x + friends.width <= width, 'presence and Friends fit the viewport');
    assert.ok(count.x + count.width <= friends.x && friends.x - count.x - count.width <= 10, 'presence stays beside Friends');
    assert.ok(Math.abs(count.y + count.height / 2 - friends.y - friends.height / 2) <= 2, 'presence and Friends share a row');
  };
  await verifySocialEntry('Online —');
  const overworld = page.locator('#a-world');
  assert.equal(await overworld.isDisabled(), true);
  assert.equal(await overworld.locator('span').textContent(), 'Overworld');
  assert.equal(await overworld.locator('small').textContent(), 'Coming soon');
  assert.ok(await overworld.isHidden());
  await page.click('#a-battles');
  for (const selector of ['#a-conquest', '#a-daily', '#a-play']) {
    assert.ok(await page.locator(selector).isVisible(), selector + ' reachable on the title');
  }
  await page.locator('#a-play').click();
  assert.deepEqual((await page.locator('.custom-map-row b').allTextContents()).slice(0, 3),
    ['Greenfall Marches', 'Rotmire', 'Cinder Wastes']);
  if (name === 'phone') {
    const [listPosition, detailPosition] = await Promise.all([
      page.locator('.custom-list-panel').boundingBox(), page.locator('#cu-detail').boundingBox(),
    ]);
    assert.ok(listPosition.height > 90 && listPosition.y < detailPosition.y);
  }
  assert.equal(await page.locator('.custom-map-row.selected b').innerText(),'Greenfall Marches');
  assert.equal(await page.locator('#cu-hero-name').innerText(), 'Rykus', 'fresh Custom Games starts with Rykus');
  assert.equal(await page.locator('#play-heroes').isVisible(),false);
  assert.equal(await page.locator('#cu-social-area #social-toggle').count(),1);
  await verifySocialEntry('Online —');
  assert.equal(await page.locator('#cu-create').innerText(),'Host game');
  assert.ok(!await page.locator('#cu-join-live').isVisible());
  assert.equal(await page.locator('#cu-note').innerText(),'');
  const solo = await page.locator('#cu-join').boundingBox();
  assert.ok(solo && solo.y+solo.height <= height,'solo shortcut must be above the fold');
  const rowCanvas = page.locator('.custom-map-row').first().locator('canvas');
  await page.waitForFunction(() => {
    const canvas = document.querySelector('.custom-map-row canvas');
    return canvas?.getContext('2d').getImageData(0, 0, 1, 1).data[3] === 255;
  });
  const freshThumbnail = await rowCanvas.evaluate(canvas => canvas.toDataURL());
  await page.screenshot({path:`${out}/default-${name}.png`});
  await page.locator('#cu-search').fill('no such map xyz');
  assert.equal(await page.locator('.custom-map-row').count(),0);
  assert.equal(await page.locator('#cu-join').isDisabled(),true,'hidden map must not remain playable');
  assert.equal(await page.locator('#cu-create').isDisabled(),true,'hidden map must not remain hostable');
  await page.screenshot({path:`${out}/empty-${name}.png`});
  await page.locator('#cu-search').fill('');await page.locator('.custom-map-row').first().click();
  await page.waitForFunction(expected => document.querySelector('.custom-map-row canvas')?.toDataURL() === expected, freshThumbnail);
  assert.match(await page.locator('#cu-detail .scripted-opponent').innerText(), /Hive Forces/);
  const selected=await page.locator('.custom-map-row.selected b').textContent();
  await page.screenshot({path:`${out}/maps-${name}.png`});
  if(name==='laptop') await page.evaluate(async()=>{const {makeMmoCharacter,addMmoCharacter}=await import('/src/mmo-characters.js');addMmoCharacter(__app.profile,makeMmoCharacter('Persistent fixture','vanguard'));});
  const rosterBefore=await page.evaluate(()=>JSON.stringify(__app.profile.mmoCharacters));
  await page.locator('#cu-pick-hero summary').click();
  assert.ok(await page.locator('#play-heroes .herocard:visible').count()>1,'custom games must offer hero choice even with a persistent character');
  await page.locator('#play-heroes .herocard[data-key="alexander"]').click();
  assert.equal(await page.evaluate(()=>__app.ui.selectedHero),'alexander');
  const rosterAfter=await page.evaluate(()=>JSON.stringify(__app.profile.mmoCharacters));
  const identity=raw=>JSON.parse(raw).map(({id,name,classKey,proxyHero,equipment,items,lattice})=>({id,name,classKey,proxyHero,equipment,items,lattice}));
  assert.deepEqual(identity(rosterAfter),identity(rosterBefore),'custom hero selection must preserve the world roster');
  assert.equal(JSON.parse(rosterAfter).length,JSON.parse(rosterBefore).length);
  assert.equal(await page.locator('#cu-join').isEnabled(),true);
  assert.equal(await page.locator('#cu-create').isEnabled(),true);
  await page.screenshot({path:`${out}/setup-${name}.png`});
  await page.locator('#cu-pick-hero summary').click();
  await page.locator('#cu-back').click();await page.locator('#a-play').waitFor({state:'visible'});
  await page.locator('#a-play').click();await page.locator('#cu-join').waitFor({state:'visible'});
  assert.equal(await page.locator('.custom-map-row.selected b').textContent(),selected,'Back preserves map');
  assert.equal(await page.locator('#cu-hero-name').innerText(), 'Alexander Thomas', 'Back preserves the deliberate hero pick');
  assert.equal(await page.locator('#screen-character-create').isVisible(),false);
  assert.equal(await page.locator('#cu-settings').innerText(),'Settings');
  // Browser-only room fixtures: this proves refresh/filter selection behavior,
  // not authenticated joining or server authorization.
  {
   await page.locator('#cu-rooms-view').click();await page.waitForFunction(()=>!__app._customRefreshPending);
   assert.match(await page.locator('#cu-note').innerText(),/unavailable/);
   await page.screenshot({path:`${out}/offline-${name}.png`});
   await page.evaluate(()=>{
    __app.ui.setPlayersOnline(7);
    __app.ui.showCustomBrowser({games:[{id:'qa-room',name:'Navigation fixture',host_name:'qa',status:'open',level:1,mode:'campaign',protocol_compatible:true}]});
   });
   await page.locator('.custom-live-row').click();assert.ok(await page.locator('.custom-live-row > span:nth-child(2)').isVisible());
   assert.match(await page.locator('.custom-live-row').innerText(),/1\/4/);
   await verifySocialEntry('7 online');
   assert.ok(!await page.locator('#cu-create').isVisible() && !await page.locator('#cu-join').isVisible());
   await page.screenshot({path:`${out}/rooms-${name}.png`});assert.equal(await page.locator('#cu-join-live').isEnabled(),true);
   await page.evaluate(()=>__app.ui.showCustomBrowser({games:[{id:'qa-room',name:'Updated fixture',host_name:'qa',status:'open',level:1,mode:'campaign',protocol_compatible:false}]}));
   assert.equal(await page.locator('#cu-join-live').isDisabled(),true,'refresh must apply new room compatibility');
   assert.equal(await page.locator('#cu-detail h2').textContent(),'Updated fixture');
   for(const [status,players,label] of [['open',4,'Full'],['starting',2,'Starting'],['in_game',2,'In progress']]){
    await page.evaluate(([status,players])=>__app.ui.showCustomBrowser({games:[{id:'qa-room',name:'Practice',host_name:'qa',status,players,max_players:4,protocol_compatible:true}]}),[status,players]);
    assert.equal(await page.locator('.custom-live-row .custom-status').innerText(),label);
    assert.ok(await page.locator('#cu-join-live').isDisabled());
   }
   await page.evaluate(()=>__app.ui.showCustomBrowser({games:[],loading:true}));
   assert.match(await page.locator('#cu-note').innerText(),/Looking/);
   await page.screenshot({path:`${out}/loading-${name}.png`});
   await page.evaluate(()=>__app.ui.showCustomBrowser({games:[],signInRequired:true,offline:true}));
   assert.match(await page.locator('#cu-note').innerText(),/Sign in/);
   assert.ok(await page.locator('#cu-sign-in').isVisible());
   await page.evaluate(()=>__app.ui.showCustomBrowser({games:[]}));
   assert.equal(await page.locator('#cu-join-live').isDisabled(),true,'removed room must not stay joinable');
   assert.equal(await page.locator('.custom-live-row').count(),0);
   await page.screenshot({path:`${out}/rooms-empty-${name}.png`});
   await page.locator('#cu-maps-view').click();
   await verifySocialEntry('7 online');
   await page.locator('#cu-back').click();
   await verifySocialEntry('7 online');
   await page.evaluate(()=>__app.ui.setPlayersOnline(null));
   await verifySocialEntry('Online —');
   await page.locator('#a-play').click();
   if(name==='laptop') {
    await page.locator('.custom-map-row').filter({ hasText: 'Cinder Wastes' }).click();
    assert.equal(await page.evaluate(()=>localStorage.getItem('zillions:last-custom-map')),null);
    await page.locator('#cu-join').click();
    await page.waitForFunction(()=>localStorage.getItem('zillions:last-custom-map')==='campaign-3',null,{timeout:120000});
    await page.reload();await page.locator('#a-play').click();
    assert.equal(await page.locator('.custom-map-row.selected b').textContent(),'Cinder Wastes');
    assert.equal(await page.locator('#cu-hero-name').innerText(), 'Alexander Thomas', 'reload preserves the deliberate hero pick with a world roster');
   }
  }
  assert.deepEqual(errors,[]);console.log(`${name}: search, selection, hero choice, Back, title return passed`);
  await page.close();
 }
}finally{await browser.close();await server.close();}
