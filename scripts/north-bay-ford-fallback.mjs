// Identical authored pressure, two choices with the same tower and repair budget.
import {CUSTOM_LEVELS,enableLocalCastleTrial,CASTLE_FLAGSHIP_ID} from '../src/config.js';
import {Game} from '../src/game.js';import {TerrainField} from '../src/terrain.js';
import assert from 'node:assert/strict';
enableLocalCastleTrial();const l=CUSTOM_LEVELS.find(l=>l.id===CASTLE_FLAGSHIP_ID);
const enemy=process.argv.includes('--heavy')?'brute':'walker';
for(const mode of ['ford','fallback']){
 const m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
 const g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(m.sites.findIndex(s=>s.referenceId==='P01'));
 const gate=g.plots.find(p=>p.coastalLock&&p.arch.length),guns=g.plots.filter(p=>p.kind==='tower'&&!p.coastalSalvage).sort((a,b)=>b.cz-a.cz);
 const gun=mode==='ford'?guns[0]:guns.at(-1),h=g.heroes[0];let found=false;
 for(let dz=-2;dz<4&&!found;dz++)for(let dx=-2;dx<4&&!found;dx++){const X=gun.x+dx+.5,Z=gun.z+dz+.5;if(!g._safeTile(X,Z))continue;h.x=X;h.z=Z;found=g.buildTargetFor(h)?.plot.id===gun.id;}
 assert.ok(found);g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});for(let j=0;j<300&&!gun.tier;j++)g.update(1/30);assert.equal(gun.tier,1);
 const wall=g.plots.find(p=>p.coastalLock&&p.wallWalk.length);h.x=wall.cx;h.z=wall.cz-1;g.exec({t:'restoreRuin',id:wall.id,p:0});assert.equal(wall.tier,1);
 h.x=g.hq.cx;h.z=g.hq.cz+3;g.setStance('defend');g._updateFlow(0);
 let attackers=[],closest=Infinity,breaches=new Set(),shots=0,firstShot=null;
 for(let i=0;i<30*75;i++){
 if(i%18===0&&attackers.length<16)attackers.push(g._spawnZombie(enemy,gate.cx+(attackers.length%2)*.25,gate.cz+4,true,true));
 g.events=[];g.update(1/30);for(const e of g.events)if(e.type==='shot'&&e.buildingId===g.buildings.find(b=>b.plotId===gun.id)?.id){shots++;firstShot??=i/30;}
 for(const z of attackers)if(!z.dead){closest=Math.min(closest,Math.hypot(z.x-g.hq.cx,z.z-g.hq.cz));if(z.z<gate.cz-1)breaches.add(z.id);}
 }
 console.log(JSON.stringify({mode,gun:[gun.cx,gun.cz],spent:g.stats.spent,fixture:'16 '+enemy+' placed four tiles seaward, 75s',kills:attackers.filter(z=>z.dead).length,crossed:breaches.size,closestKeepDistance:closest,gunShots:shots,firstGunShot:firstShot,keepHP:g.hq.hp}));
}
