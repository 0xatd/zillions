import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal',['scott'],null,l.id,'campaign');
const first=m.sites.find(s=>s.referenceId==='played-SW');Object.assign(g.heroes[0],{x:first.x+.5,z:first.z+.5});
const out=process.env.QA_OUTPUT;mkdirSync(out,{recursive:true});const srv=await startReviewServer(),b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [tag,width,height] of [['laptop',1280,800],['phone',390,844]]){
const p=await b.newPage({viewport:{width,height},hasTouch:tag==='phone'}); p.setDefaultTimeout(120000);
await p.addInitScript(()=>window.__castleThreeSeatPreview=true);await p.goto(srv.url);await p.waitForFunction(()=>window.__app?.ui);await p.evaluate(s=>__app.startGame('normal',null,null,s),g.snapshot());await p.waitForFunction(()=>__app.game?.phase==='found'&&!__app._loadingZoom);
await p.evaluate(()=>{const a=__app;a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();a._cameraPinned=true;});
const card=p.locator('#bigaction'),shots=[];for(const [i,name] of ['The Pearl Bell','The Last Grip'].entries()){
if(i)await p.evaluate(()=>{const g=__app.game,h=__app.myHero(),s=g.map.sites.find(s=>s.referenceId==='P13'),N=g.map.size,start=Math.floor(h.z)*N+Math.floor(h.x),end=s.z*N+s.x,q=[start],prev=new Map([[start,-1]]);
for(let i=0;i<q.length&&!prev.has(end);i++){const k=q[i],x=k%N,z=k/N|0;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz,n=b*N+a;if(!prev.has(n)&&g.map.inBounds(a,b)&&g.map.isWalkable(a,b)){prev.set(n,k);q.push(n);}}}
if(!prev.has(end))throw Error('unreachable');const path=[];for(let k=end;k!==start;k=prev.get(k))path.unshift(k);
for(const k of path){const x=k%N+.5,z=(k/N|0)+.5;for(let j=0;j<60;j++){const dx=x-h.x,dz=z-h.z,d=Math.hypot(dx,dz);if(d<.17)break;g.exec({t:'hdir',p:0,x:dx/d,z:dz/d});g.update(1/30);}}
g.exec({t:'hdir',p:0,x:0,z:0});if(Math.hypot(h.x-s.x,h.z-s.z)>3)throw Error('walk failed '+h.x+','+h.z);});
await p.waitForFunction(n=>document.querySelector('#bigaction')?.textContent.startsWith('Claim '+n),name);
const rect=await card.boundingBox();assert.ok(rect&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+1);shots.push({name,rect,copy:await card.innerText()});
await p.screenshot({path:out+'/'+tag+'-'+i+'.jpg',quality:82});}
// Delayed press from the first ruin must never claim its neighbour.
await p.evaluate(()=>__app._tryFound(__app.map.sites.findIndex(s=>s.referenceId==='played-SW')));
assert.equal(await p.evaluate(()=>__app.game.phase),'found');
if(tag==='phone')await card.tap();else await card.click();await p.waitForFunction(()=>__app.game.phase==='live');assert.equal(await p.evaluate(()=>__app.map.sites[__app.game.site].referenceId),'P13');await p.screenshot({path:out+'/'+tag+'-claimed.jpg',quality:82});writeFileSync(out+'/'+tag+'.json',JSON.stringify(shots,null,2));await p.close();console.log(tag+' passed');}
}finally{await b.close();await srv.close();}
