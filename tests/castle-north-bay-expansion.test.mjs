import test from 'node:test';import assert from 'node:assert/strict';
import {CUSTOM_LEVELS,enableLocalCastleTrial,CASTLE_FLAGSHIP_ID} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
import {coastPoint} from '../src/castle-coastal-ruins.js';
enableLocalCastleTrial();const level=CUSTOM_LEVELS.find(l=>l.id===CASTLE_FLAGSHIP_ID);
const starter=()=>{const m=new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests});const g=new Game(m,'normal','scott',null,level.id,'campaign');g.foundCity(m.sites.findIndex(s=>s.referenceId==='P01'));return g;};
test('flagship mainland salvage is optional, matched on restore, and absent from legacy snapshots',()=>{
 const g=starter(),m=g.map,front=g.plots.filter(p=>p.coastalSalvage);assert.deepEqual(front.map(p=>p.kind),['mine','tower']);assert.ok(front.every(p=>p.tier===0));
 const snap=g.snapshot(),restored=new Game(m,'normal','scott',snap,level.id,'campaign');
 const geometry=ps=>ps.map(p=>[p.id,p.kind,p.x,p.z,p.size,p.tier]);
 assert.deepEqual(geometry(g.plots),geometry(restored.plots));
 delete snap.northBaySalvage;snap.plots=snap.plots.filter(p=>!front.some(f=>f.id===p.id));
 const legacy=new Game(m,'normal','scott',snap,level.id,'campaign');assert.deepEqual(geometry(legacy.plots),geometry(g.plots.slice(0,-2)));
});
test('packed North Bay keeps an open road to both salvage plots, isolated by cutting one natural ford',()=>{
 const g=starter(),m=g.map;
 for(const p of g.plots)if(p.kind!=='hq')g._construct(p,true);
 const [mouthX,mouthZ]=coastPoint(m,.329,.097);
 function reach(cut){const h=g.heroes[0],x=Math.floor(h.x),z=Math.floor(h.z),q=[[x,z]],v=new Map([[m.idx(x,z),0]]);for(let i=0;i<q.length;i++){const [X,Z]=q[i],t=v.get(m.idx(X,Z));if(t>105)continue;for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const a=X+dx,b=Z+dz,k=m.idx(a,b);if(v.has(k)||!m.inBounds(a,b)||g.occ[k]||!m.isWalkable(a,b)||cut&&b===Math.floor(mouthZ)&&Math.abs(a-mouthX)<18)continue;q.push([a,b]);v.set(k,t+1);}}return v;}
 const withFord=reach(false),without=reach(true);
 for(const p of g.plots.filter(p=>p.coastalSalvage)){const approach=[];for(let i=0;i<p.size;i++)approach.push([p.x-1,p.z+i],[p.x+p.size,p.z+i],[p.x+i,p.z-1],[p.x+i,p.z+p.size]);assert.ok(approach.some(([x,z])=>withFord.has(m.idx(x,z))));assert.ok(approach.every(([x,z])=>!without.has(m.idx(x,z))));}
});
