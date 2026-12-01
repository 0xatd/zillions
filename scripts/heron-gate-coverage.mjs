// Controlled completed-perimeter drill. Housing, troops and optional filter
// beds must not be mistaken for gun coverage of the outside gate mouth.
import assert from 'node:assert/strict';import {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById}from'../src/config.js';import{Game}from'../src/game.js';import{TerrainField}from'../src/terrain.js';enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
const out=[];for(const [name,near]of [['Sounding Gate',[203.47,130.95]],['Foam Gate',[234.35,131.52]],['Ferry Gate',[225.4,152.48]]]){
 const g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(m.sites.findIndex(s=>s.referenceId==='defended-river-fortress'));for(const p of g.plots)if(p.ruinSection||p.kind==='tower')g._construct(p,true);
 const door=g.plots.find(p=>p.name===name),wall=g.buildings.find(b=>b.plotId===door.id),guns=g.buildings.filter(b=>b.kind==='tower'&&Math.hypot(b.cx-near[0],b.cz-near[1])<=b.def.range);
 assert.equal(guns.length,2,name);const q=[[near[0]|0,near[1]|0]],k=(x,z)=>x+','+z,seen=new Set([k(...q[0])]);
 for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,K=k(X,Z);if(Math.abs(X-220)>45||Math.abs(Z-147)>45||seen.has(K)||!m.isWalkable(X,Z)||g.occ[m.idx(X,Z)])continue;q.push([X,Z]);seen.add(K);}}
 // Distance from tower center to closest point of any exterior cell (rather
 // than just its center); include Sieger's larger ordinary melee reach.
 const clearance=guns.map(b=>{let min=Infinity;for(const [x,z] of q){const dx=Math.max(x-b.cx,0,b.cx-(x+1)),dz=Math.max(z-b.cz,0,b.cz-(z+1));min=Math.min(min,Math.hypot(dx,dz));}assert.ok(min>b.size/2+1.1,b.cx+','+b.cz+' exposed at '+min);return {center:[b.cx,b.cz],range:b.def.range,exteriorDistance:min};});
 assert.ok(!seen.has('220,143'));const foes=Array.from({length:12},(_,i)=>g._spawnZombie('walker',near[0]+(i%2)*.25,near[1]+(i%3)*.11,true,true));let shots=new Set(),touch=false,firstBreach=null,firstGunHit=null;
 for(let n=0;n<900&&foes.some(z=>!z.dead);n++){g.events=[];g.update(1/30);const broken=g.plots.find(b=>b.ruinSection&&b.ruined);if(broken&&firstBreach===null)firstBreach={seconds:n/30,name:broken.name};for(const e of g.events){if(e.type==='shot'&&guns.some(b=>b.id===e.buildingId)&&n<60)shots.add(e.buildingId);
 if(e.type==='bhit'&&guns.some(b=>b.cx===e.x&&b.cz===e.z)){if(firstGunHit===null)firstGunHit=n/30;if(!firstBreach)touch=true;}}}
 assert.equal(shots.size,2,name+' two covering guns must fire into the mouth');assert.equal(touch,false);out.push({name,exteriorRelease:near,guns:clearance,distinctGunsFiringDuringOpeningTwoSeconds:shots.size,firstBreach,firstGunHit,exteriorMeleeReachedGunBeforeBreach:touch,gateHP:wall.hp,foesKilled:foes.filter(z=>z.dead).length});
}console.log(JSON.stringify(out,null,2));
