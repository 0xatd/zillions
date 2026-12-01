import test from 'node:test';import assert from 'node:assert/strict';import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';import {castleChoiceCue} from '../src/castle-site-strategy.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),site=m.sites.findIndex(s=>s.referenceId==='defended-river-fortress');
function setup(legacy=false){const g=new Game(m,'normal','scott',null,l.id,'campaign');if(legacy)g.heronFerry=false;g.foundCity(site);return g;}
function routes(g,hostile){const q=[[220,143]],seen=new Set([q[0].join()]);
 for(let i=0;i<q.length;i++){const[x,z]=q[i];for(const[dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,k=[X,Z].join();if(Math.abs(X-220)>47||Math.abs(Z-147)>40||seen.has(k)||!m.isWalkable(X,Z))continue;
 const occ=g.occ[m.idx(X,Z)];if(occ&&(hostile||!g.gateIds.has(occ)))continue;seen.add(k);q.push([X,Z]);}}
 return seen;}
test('enclosed high river shelf protects three gates, all decks reachable, either gate breach opens the castle',()=>{
 for(const which of ['Sounding Gate','Foam Gate','Ferry Gate']){
 const g=setup(),parts=g.plots.filter(p=>p.ruinSection);assert.equal(parts.filter(p=>p.gate).length,3);
 const occupied=new Set();for(const p of g.plots){const tileList=p.ruinSection?p.tiles:Array.from({length:p.size*p.size},(_,i)=>[p.x+i%p.size,p.z+Math.floor(i/p.size)]);for(const xy of tileList){assert.ok(m.isWalkable(...xy),xy.join());assert.ok(!occupied.has(xy.join()),xy.join());occupied.add(xy.join());}}
 for(const p of g.plots)if(!p.tier)g._construct(p,true);const blockers=routes(g,true),allies=routes(g,false);
 for(const k of ['234,131','203,130','225,153']){assert.ok(!blockers.has(k),k);assert.ok(allies.has(k),k);}
 for(const p of parts){if(p.gate){const guns=g.buildings.filter(b=>b.kind==='tower'&&Math.hypot(b.cx-p.cx,b.cz-p.cz)<=b.def.range);assert.ok(guns.length>=2,p.name);}
 for(const[x,z,dx,dz]of p.wallWalk)assert.ok(allies.has([x+dx,z+dz].join()),p.name+' '+[x,z,dx,dz]);}
 const p=parts.find(p=>p.name===which),h=g.heroes[0],enemy=g.buildings.find(b=>b.plotId===p.id);g._destroyBuilding(enemy,true);assert.ok(routes(g,true).has('234,131'),'breach '+p.name);
 h.x=p.cx+1;h.z=p.cz;g.exec({t:'restoreRuin',id:p.id,p:0});assert.ok(!routes(g,true).has('234,131'));
 }
});
test('one paid ferry wall bay leaves the adjacent run open; Defend boards, fires, restores, dismounts',()=>{
 const g=setup(),p=g.plots.find(p=>p.name==='Ferry bay 12'),h=g.heroes[0];h.x=p.cx+1;h.z=p.cz;const before=g.gold;g.exec({t:'restoreRuin',id:p.id,p:0});g.exec({t:'restoreRuin',id:p.id,p:0});assert.equal(before-g.gold,g.tierDef(p,1).cost);assert.equal(g.plots.filter(p=>p.ruinSection&&p.tier).length,1);assert.ok(routes(g,true).has('234,131'));
 g.setStance('defend');const u=g.units.find(o=>o.deck);assert.ok(u);for(let n=0;n<1600&&u.deck?.climb!==1;n++)g._updateUnits(1/30);assert.equal(u.deck.climb,1);const z=g._spawnZombie('walker',u.x-3,u.z,true,true);
 g.events=[];for(let n=0;n<90;n++)g._updateUnits(1/30);assert.ok(g.events.some(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2));assert.ok(z.hp<z.maxHp);
 const r=new Game(m,'normal','scott',g.snapshot(),l.id,'campaign'),f=r.units.find(o=>o.id===u.id);assert.deepEqual(f.deck,u.deck);assert.equal(r.plots.filter(p=>p.ruinSection&&p.tier).length,1);
 r.setStance('guard');for(let n=0;n<40;n++)r._updateUnits(1/30);assert.ok(!f.deck&&r._safeTile(f.x,f.z));
});
test('lower landing mill is walkable but not a shortcut through the ridge, costs gold, pays income, old layout remains',()=>{
 const g=setup(),p=g.plots.find(p=>p.ferryMill),h=g.heroes[0];assert.ok(p&&p.kind==='mill');assert.match(castleChoiceCue(m,m.sites[site]).text,/ferry stair/);g._updateIncome(0);const rate=g.incomeRate;
 g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});for(let j=0;j<2000&&g.buildTargetFor(h)?.plot!==p;j++)g.update(1/30);
 assert.equal(g.buildTargetFor(h)?.plot.id,p.id);const spent=g.stats.spent;g.exec({t:'raise',id:p.id,p:0});for(let j=0;j<900&&!p.tier;j++)g.update(1/30);assert.equal(p.tier,1);assert.equal(g.stats.spent-spent,g.tierDef(p,1).cost);g._updateIncome(0);assert.ok(g.incomeRate>rate);
 const old=setup(true),s=old.snapshot();delete s.heronFerry;const restored=new Game(m,'normal','scott',s,l.id,'campaign');assert.equal(restored.plots.length,19);assert.deepEqual(restored.plots.map(p=>[p.id,p.kind,p.x,p.z]),old.plots.map(p=>[p.id,p.kind,p.x,p.z]));
});
test('actual scout exits the completed enclosure through the Ferry Gate and reaches the mill',()=>{
 const g=setup(),h=g.heroes[0];for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const targets=[[225.5,149.2],[225.5,152.5],[231.7,155.8]],trace=[];
 for(const [x,z]of targets){g.exec({t:'horder',k:'move',x,z,p:0});let n=0;while(Math.hypot(h.x-x,h.z-z)>1.2&&n++<1800){g.update(1/30);trace.push([h.x|0,h.z|0]);}assert.ok(n<1800,'could not walk to '+[x,z]);}
 assert.ok(trace.some(([x,z])=>z===151&&(x===225||x===226)));assert.ok(Math.hypot(h.x-231,h.z-154)<4);
});
test('at each exterior gate approach both covering towers shoot; outside melee cannot reach a gun before a breach',async()=>{
 const {execFileSync}=await import('node:child_process'),{fileURLToPath}=await import('node:url');
 const drills=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/heron-gate-coverage.mjs',import.meta.url))],{encoding:'utf8'}));
 for(const d of drills){assert.equal(d.distinctGunsFiringDuringOpeningTwoSeconds,2);assert.equal(d.exteriorMeleeReachedGunBeforeBreach,false);
 assert.ok(d.guns.every(t=>t.exteriorDistance>2.1));if(d.firstGunHit!==null)assert.ok(d.firstGunHit>d.firstBreach.seconds);}
});
test('the ferry pivots from solid rock; it cannot be crossed like a bridge and the original cascade and pool stay separate from ruins',async()=>{
 const T=await import('../vendor/three.module.js'),{syncHeron}=await import('../src/castle-heron-ferry.js'),{castleHydroPoint,CASTLE_HYDRO_ANCHORS:A}=await import('../src/castle-indexed-hydro.js'),{TILE}=await import('../src/config.js'),g=setup(),a={map:m,game:g,terrain:new T.Group()};
 const xy=K=>castleHydroPoint(...A[K],m.size),tile=K=>m.tiles[m.idx(...xy(K))];assert.equal(tile('waterfallPool'),TILE.WATER);assert.equal(tile('waterfallLip'),TILE.MOUNTAIN);assert.equal(tile('easternShallowApproach'),TILE.SHALLOW);
 assert.equal(m.tiles[m.idx(215,154)],TILE.WATER);assert.ok(!m.isWalkable(215,154));assert.ok(!m.isWalkable(221,151));assert.ok(m.groundY(...xy('fortressFloor'))>m.groundY(...xy('fortressLowerTongue')));
 syncHeron(a,T,[{x:222,z:151,radius:24}]);const group=a.terrain.userData.heronFerry,crane=group.children.find(n=>n.userData.at[0]===221.6);assert.ok(crane.visible&&!crane.userData.plotId);assert.ok(group.children.filter(n=>n.userData.plotId!=null).length===g.plots.filter(p=>p.ruinSection).length);
 for(const p of g.plots.filter(p=>p.ruinSection))for(const [x,z]of p.tiles)assert.notEqual(m.tiles[m.idx(x,z)],TILE.WATER);
 a.terrain.traverse(b=>b.geometry?.dispose());
});
