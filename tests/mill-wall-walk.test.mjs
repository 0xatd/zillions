import test from 'node:test';import assert from 'node:assert/strict';
import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),site=m.sites.findIndex(s=>s.referenceId==='P09');
function setup(){const g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(site);const p=g.plots.find(p=>p.name==='Haul Road Tollgate · left curtain');assert.ok(p);g._construct(p,true);g.setStance('defend');const u=g.units.find(o=>o.deck);return {g,u,p};}
test('Mill rifle troop walks to boardwalk, climbs, shoots outside; save and withdraw',()=>{
 const {g,u,p}=setup();assert.ok(u.deck);let half=false;
 for(let n=0;n<800;n++){g._updateUnits(1/30);if(u.deck?.climb>0&&u.deck.climb<1)half=true;if(u.deck?.climb===1)break;}
 assert.ok(half);assert.equal(u.deck.climb,1);assert.equal(g.occ[m.idx(u.x|0,u.z|0)],u.deck.id);
 const z=g._spawnZombie('walker',u.x-3,u.z,true,true);g.events=[];for(let n=0;n<80;n++)g._updateUnits(1/30);
 assert.ok(g.events.some(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2));assert.ok(z.hp<z.maxHp);assert.ok(!g.buildings.some(b=>b.kind==='tower'));
 const save=g.snapshot(),rest=new Game(m,'normal','scott',save,l.id,'campaign'),r=rest.units.find(o=>o.id===u.id);assert.deepEqual(r.deck,u.deck);
 rest.setStance('guard');for(let i=0;i<35;i++)rest._updateUnits(1/30);assert.ok(!r.deck);assert.ok(rest._safeTile(r.x,r.z));
 g._destroyBuilding(g.buildings.find(b=>b.id===u.deck.id));g._updateUnits(1/30);assert.ok(!u.deck);assert.ok(g._safeTile(u.x,u.z));
});
test('an explicit move order withdraws a boarded defender',()=>{
 const {g,u}=setup();
 for(let n=0;n<800&&u.deck?.climb!==1;n++)g._updateUnits(1/30);
 assert.equal(u.deck.climb,1);
 const home=u.deck.id;
 g.orderUnits({k:'move',x:u.x+14,z:u.z+8,ids:[u.id],p:0});
 assert.equal(u.holdOrder,true);
 for(let n=0;n<90;n++)g._updateUnits(1/30);
 assert.ok(!u.deck,`troop stayed on building ${home}`);
 assert.ok(Math.hypot(u.holdX-u.x,u.holdZ-u.z)<12,'the order starts after the climb down');
});
test('both freight-road gates retain ladders, army passages and legal tower coverage at full build',()=>{
 const {g}=setup();for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const w=g.plots.filter(p=>p.wallWalk);assert.equal(w.length,6);
 const q=[[g.hq.cx|0,(g.hq.cz|0)+3]],seen=new Set([q[0].join()]);
 for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,k=[X,Z].join();if(Math.abs(X-132)>34||Math.abs(Z-150)>34||seen.has(k)||!g._safeTile(X+.5,Z+.5))continue;seen.add(k);q.push([X,Z]);}}
 for(const p of w){for(const a of p.arch)assert.ok(seen.has(a.join()));for(const [x,z,dx,dz]of p.wallWalk){assert.ok(seen.has([x+dx,z+dz].join()));assert.ok(!g._safeTile(x+.5,z+.5));}
 assert.ok(g.buildings.filter(b=>b.kind==='tower'&&Math.hypot(b.cx-p.cx,b.cz-p.cz)<b.def.range).length>=2);}
 assert.ok(seen.has('116,143'));assert.ok(seen.has('133,171'));
});
test('old mill flagship without the gate schema restores its original plots',()=>{
 const g=new Game(m,'normal','scott',null,l.id,'campaign');g.millGates=false;g.foundCity(site);const save=g.snapshot();assert.ok(!save.millGates);const r=new Game(m,'normal','scott',save,l.id,'campaign');assert.deepEqual(r.plots.map(p=>p.kind),g.plots.map(p=>p.kind));assert.ok(!r.plots.some(p=>p.wallWalk));
});
test('hero buys western tollgate via live pay order',()=>{
 const g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(site);
 const p=g.plots.find(p=>p.name==='Haul Road Tollgate'),cost=g.tierDef(p,1).cost,h=g.heroes[0];
 g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});
 for(let n=0;n<800&&g.buildTargetFor(h)?.plot.id!==p.id;n++)g.update(1/30);
 assert.equal(g.buildTargetFor(h)?.plot.id,p.id);g.exec({t:'hhalt',k:'stop',p:0});const before=g.stats.spent;
 g.exec({t:'raise',id:p.id,p:0});for(let n=0;n<500&&!p.tier;n++)g.update(1/30);
 assert.equal(p.tier,1);assert.equal(g.stats.spent-before,cost);assert.equal(g.buildings.filter(b=>b.plotId===p.id).length,2);
});

test('clicking a ruin charges only the selected section and preserves its neighbor and restore',()=>{
 const g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(site);
 const parts=g.plots.filter(p=>p.ruinSection);assert.equal(parts.length,6);
 const p=parts.find(v=>v.name.endsWith('left curtain')),h=g.heroes[0],cmd={t:'restoreRuin',id:p.id,p:0},gold=g.gold,cost=g.tierDef(p,1).cost;
 h.x=p.cx+8;h.z=p.cz;g.exec(cmd);assert.equal(p.tier,0);h.x=p.cx+1;g.exec(cmd);g.exec(cmd);
 assert.equal(g.gold,gold-cost);assert.equal(p.tier,1);assert.equal(parts.filter(v=>v.tier).length,1);
 const r=new Game(m,'normal','scott',g.snapshot(),l.id,'campaign');assert.equal(r.plots.find(v=>v.id===p.id).tier,1);
});
test('an earlier grouped tollgate save does not acquire individual sections or shifted plot IDs',()=>{
 const g=new Game(m,'normal','scott',null,l.id,'campaign');g.millSections=false;g.foundCity(site);
 const toll=g.plots.find(v=>v.name==='Haul Road Tollgate');g._construct(toll,true);
 const save=g.snapshot();delete save.millSections;
 const restored=new Game(m,'normal','scott',save,l.id,'campaign');
 assert.deepEqual(restored.plots.map(p=>[p.id,p.tier,p.name]),g.plots.map(p=>[p.id,p.tier,p.name]));
 assert.equal(restored.plots.filter(p=>p.wallWalk).length,2);
});
