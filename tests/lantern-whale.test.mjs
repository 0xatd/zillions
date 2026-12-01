import test from 'node:test';import assert from 'node:assert/strict';import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';import {castleChoiceCue} from '../src/castle-site-strategy.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),site=m.sites.findIndex(s=>s.referenceId==='P19');
function setup(legacy=false){const g=new Game(m,'normal','scott',null,l.id,'campaign');if(legacy)g.lanternWhale=false;g.foundCity(site);return g;}
function routes(g,hostile){const q=[[282,297]],seen=new Set([q[0].join()]);
 for(let i=0;i<q.length;i++){const[x,z]=q[i];for(const[dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,k=[X,Z].join();if(Math.abs(X-286)>47||Math.abs(Z-301)>40||seen.has(k)||!m.isWalkable(X,Z))continue;
 const occ=g.occ[m.idx(X,Z)];if(occ&&(hostile||!g.gateIds.has(occ)))continue;seen.add(k);q.push([X,Z]);}}
 return seen;}
test('enclosed fossil court protects both gates, all decks reachable, either gate breach opens the castle',()=>{
 for(const which of ['Amber Gate','Whalefall Gate']){
 const g=setup(),parts=g.plots.filter(p=>p.ruinSection);assert.equal(parts.length,30);assert.equal(parts.reduce((n,p)=>n+p.tiles.length,0),110);
 const occupied=new Set();for(const p of g.plots){const tileList=p.ruinSection?p.tiles:Array.from({length:p.size*p.size},(_,i)=>[p.x+i%p.size,p.z+Math.floor(i/p.size)]);for(const xy of tileList){assert.ok(m.isWalkable(...xy),xy.join());assert.ok(!occupied.has(xy.join()),xy.join());occupied.add(xy.join());}}
 for(const p of g.plots)if(!p.tier)g._construct(p,true);const blockers=routes(g,true),allies=routes(g,false);
 for(const k of ['305,298','267,301','309,305']){assert.ok(!blockers.has(k),k);assert.ok(allies.has(k),k);}
 for(const p of parts){if(p.gate){const guns=g.buildings.filter(b=>b.kind==='tower'&&Math.hypot(b.cx-p.cx,b.cz-p.cz)<=b.def.range);assert.ok(guns.length>=2,p.name);}
 for(const[x,z,dx,dz]of p.wallWalk)assert.ok(allies.has([x+dx,z+dz].join()),p.name+' '+[x,z,dx,dz]);}
 const p=parts.find(p=>p.name===which),h=g.heroes[0],enemy=g.buildings.find(b=>b.plotId===p.id);g._destroyBuilding(enemy,true);assert.ok(routes(g,true).has('305,298'),'breach '+p.name);
 h.x=p.cx+1;h.z=p.cz;g.exec({t:'restoreRuin',id:p.id,p:0});assert.ok(!routes(g,true).has('305,298'));
 }
});
test('one paid quarry-wall bay leaves the adjacent run open; Defend boards, fires, restores, dismounts',()=>{
 const g=setup(),p=g.plots.find(p=>p.name==='Amber bay 14'),h=g.heroes[0];h.x=p.cx+1;h.z=p.cz;const before=g.gold;g.exec({t:'restoreRuin',id:p.id,p:0});g.exec({t:'restoreRuin',id:p.id,p:0});assert.equal(before-g.gold,g.tierDef(p,1).cost);assert.equal(g.plots.filter(p=>p.ruinSection&&p.tier).length,1);assert.ok(routes(g,true).has('305,298'));
 g.setStance('defend');const u=g.units.find(o=>o.deck);assert.ok(u);for(let n=0;n<1600&&u.deck?.climb!==1;n++)g._updateUnits(1/30);assert.equal(u.deck.climb,1);const z=g._spawnZombie('walker',u.x-3,u.z,true,true);
 g.events=[];for(let n=0;n<90;n++)g._updateUnits(1/30);assert.ok(g.events.some(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2));assert.ok(z.hp<z.maxHp);
 const r=new Game(m,'normal','scott',g.snapshot(),l.id,'campaign'),f=r.units.find(o=>o.id===u.id);assert.deepEqual(f.deck,u.deck);assert.equal(r.plots.filter(p=>p.ruinSection&&p.tier).length,1);
 r.setStance('guard');for(let n=0;n<40;n++)r._updateUnits(1/30);assert.ok(!f.deck&&r._safeTile(f.x,f.z));
});
test('amber dig is walkable but not a shortcut through the ridge, costs gold, pays income, old layout remains',()=>{
 const g=setup(),p=g.plots.find(p=>p.whaleDig),h=g.heroes[0];assert.ok(p&&p.kind==='mine');assert.match(castleChoiceCue(m,m.sites[site]).text,/quarry/);g._updateIncome(0);const rate=g.incomeRate;
 g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});for(let j=0;j<2000&&g.buildTargetFor(h)?.plot!==p;j++)g.update(1/30);
 assert.equal(g.buildTargetFor(h)?.plot.id,p.id);const spent=g.stats.spent;g.exec({t:'raise',id:p.id,p:0});for(let j=0;j<900&&!p.tier;j++)g.update(1/30);assert.equal(p.tier,1);assert.equal(g.stats.spent-spent,g.tierDef(p,1).cost);g._updateIncome(0);assert.ok(g.incomeRate>rate);
 const old=setup(true),s=old.snapshot();delete s.lanternWhale;const restored=new Game(m,'normal','scott',s,l.id,'campaign');assert.equal(restored.plots.length,19);assert.deepEqual(restored.plots.map(p=>[p.id,p.kind,p.x,p.z]),old.plots.map(p=>[p.id,p.kind,p.x,p.z]));
});
test('actual scout exits the completed enclosure through the Amber Gate and reaches the outside dig',()=>{
 const g=setup(),h=g.heroes[0];for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const targets=[[300.5,298.5],[305.5,298.5],[310.5,305.5]],trace=[];
 for(const [x,z]of targets){g.exec({t:'horder',k:'move',x,z,p:0});let n=0;while(Math.hypot(h.x-x,h.z-z)>1.2&&n++<1800){g.update(1/30);trace.push([h.x|0,h.z|0]);}assert.ok(n<1800,'could not walk to '+[x,z]);}
 assert.ok(trace.some(([x,z])=>x===303&&(z===298||z===299)));assert.ok(Math.hypot(h.x-310,h.z-304)<4);
});
test('at each exterior gate approach both covering towers shoot; outside melee cannot reach a gun before a breach',async()=>{
 const {execFileSync}=await import('node:child_process'),{fileURLToPath}=await import('node:url');
 const drills=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/whale-gate-coverage.mjs',import.meta.url))],{encoding:'utf8'}));
 for(const d of drills){assert.equal(d.distinctGunsFiringDuringOpeningTwoSeconds,2);assert.equal(d.exteriorMeleeReachedGunBeforeBreach,false);
 assert.ok(d.guns.every(t=>t.exteriorDistance>2.1));if(d.firstGunHit!==null)assert.ok(d.firstGunHit>d.firstBreach.seconds);}
});
test('the exposed skull and two gun shoulders stand above the sunken working channel',()=>{
 assert.ok(!m.isWalkable(271,297));assert.ok(m.groundY(271,297)>m.groundY(284,303)+4);
 assert.ok(m.groundY(298,295)>m.groundY(310,304)+2.5);
 assert.ok(m.groundY(274,298)>m.groundY(284,303)+1.6);
});
test('the dry fossil route and keep never expose the horizontal landscape water plane',()=>{
 for(const [X,Z]of [[284,303],[286,301],[288,302],[291,300],[298,299],[310,304]])for(const dx of [-.35,0,.35])for(const dz of [-.35,0,.35])assert.ok(m.groundY(X+dx,Z+dz)>.00,[X,Z]);
});
test('the eastern cut is a walkable shelf between a north bench and a real southern spoil bank',()=>{
 for(const [x,z,n,s]of [[285,303,295,311],[292,301,293,309],[298,302,294,309],[303,303,295,311],[308,303,295,311]]){
 const floor=m.groundY(x,z);assert.ok(m.isWalkable(x,z));assert.ok(m.groundY(x,n)>floor+1.24,'exposed north bench '+x);assert.ok(m.groundY(x,s)>floor+.77,'south overburden '+x);assert.ok(floor>.01);}
});
test('stone fractures batch by outcrop and the cut is underlying terrain, never a hidden repair target',async()=>{
 const T=await import('../vendor/three.module.js'),{syncWhale}=await import('../src/castle-lantern-whale.js');const g=setup(),a={map:m,game:g,terrain:new T.Group()};syncWhale(a,T,[]);const root=a.terrain.userData.lanternWhale,skins=root.children.filter(n=>n.userData.staticCut);
 assert.ok(skins.length>=10);assert.ok(skins.every(n=>n.visible&&!n.userData.plotId));assert.ok(root.children.filter(n=>n.userData.plotId).every(n=>!n.visible));
 syncWhale(a,T,[{x:296,z:300,radius:25}]);const crust=root.children.filter(n=>n.children.some(o=>o.isMesh&&o.geometry.type==='BufferGeometry'&&o.geometry.attributes.position.count>100&&!o.geometry.attributes.color));
 assert.ok(crust.length>=4);assert.ok(crust.every(n=>n.children.length<=7),'no per-face draw explosion');root.traverse(o=>o.geometry?.dispose());
});
