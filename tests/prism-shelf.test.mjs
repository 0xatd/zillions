import test from 'node:test';import assert from 'node:assert/strict';import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';import {castleChoiceCue} from '../src/castle-site-strategy.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),site=m.sites.findIndex(s=>s.referenceId==='defended-east-shelf');
function setup(legacy=false){const g=new Game(m,'normal','scott',null,l.id,'campaign');if(legacy)g.prismShelf=false;g.foundCity(site);return g;}
function routes(g,hostile){const q=[[255,97]],seen=new Set([q[0].join()]);
 for(let i=0;i<q.length;i++){const[x,z]=q[i];for(const[dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,k=[X,Z].join();if(Math.abs(X-255)>47||Math.abs(Z-101)>40||seen.has(k)||!m.isWalkable(X,Z))continue;
 const occ=g.occ[m.idx(X,Z)];if(occ&&(hostile||!g.gateIds.has(occ)))continue;seen.add(k);q.push([X,Z]);}}
 return seen;}
test('enclosed ridge shelf protects two siege gates, all decks reachable, either gate breach opens the castle',()=>{
 for(const which of ['High Gate','Lens Gate']){
 const g=setup(),parts=g.plots.filter(p=>p.ruinSection);assert.equal(parts.filter(p=>p.gate).length,2);
 const occupied=new Set();for(const p of g.plots){const tileList=p.ruinSection?p.tiles:Array.from({length:p.size*p.size},(_,i)=>[p.x+i%p.size,p.z+Math.floor(i/p.size)]);for(const xy of tileList){assert.ok(m.isWalkable(...xy),xy.join());assert.ok(!occupied.has(xy.join()),xy.join());occupied.add(xy.join());}}
 for(const p of g.plots)if(!p.tier)g._construct(p,true);const blockers=routes(g,true),allies=routes(g,false);
 for(const k of ['274,91','256,107']){assert.ok(!blockers.has(k),k);assert.ok(allies.has(k),k);}
 for(const p of parts){if(p.gate){const guns=g.buildings.filter(b=>b.kind==='tower'&&Math.hypot(b.cx-p.cx,b.cz-p.cz)<=b.def.range);assert.ok(guns.length>=2,p.name);}
 for(const[x,z,dx,dz]of p.wallWalk)assert.ok(allies.has([x+dx,z+dz].join()),p.name+' '+[x,z,dx,dz]);}
 const p=parts.find(p=>p.name===which),h=g.heroes[0],enemy=g.buildings.find(b=>b.plotId===p.id);g._destroyBuilding(enemy,true);assert.ok(routes(g,true).has('274,91'),'breach '+p.name);
 h.x=p.cx+1;h.z=p.cz;g.exec({t:'restoreRuin',id:p.id,p:0});assert.ok(!routes(g,true).has('274,91'));
 }
});
test('one paid lens wall bay leaves the adjacent run open; Defend boards, fires, restores, dismounts',()=>{
 const g=setup(),p=g.plots.find(p=>p.name==='West Lens Wing'),h=g.heroes[0];h.x=p.cx+1;h.z=p.cz;const before=g.gold;g.exec({t:'restoreRuin',id:p.id,p:0});g.exec({t:'restoreRuin',id:p.id,p:0});assert.equal(before-g.gold,g.tierDef(p,1).cost);assert.equal(g.plots.filter(p=>p.ruinSection&&p.tier).length,1);assert.ok(routes(g,true).has('274,91'));
 g.setStance('defend');const u=g.units.find(o=>o.deck);assert.ok(u);for(let n=0;n<1600&&u.deck?.climb!==1;n++)g._updateUnits(1/30);assert.equal(u.deck.climb,1);const z=g._spawnZombie('walker',u.x-3,u.z,true,true);
 g.events=[];for(let n=0;n<90;n++)g._updateUnits(1/30);assert.ok(g.events.some(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2));assert.ok(z.hp<z.maxHp);
 const r=new Game(m,'normal','scott',g.snapshot(),l.id,'campaign'),f=r.units.find(o=>o.id===u.id);assert.deepEqual(f.deck,u.deck);assert.equal(r.plots.filter(p=>p.ruinSection&&p.tier).length,1);
 r.setStance('guard');for(let n=0;n<40;n++)r._updateUnits(1/30);assert.ok(!f.deck&&r._safeTile(f.x,f.z));
});
test('outside lens yard is walkable but not a shortcut through the ridge, costs gold, pays income, old layout remains',()=>{
 const g=setup(),p=g.plots.find(p=>p.prismYard),h=g.heroes[0];assert.ok(p&&p.kind==='mine');assert.match(castleChoiceCue(m,m.sites[site]).text,/cutters/);g._updateIncome(0);const rate=g.incomeRate;
 g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});for(let j=0;j<2000&&g.buildTargetFor(h)?.plot!==p;j++)g.update(1/30);
 assert.equal(g.buildTargetFor(h)?.plot.id,p.id);const spent=g.stats.spent;g.exec({t:'raise',id:p.id,p:0});for(let j=0;j<900&&!p.tier;j++)g.update(1/30);assert.equal(p.tier,1);assert.equal(g.stats.spent-spent,g.tierDef(p,1).cost);g._updateIncome(0);assert.ok(g.incomeRate>rate);
 const old=setup(true),s=old.snapshot();delete s.prismShelf;const restored=new Game(m,'normal','scott',s,l.id,'campaign');assert.equal(restored.plots.length,19);assert.deepEqual(restored.plots.map(p=>[p.id,p.kind,p.x,p.z]),old.plots.map(p=>[p.id,p.kind,p.x,p.z]));
});
test('actual scout exits the completed enclosure through the Lens Gate and reaches the cutting yard',()=>{
 const g=setup(),h=g.heroes[0];for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const targets=[[256.5,104.3],[256.45,106.85],[254.6,115.6]],trace=[];
 for(const [x,z]of targets){g.exec({t:'horder',k:'move',x,z,p:0});let n=0;while(Math.hypot(h.x-x,h.z-z)>1.2&&n++<1800){g.update(1/30);trace.push([h.x|0,h.z|0]);}assert.ok(n<1800,'could not walk to '+[x,z]);}
 assert.ok(trace.some(([x,z])=>z===105&&(x===256||x===257)));assert.ok(Math.hypot(h.x-253,h.z-115)<4);
});
test('at each exterior gate approach both covering towers shoot; outside melee cannot reach a gun before a breach',async()=>{
 const {execFileSync}=await import('node:child_process'),{fileURLToPath}=await import('node:url');
 const drills=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/prism-gate-coverage.mjs',import.meta.url))],{encoding:'utf8'}));
 for(const d of drills){assert.equal(d.distinctGunsFiringDuringOpeningTwoSeconds,2);assert.equal(d.exteriorMeleeReachedGunBeforeBreach,false);
 assert.ok(d.guns.every(t=>t.exteriorDistance>2.1));if(d.firstGunHit!==null)assert.ok(d.firstGunHit>d.firstBreach.seconds);}
});
test('the photographed raised crossing is continuously walkable and occupied by neither restored works nor glass',async()=>{
 const T=await import('../vendor/three.module.js'),{syncPrism}=await import('../src/castle-prism-shelf.js'),{TILE}=await import('../src/config.js');const g=setup(),a={map:m,game:g,terrain:new T.Group()},b=m.bridges.find(b=>b.indexed);
 assert.ok(b?.profile.length>8);const ds=new Set();for(let z=101;z<116;z++)for(let x=247;x<265;x++)if(m.referenceIndexedDeck[m.idx(x,z)]){ds.add(x+','+z);assert.equal(m.tiles[m.idx(x,z)],TILE.DECK);assert.ok(m.isWalkable(x,z));}assert.ok(ds.size>12);
 for(const p of g.plots){const tiles=p.ruinSection?p.tiles:Array.from({length:p.size*p.size},(_,i)=>[p.x+i%p.size,p.z+Math.floor(i/p.size)]);assert.ok(tiles.every(t=>!ds.has(t.join())),p.name);}
 assert.ok(!m.isWalkable(250,108));assert.ok(m.groundY(250,108)>m.groundY(253,115)+1.5);assert.ok(m.groundY(254,101)>m.groundY(253,115)+.9);
 syncPrism(a,T,[{x:254,z:106,radius:22}]);const root=a.terrain.userData.prismShelf,crag=root.children.find(n=>n.userData.at[0]===250.8);assert.ok(crag.visible&&!crag.userData.plotId);assert.ok(crag.children.length<30);assert.ok(crag.children.some(c=>c.geometry?.type==='BufferGeometry'&&c.geometry.attributes.position.count>65));root.traverse(b=>b.geometry?.dispose());
});
test('northwest timber is a sheltered economic choice, not a third siege front; the optical yard lies beyond the real southern threshold',()=>{
 const g=setup();const t=g.plots.find(p=>p.shelterMill),e=g.plots.find(p=>p.prismYard);assert.ok(t&&e);for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const closed=routes(g,true),open=routes(g,false);assert.ok(closed.has('240,84'));assert.ok(!closed.has('254,115'));assert.ok(open.has('254,115'));assert.equal(g.plots.filter(p=>p.gate).length,2);
 const s=g.plots.find(p=>p.name==='Lens Gate');g._destroyBuilding(g.buildings.find(b=>b.plotId===s.id),true);assert.ok(routes(g,true).has('254,115'));assert.equal(g.tierDef(t,1).cost,20);assert.equal(g.tierDef(e,1).cost,30);
});
