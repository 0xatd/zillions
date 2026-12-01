// Normal catalog launch, no preview globals or injected game state. Allows
// slow shader preparation in software-rendered/headless review environments.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
const out=process.env.QA_OUTPUT || '/tmp/zillions-public-iron-rain';
await mkdir(out,{recursive:true});
const server=await startReviewServer();
const b=await chromium.launch({executablePath:process.env.CHROME_PATH || undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1366,height:768}}), errors=[];
 p.on('pageerror',error=>errors.push(error.message));
 await p.goto(server.url+'/?assetBase=');
 await p.locator('#a-play').click();
 await p.locator('#cu-search').fill('custom castle defense');
 await p.getByRole('button',{name:/The Long Siege/}).click();
 await p.locator('#cu-join').click({noWaitAfter:true,timeout:180000});
 await p.waitForFunction(()=>window.__app?.game?.levelId===1000003&&!window.__app._loadingZoom&&window.__app.game.steps>0,null,{timeout:180000});
 const result=await p.evaluate(()=>({level:__app.game.level.name,sites:__app.game.map.sites.length,nests:__app.game.nests.filter(n=>!n.offMap).length,steps:__app.game.steps}));
 assert.equal(result.sites,33); assert.equal(result.nests,12); assert.deepEqual(errors,[]);
 await p.screenshot({path:out+'/ordinary-solo.png',timeout:60000});
 console.log(result);
}finally{await b.close();await server.close();}
