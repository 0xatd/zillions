import test from 'node:test';import assert from 'node:assert/strict';
import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),i=m.sites.findIndex(s=>s.referenceId==='played-SE');
const game=save=>new Game(m,'normal','scott',save,l.id,'campaign');
test('eight paid ridge sections preserve the refuge lots; old saves retain their lots',()=>{
 const g=game();g.foundCity(i);const parts=g.plots.filter(p=>p.ruinSection);assert.equal(parts.length,8);assert.equal(parts.filter(p=>p.gate).length,2);const all=new Set();
 for(const p of g.plots){const footprint=p.tiles||Array.from({length:p.size*p.size},(_,i)=>[p.x+i%p.size,p.z+Math.floor(i/p.size)]);for(const [x,z]of footprint){const k=[x,z].join(':');assert.ok(m.isWalkable(x,z),'blocked '+k);assert.ok(!all.has(k),p.name+' overlap '+k);all.add(k);}}
 const h=g.heroes[0],p=parts[6];h.x=p.cx+.9;h.z=p.cz;const start=g.stats.spent;g.exec({t:'restoreRuin',p:0,id:p.id});assert.equal(g.stats.spent-start,g.tierDef(p,1).cost);assert.equal(parts.filter(p=>p.tier).length,1);assert.equal(game(g.snapshot()).plots.find(q=>q.id===p.id).tier,1);
 const old=game();old.hartsTable=false;old.foundCity(i);assert.ok(!game(old.snapshot()).plots.some(p=>p.ruinSection||p.hearthGun));
});
test('two stonework gates seal the full yard and permit a real hero and troop sortie when open',()=>{
 const g=game();g.foundCity(i);for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const gates=g.plots.filter(p=>p.gate),start=[249,281],north=[243,269],south=[252,273],west=[246,269];
 function reach(open){const q=[start],seen=new Set([String(start)]);for(let n=0;n<q.length;n++){const[x,z]=q[n];for(const[dx,dz]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const a=[x+dx,z+dz],k=String(a);if(seen.has(k)||Math.abs(a[0]-247)>30||Math.abs(a[1]-279)>25||!m.isWalkable(...a)||g.occ[m.idx(...a)]&&!open.some(p=>p.arch.some(t=>String(t)===k)))continue;q.push(a);seen.add(k);}}return seen;}
 const closed=reach([]);assert.ok(!closed.has(String(north))&&!closed.has(String(south))&&!closed.has(String(west)));
 for(const [p,t]of [[gates[0],north],[gates[1],south]]){assert.ok(reach([p]).has(String(t)),p.name);for(const u of [g.heroes[0],g.units[0]]){
 u.x=start[0]+.5;u.z=start[1]+.5;delete u._path;let crossed=false;
 for(let j=0;j<1000;j++){const dx=t[0]+.5-u.x,dz=t[1]+.5-u.z,d=Math.hypot(dx,dz);if(d<.44)break;
 g._moveActor(u,dx/d,dz/d,4,1/30,t[0]+.5,t[1]+.5,!u.hero);crossed ||=p.arch.some(([x,z])=>x===(u.x|0)&&z===(u.z|0));}
 assert.ok(crossed,p.name+' not traversed');assert.ok(Math.hypot(t[0]+.5-u.x,t[1]+.5-u.z)<.44);
 }}
});
test('a defending marksman fires off the feast curtain without a gun tower',()=>{
 const g=game();g.foundCity(i);const p=g.plots.find(p=>p.name==='Court · northeast bench');g._construct(p,true);g.setStance('defend');const u=g.units.find(o=>o.deck);assert.ok(u);
 for(let n=0;n<1000&&u.deck?.climb!==1;n++)g._updateUnits(1/30);assert.equal(u.deck.climb,1);const z=g._spawnZombie('walker',u.x,u.z-3,true,true);g.events=[];
 for(let n=0;n<80;n++){g._updateUnits(1/30);g._updateZombies(1/30);}assert.ok(g.events.some(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2));assert.ok(z.hp<z.maxHp);
});
test('paid battlefield repair fills only missing levee cells without replacing the surviving masonry',()=>{
 const g=game();g.foundCity(i);const p=g.plots.find(p=>p.name==='Court · northeast bench'),h=g.heroes[0];h.x=p.cx;h.z=p.cz-1;g.exec({t:'restoreRuin',p:0,id:p.id});const cells=g.buildings.filter(b=>b.plotId===p.id),[broken,...survivors]=cells;
 g._damageBuilding(broken,broken.hp+1);const cost=g.plotAction(p).cost,spent=g.stats.spent,hp=survivors[0].hp;g.exec({t:'restoreRuin',p:0,id:p.id});assert.equal(g.stats.spent-spent,cost);assert.ok(!p.ruined);assert.equal(g.buildings.filter(b=>b.plotId===p.id).length,cells.length);assert.ok(survivors.every(b=>g.buildings.includes(b)));assert.equal(survivors[0].hp,hp);assert.notEqual(g.occ[m.idx(broken.x,broken.z)],broken.id);
});

import {HEARTH_ROUTES} from '../src/castle-harts-table.js';
test('both refuge roads and sheltered mill lane carry a real hero after all plots have been built',()=>{const g=game();g.foundCity(i);for(const p of g.plots)if(!p.tier)g._construct(p,true);
for(const [name,way] of Object.entries(HEARTH_ROUTES)){const h=g.heroes[0];[h.x,h.z]=way[0];delete h._path;for(const [x,z] of way.slice(1)){for(let n=0;n<300;n++){const dx=x-h.x,dz=z-h.z,d=Math.hypot(dx,dz);if(d<.35)break;g._moveActor(h,dx/d,dz/d,4,1/30,x,z);}assert.ok(Math.hypot(h.x-x,h.z-z)<.35,name+' blocked at '+[x,z]);}}});
test('rear mills and mine remain within a sealed refuge; the north farm stays exposed',()=>{const g=game();g.foundCity(i);for(const p of g.plots.filter(p=>p.ruinSection))g._construct(p,true);
 const q=[[243,268]],S=new Set([String(q[0])]);for(let n=0;n<q.length;n++)for(const[dx,dz]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const a=[q[n][0]+dx,q[n][1]+dz],k=String(a);if(S.has(k)||Math.abs(a[0]-247)>33||Math.abs(a[1]-279)>31||!m.isWalkable(...a)||g.occ[m.idx(...a)])continue;S.add(k);q.push(a);}
 for(const p of g.plots.filter(p=>p.kind==='mill'||p.kind==='mine'||(p.kind==='farm'&&p.x===241))){const approaches=[[p.x-1,p.z],[p.x+p.size,p.z],[p.x,p.z-1],[p.x,p.z+p.size]];assert.equal(approaches.some(v=>S.has(String(v))),p.kind==='farm',p.kind+JSON.stringify(approaches));assert.ok(m.groundY(p.cx,p.cz)>.25);}});
