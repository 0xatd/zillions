// Browser metadata/filters, not a live or simulated multiplayer match.
import {startReviewServer} from './playability-static-server.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const s=await startReviewServer(),out=process.env.QA_OUTPUT||'/tmp/zillions-category-proof';await mkdir(out,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const p=await b.newPage();await p.goto(s.url+'/?assetBase=',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__app?.ui);await p.locator('#a-play').click();
 for(const [name,width,height] of [['laptop',1366,768],['phone',390,844]]){
  await p.setViewportSize({width,height});await p.locator('#cu-maps-view').click();
  await p.locator('[data-filter="campaign"]').click();assert.deepEqual(await p.locator('.custom-map-row small').allTextContents(),Array(5).fill('Campaign'));
  assert.equal(await p.locator('[data-filter="iron-rain"]').isVisible(),true);assert.equal(await p.locator('.custom-map-row').count(),5);
  await p.screenshot({path:out+'/campaign-'+name+'.png'});
  await p.locator('[data-filter="iron-rain"]').click();
  assert.deepEqual(await p.locator('.custom-map-row b').allTextContents(), ['Iron Rain — The Long Siege','Iron Rain — Battle or Ally']);
  await p.locator('.custom-map-row').first().click();
  assert.equal(await p.locator('#cu-join').isEnabled(),true);
  await p.locator('.custom-map-row').nth(1).click();
  assert.equal(await p.locator('#cu-join').isEnabled(),false);
  assert.equal(await p.locator('#cu-invite').isEnabled(),true);
  assert.equal(await p.locator('#cu-create').isEnabled(),true);
  await p.screenshot({path:out+'/iron-rain-'+name+'.png'});
  await p.evaluate(()=>{const a=__app;a.ui.cb.onCustomRefresh=()=>a.ui.showCustomBrowser({games:[{id:'local',status:'open',name:'Fixture',host_name:'QA',mode:'campaign',level:1,players:1,max_players:4}]});});await p.locator('#cu-rooms-view').click();
  assert.match(await p.locator('.custom-live-row').innerText(),/Greenfall Marches\nCampaign/);
 }console.log('Laptop and phone: five Campaign missions, Greenfall room labeled Campaign, both public Iron Rain rulesets listed with correct play/invite/host options.');
}finally{await b.close();await s.close();}
