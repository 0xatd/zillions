import assert from 'node:assert/strict';import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),idx=m.sites.findIndex(s=>s.referenceId==='P26');
const setup=()=>{const g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(idx);for(const p of g.plots.filter(p=>p.ruinSection||p.wingGun||p.wingOutpost))g._construct(p,true);g.zombies=[];return g;};
const result=[];for(const [name,entry] of [['Windbreak Bastion',[284,182]],['Launch Bastion',[298,175]],['Apron Bastion',[299,191]],['Runner Watch',[283,195]]]){
 const g=setup(),p=g.plots.find(p=>p.name===name),gun=g.buildings.find(b=>b.plotId===p.id),gate=g.plots.find(p2=>p2.name===p.serves);
 function clearance(){const q=[entry],S=new Set([String(entry)]);let closest=Infinity,at;for(let n=0;n<q.length;n++){const [x,z]=q[n],d=Math.hypot(Math.max(0,x-gun.cx,gun.cx-x-1),Math.max(0,z-gun.cz,gun.cz-z-1));if(d<closest){closest=d;at=[x,z];}for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const a=[x+dx,z+dz],k=String(a);if(S.has(k)||a[0]<1||a[1]<1||a[0]>=m.size-1||a[1]>=m.size-1||!m.isWalkable(...a)||g.occ[m.idx(...a)])continue;S.add(k);q.push(a);}}return {closest,at,exteriorTiles:q.length};}
 const sealed=clearance(),z=g._spawnZombie('walker',entry[0]+.5,entry[1]+.5,true,true);g.events=[];for(let n=0;n<125&&!g.events.some(e=>e.type==='shot'&&e.buildingId===gun.id);n++)g._updateTowers(1/30);
 const shot=g.events.find(e=>e.type==='shot'&&e.buildingId===gun.id);assert.ok(shot,name+' missed assigned approach');assert.ok(z.hp<z.maxHp);
 if(gate)for(const b of g.buildings.filter(b=>b.plotId===gate.id))g._destroyBuilding(b,true);const breached=clearance();result.push({name,role:p.serves,shotAt:[shot.tx,shot.tz],hpAfterVolley:z.hp,maxHp:z.maxHp,sealed,breached});console.error(JSON.stringify(result.at(-1)));if(p.wingGun){assert.ok(sealed.closest>2.1);assert.ok(breached.closest<2.1);}else assert.ok(sealed.closest<2.1);
}
// Actual plated siege units charge both approaches. No artificial damage is
// applied; the horde uses its ordinary target choice and blocked-cell attacks.
const charges=[];for(const [name,x,z] of [['Windbreak Bastion',284.76,182.47],['Launch Bastion',298.48,175.69],['Apron Bastion',299.48,191.12]]){
 const g=setup(),gun=g.buildings.find(b=>b.plotId===g.plots.find(p=>p.name===name).id),guards=g.buildings.filter(b=>g.plots.find(p=>p.id===b.plotId)?.ruinSection),mob=[];let tick=0,breach=null,firstHit=null;
 const old=g._damageBuilding.bind(g);g._damageBuilding=(b,d,s)=>{old(b,d,s);if(guards.includes(b)&&!b.alive&&breach===null)breach=tick;if(b===gun&&firstHit===null)firstHit=tick;};
 for(let n=0;n<22;n++)mob.push(g._spawnZombie('sieger',x+(n%3)*.12,z+((n/3)|0)*.065,true,true));
 for(;tick<5400&&firstHit===null;tick++){g._updateTowers(1/30);for(const w of mob)if(!w.dead){w.atkT-=1/30;g._updateSieger(w,1/30,1);}}
 const chargeHit=firstHit;
// Separate positive control: put one plated unit on the now-reachable inner
// apron; unlike an exterior attacker it must be able to damage the gun.
let controlAt=null;if(firstHit===null){const S=new Set(),Q=[[x|0,z|0]];S.add(String(Q[0]));for(let n=0;n<Q.length&&!controlAt;n++){
const [cx,cz]=Q[n],px=cx+.5,pz=cz+.5,hyp=b=>Math.hypot(b.cx-px,b.cz-pz);if(hyp(gun)<2.1&&g.buildings.every(b=>b===gun||hyp(b)>hyp(gun))){controlAt=[px,pz];break;}
for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const t=[cx+a,cz+b],k=String(t);if(S.has(k)||Math.abs(t[0]-x)>18||Math.abs(t[1]-z)>18||!m.isWalkable(...t)||g.occ[m.idx(...t)])continue;S.add(k);Q.push(t);}}
assert.ok(controlAt,'actual breach did not open an attack apron');const w=g._spawnZombie('sieger',...controlAt,true,true);w.atkT=0;g._updateSieger(w,1/30,1);}
charges.push({controlAt,chargeHit,controlSpawned:chargeHit===null,remaining:mob.filter(w=>!w.dead).length,last:[mob[0].x,mob[0].z],name,breach,firstHit,endTick:tick,gunHp:gun.hp});console.error(JSON.stringify(charges.at(-1)));assert.ok(breach!==null);assert.ok(firstHit!==null&&firstHit>breach,'bastion did not receive its first melee damage after breach');
}
console.log(JSON.stringify({geometryAndFire:result,charges},null,2));
