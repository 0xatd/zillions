import test from 'node:test';import assert from 'node:assert/strict';import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';import {castleChoiceCue} from '../src/castle-site-strategy.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),site=m.sites.findIndex(s=>s.referenceId==='P25');
function setup(legacy=false){const g=new Game(m,'normal','scott',null,l.id,'campaign');if(legacy)g.blueLung=false;g.foundCity(site);return g;}
function routes(g,hostile){const q=[[162,191]],seen=new Set([q[0].join()]);
 for(let i=0;i<q.length;i++){const[x,z]=q[i];for(const[dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,k=[X,Z].join();if(Math.abs(X-162)>47||Math.abs(Z-195)>40||seen.has(k)||!m.isWalkable(X,Z))continue;
 const occ=g.occ[m.idx(X,Z)];if(occ&&(hostile||!g.gateIds.has(occ)))continue;seen.add(k);q.push([X,Z]);}}
 return seen;}
test('enclosed breathing court protects three gates, all decks reachable, either gate breach opens the castle',()=>{
 for(const which of ['Bellows Gate','Spore Gate','Ash Gate']){
 const g=setup(),parts=g.plots.filter(p=>p.ruinSection);assert.equal(parts.filter(p=>p.gate).length,3);
 const occupied=new Set();for(const p of g.plots){const tileList=p.ruinSection?p.tiles:Array.from({length:p.size*p.size},(_,i)=>[p.x+i%p.size,p.z+Math.floor(i/p.size)]);for(const xy of tileList){assert.ok(m.isWalkable(...xy),xy.join());assert.ok(!occupied.has(xy.join()),xy.join());occupied.add(xy.join());}}
 for(const p of g.plots)if(!p.tier)g._construct(p,true);const blockers=routes(g,true),allies=routes(g,false);
 for(const k of ['181,185','141,190','157,212']){assert.ok(!blockers.has(k),k);assert.ok(allies.has(k),k);}
 for(const p of parts){if(p.gate){const guns=g.buildings.filter(b=>b.kind==='tower'&&Math.hypot(b.cx-p.cx,b.cz-p.cz)<=b.def.range);assert.ok(guns.length>=2,p.name);}
 for(const[x,z,dx,dz]of p.wallWalk)assert.ok(allies.has([x+dx,z+dz].join()),p.name+' '+[x,z,dx,dz]);}
 const p=parts.find(p=>p.name===which),h=g.heroes[0],enemy=g.buildings.find(b=>b.plotId===p.id);g._destroyBuilding(enemy,true);assert.ok(routes(g,true).has('181,185'),'breach '+p.name);
 h.x=p.cx+1;h.z=p.cz;g.exec({t:'restoreRuin',id:p.id,p:0});assert.ok(!routes(g,true).has('181,185'));
 }
});
test('one paid filter-wall bay leaves the adjacent run open; Defend boards, fires, restores, dismounts',()=>{
 const g=setup(),p=g.plots.find(p=>p.name==='Filter bay 8'),h=g.heroes[0];h.x=p.cx+1;h.z=p.cz;const before=g.gold;g.exec({t:'restoreRuin',id:p.id,p:0});g.exec({t:'restoreRuin',id:p.id,p:0});assert.equal(before-g.gold,g.tierDef(p,1).cost);assert.equal(g.plots.filter(p=>p.ruinSection&&p.tier).length,1);assert.ok(routes(g,true).has('181,185'));
 g.setStance('defend');const u=g.units.find(o=>o.deck);assert.ok(u);for(let n=0;n<1600&&u.deck?.climb!==1;n++)g._updateUnits(1/30);assert.equal(u.deck.climb,1);const z=g._spawnZombie('walker',u.x-3,u.z,true,true);
 g.events=[];for(let n=0;n<90;n++)g._updateUnits(1/30);assert.ok(g.events.some(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2));assert.ok(z.hp<z.maxHp);
 const r=new Game(m,'normal','scott',g.snapshot(),l.id,'campaign'),f=r.units.find(o=>o.id===u.id);assert.deepEqual(f.deck,u.deck);assert.equal(r.plots.filter(p=>p.ruinSection&&p.tier).length,1);
 r.setStance('guard');for(let n=0;n<40;n++)r._updateUnits(1/30);assert.ok(!f.deck&&r._safeTile(f.x,f.z));
});
test('spore garden is walkable but not a shortcut through the ridge, costs gold, pays income, old layout remains',()=>{
 const g=setup(),p=g.plots.find(p=>p.sporeGarden),h=g.heroes[0];assert.ok(p&&p.kind==='mill');assert.match(castleChoiceCue(m,m.sites[site]).text,/Spore Garden/);g._updateIncome(0);const rate=g.incomeRate;
 g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});for(let j=0;j<2000&&g.buildTargetFor(h)?.plot!==p;j++)g.update(1/30);
 assert.equal(g.buildTargetFor(h)?.plot.id,p.id);const spent=g.stats.spent;g.exec({t:'raise',id:p.id,p:0});for(let j=0;j<900&&!p.tier;j++)g.update(1/30);assert.equal(p.tier,1);assert.equal(g.stats.spent-spent,g.tierDef(p,1).cost);g._updateIncome(0);assert.ok(g.incomeRate>rate);
 const old=setup(true),s=old.snapshot();delete s.blueLung;const restored=new Game(m,'normal','scott',s,l.id,'campaign');assert.equal(restored.plots.length,19);assert.deepEqual(restored.plots.map(p=>[p.id,p.kind,p.x,p.z]),old.plots.map(p=>[p.id,p.kind,p.x,p.z]));
});
test('actual scout exits the completed enclosure through the Spore Gate and reaches the garden',()=>{
 const g=setup(),h=g.heroes[0];for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const targets=[[179.5,185.5],[182.5,185.5],[187.5,188.5]],trace=[];
 for(const [x,z]of targets){g.exec({t:'horder',k:'move',x,z,p:0});let n=0;while(Math.hypot(h.x-x,h.z-z)>1.2&&n++<1800){g.update(1/30);trace.push([h.x|0,h.z|0]);}assert.ok(n<1800,'could not walk to '+[x,z]);}
 assert.ok(trace.some(([x,z])=>x===180&&(z===185||z===186)));assert.ok(Math.hypot(h.x-186,h.z-187)<4);
});
test('at each exterior gate approach both covering towers shoot; outside melee cannot reach a gun before a breach',async()=>{
 const {execFileSync}=await import('node:child_process'),{fileURLToPath}=await import('node:url');
 const drills=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/lung-gate-coverage.mjs',import.meta.url))],{encoding:'utf8'}));
 for(const d of drills){assert.equal(d.distinctGunsFiringDuringOpeningTwoSeconds,2);assert.equal(d.exteriorMeleeReachedGunBeforeBreach,false);
 assert.ok(d.guns.every(t=>t.exteriorDistance>2.1));if(d.firstGunHit!==null)assert.ok(d.firstGunHit>d.firstBreach.seconds);}
});
test('blue cap bolus is perched above the forked low beds; beds stay dry and terrain fades before the next site',()=>{
 for(const [x,z] of [[149,180],[151,179],[155,180],[146,182],[156,183]])assert.ok(!m.isWalkable(x,z),[x,z].join());
 assert.ok(m.groundY(150,179)>m.groundY(157,191)+2);for(const [x,z]of [[157,191],[180,185],[160,207],[186,187]]){assert.ok(m.isWalkable(x,z));assert.ok(m.groundY(x,z)>-.2);assert.ok(m.lungFloor[m.idx(x,z)]>70);}
 for(const other of m.sites.filter(s=>s.referenceId!=='P25'))assert.equal(m.lungFloor[m.idx(other.x,other.z)],0);assert.equal(m.sites.length,33);
});

test('fresh Blue Lung towers cover ranged approaches and older plans retain their tower positions', () => {
  const g = setup();
  const legacy = new Game(m, 'normal', 'scott', null, l.id, 'campaign');
  legacy.castlePlanVersion = 2;
  legacy.foundCity(site);
  const towers = g.plots.filter(plot => plot.kind === 'tower');
  assert.ok(towers.every(plot => plot.watchRangeBonus === 3));
  assert.notDeepEqual(towers.map(plot => [plot.x, plot.z]),
    legacy.plots.filter(plot => plot.kind === 'tower').map(plot => [plot.x, plot.z]));
  for (const plot of towers) g._construct(plot, true);
  for (const [x, z] of [[136.5,190.5], [187.5,185.5], [157.5,218.5]]) {
    assert.ok(m.isWalkable(x | 0, z | 0));
    const spitter = g._spawnZombie('spitter', x, z, true, true);
    assert.ok(g.buildings.some(tower => tower.kind === 'tower' && g._towerPick(tower) === spitter));
    g.zombies = [];
  }
  const restored = new Game(m, 'normal', 'scott', legacy.snapshot(), l.id);
  assert.deepEqual(restored.plots.map(plot => [plot.id, plot.x, plot.z]),
    legacy.plots.map(plot => [plot.id, plot.x, plot.z]));
});

test('shared Blue Lung shutters keep friendly passage and remember explicit opening', () => {
  const g = setup();
  const gate = g.plots.find(plot => plot.name === 'Spore Gate');
  g._construct(gate, true);
  const arch = g.buildings.find(building => building.plotId === gate.id && building.gate);
  const tile = m.idx(arch.x, arch.z);
  assert.equal(g.occ[tile], arch.id);
  assert.ok(g.gateIds.has(arch.id));
  const order = { t: 'setGate', p: 0, id: gate.id, open: true };
  g.exec({ ...order, p: 1 });
  assert.equal(g.occ[tile], arch.id);
  g.exec(order);
  assert.equal(g.occ[tile], 0);
  const restored = new Game(m, 'normal', 'scott', g.snapshot(), l.id);
  assert.equal(restored.occ[tile], 0);
  restored.zombies = [];
  restored.exec({ ...order, open: false });
  assert.equal(restored.occ[tile], arch.id);
  assert.ok(restored.gateIds.has(arch.id));
});
test('outside the Spore Gate two real shelves rise above the dry route; garden trays never become repair targets or block access',async()=>{
 const T=await import('../vendor/three.module.js'),{syncLung}=await import('../src/castle-blue-lung.js'),g=setup(),a={map:m,game:g,terrain:new T.Group()};
 const gate=g.plots.find(p=>p.name==='Spore Gate'),garden=g.plots.find(p=>p.sporeGarden),soil=m.groundY(182.67,185.67);
 assert.ok(m.groundY(184.26,183.58)>soil+.5);assert.ok(m.groundY(186.54,181.57)>soil+.9);
 syncLung(a,T,[{x:184,z:184,radius:12}]);const nodes=a.terrain.userData.blueLung.children;
 for(const [x,z] of [[184.26,183.58],[186.54,181.57],[189.04,180.02]]){
 const n=nodes.find(n=>n.userData.at[0]===x&&n.userData.at[1]===z);assert.ok(n.visible&&!n.userData.plotId);assert.ok(n.children.filter(b=>b.geometry?.type==='BufferGeometry').length>=4);
 const fence=n.children.find(b=>b.material.color.getHex()===0x94795e).geometry.getAttribute('position');for(let i=0;i<fence.count;i++){const X=fence.getX(i),Z=fence.getZ(i);assert.ok(!gate.tiles.some(([gx,gz])=>X>=gx&&X<gx+1&&Z>=gz&&Z<gz+1));assert.ok(!(X>=garden.x&&X<garden.x+garden.size&&Z>=garden.z&&Z<garden.z+garden.size));}}
 a.terrain.traverse(o=>o.geometry?.dispose());
});
