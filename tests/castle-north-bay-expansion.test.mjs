import test from 'node:test';import assert from 'node:assert/strict';
import {CUSTOM_LEVELS,enableLocalCastleTrial,CASTLE_FLAGSHIP_ID} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
import {coastPoint} from '../src/castle-coastal-ruins.js';
enableLocalCastleTrial();const level=CUSTOM_LEVELS.find(l=>l.id===CASTLE_FLAGSHIP_ID);
const starter=(sections=true,protectedEconomy=true)=>{const m=new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests});const g=new Game(m,'normal','scott',null,level.id,'campaign');g.baySections=sections;g.protectedEconomy=protectedEconomy;g.foundCity(m.sites.findIndex(s=>s.referenceId==='P01'));return g;};
test('flagship mainland salvage is optional, matched on restore, and absent from legacy snapshots',()=>{
 const g=starter(),m=g.map,front=g.plots.filter(p=>p.coastalSalvage);assert.deepEqual(front.map(p=>p.kind),['mine','tower']);assert.ok(front.every(p=>p.tier===0));
 const snap=g.snapshot(),restored=new Game(m,'normal','scott',snap,level.id,'campaign');
 const geometry=ps=>ps.map(p=>[p.id,p.kind,p.x,p.z,p.size,p.tier]);
 assert.deepEqual(geometry(g.plots),geometry(restored.plots));
 const old=starter(true,false),oldSnap=old.snapshot();
 delete oldSnap.northBaySalvage;oldSnap.plots=oldSnap.plots.filter(p=>!old.plots.some(f=>f.coastalSalvage&&f.id===p.id));
 const legacy=new Game(old.map,'normal','scott',oldSnap,level.id,'campaign');assert.deepEqual(geometry(legacy.plots),geometry(old.plots.filter(p=>!p.coastalSalvage&&!p.coastalLock)));
});
test('packed North Bay keeps an open road to both salvage plots, isolated by cutting one natural ford',()=>{
 const g=starter(),m=g.map;
 for(const p of g.plots)if(p.kind!=='hq')g._construct(p,true);
 const [mouthX,mouthZ]=coastPoint(m,.329,.097);
 function reach(cut){const h=g.heroes[0],x=Math.floor(h.x),z=Math.floor(h.z),q=[[x,z]],v=new Map([[m.idx(x,z),0]]);for(let i=0;i<q.length;i++){const [X,Z]=q[i],t=v.get(m.idx(X,Z));if(t>105)continue;for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const a=X+dx,b=Z+dz,k=m.idx(a,b);if(v.has(k)||!m.inBounds(a,b)||(g.occ[k]&&!g.gateIds.has(g.occ[k]))||!m.isWalkable(a,b)||cut&&b===Math.floor(mouthZ)&&Math.abs(a-mouthX)<18)continue;q.push([a,b]);v.set(k,t+1);}}return v;}
 const withFord=reach(false),without=reach(true);
 for(const p of g.plots.filter(p=>p.coastalSalvage)){const approach=[];for(let i=0;i<p.size;i++)approach.push([p.x-1,p.z+i],[p.x+p.size,p.z+i],[p.x+i,p.z-1],[p.x+i,p.z+p.size]);assert.ok(approach.some(([x,z])=>withFord.has(m.idx(x,z))));assert.ok(approach.every(([x,z])=>!without.has(m.idx(x,z))));}
});
test('North Bay tidal curtain purchases native walls with a two-tile friendly arch; both dry guns fire at a walker approaching it',()=>{
 const g=starter(false),m=g.map,w=g.plots.find(p=>p.coastalLock);assert.equal(w.tier,0);
 assert.equal(w.tiles.length,8);assert.equal(w.arch.length,2);assert.equal(m.isWalkable(w.tiles[0][0]-1,w.z),false);assert.equal(m.isWalkable(w.tiles.at(-1)[0]+1,w.z),false);
 const h=g.heroes[0];h.x=w.cx;h.z=w.cz-.9;assert.equal(g.buildTargetFor(h)?.plot.id,w.id);const before=g.gold;
 g.exec({t:'raise',id:w.id,p:0});for(let i=0;i<360&&!w.tier;i++)g.update(1/30);
 assert.equal(w.tier,1);assert.ok(g.gold<before);const blocks=g.buildings.filter(b=>b.plotId===w.id);assert.equal(blocks.length,8);assert.equal(blocks.filter(b=>g.gateIds.has(b.id)).length,2);
 const guns=g.plots.filter(p=>p.kind==='tower').slice(0,2);for(const p of guns)g._construct(p,true);
 const t=g._spawnZombie('walker',w.cx,w.cz+3,true,true);t.hp=t.maxHp=1000;g.events=[];g._updateTowers(1/30);
 const shots=new Set(g.events.filter(e=>e.type==='shot').map(e=>e.buildingId));for(const p of guns)assert.ok(shots.has(g.buildings.find(b=>b.plotId===p.id).id));
 const snap=g.snapshot();delete snap.northBayLock;const old=new Game(m,'normal','scott',snap,g.levelId,'campaign');assert.equal(old.plots.some(p=>p.coastalLock),false);
});
test('North Bay rangers board the curtain and shoot over the ford without towers',()=>{
 const g=starter(),w=g.plots.find(p=>p.coastalLock&&p.wallWalk.length);
 for(const p of [w,g.plots.find(p=>p.kind==='camp_ranger')])g._construct(p,true);
 let u;for(let i=0;i<1200&&!u;i++){g.update(1/30);u=g.units.find(v=>v.deck?.climb===1);}
 assert.ok(u,'ranger reached crest');const z=g._spawnZombie('brute',u.x,w.cz+3,true,true),hp=z.hp;let fired;
 for(let i=0;i<120&&!fired;i++){g.events=[];g.update(1/30);fired=g.events.find(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2&&u.deck?.climb===1);}
 assert.ok(fired);assert.ok(z.hp<hp);assert.ok(!g.buildings.some(b=>b.kind==='tower'));
});

test('one selected tide curtain charges only itself and survives reload beside unrestored footings',()=>{
 const g=starter(),parts=g.plots.filter(p=>p.coastalLock),p=parts.at(-2),h=g.heroes[0];assert.equal(parts.length,7);
 h.x=p.cx;h.z=p.cz-1;const before=g.gold,cost=g.tierDef(p,1).cost;
 g.exec({t:'restoreRuin',id:p.id,p:0});assert.equal(g.gold,before-cost);
 for(const game of [g,new Game(g.map,'normal','scott',g.snapshot(),level.id,'campaign')]){
 assert.deepEqual(game.plots.filter(q=>q.coastalLock&&q.tier).map(q=>q.id),[p.id]);
 assert.equal(game.buildings.filter(b=>b.plotId===p.id).length,1);}
});
