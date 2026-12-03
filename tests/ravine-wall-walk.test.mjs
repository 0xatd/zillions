import test from 'node:test';import assert from 'node:assert/strict';
import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
import {placeCrewAtWork} from '../src/builders.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),site=m.sites.findIndex(s=>s.referenceId==='P06');
function init(){const g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(site);return g}
function pay(g,p){
 const h=g.heroes[0],old=g.gold;
 let ok=false;
 for(let j=-2;j<=2&&!ok;j++)for(let i=-2;i<=2&&!ok;i++){let X=p.x+i,Z=p.z+j;if(!g._safeTile(X+.5,Z+.5))continue;h.x=X+.5;h.z=Z+.5;ok=g.buildTargetFor(h)?.plot.id===p.id}
 assert.ok(ok);g.exec({t:'raise',id:p.id,p:0});assert.equal(placeCrewAtWork(g,g.builders,p),true);for(let n=0;n<1200&&!p.tier;n++)g._updatePlots(1/30);assert.equal(p.tier,1);assert.ok(old>g.gold);
}
test('new P06: pay for real switchback rampart, rifle squad climbs, shoots without a tower, dismounts',()=>{
 const g=init(),p=g.plots.find(p=>p.name?.startsWith('Switchback Gate')&&p.wallWalk.length);pay(g,p);g.setStance('defend');
 const u=g.units.find(u=>u.deck);assert.ok(u);let partial=false;
 for(let j=0;j<1600;j++){g._updateUnits(1/30);if(u.deck?.climb>0&&u.deck.climb<1)partial=true;if(u.deck?.climb===1)break}assert.ok(partial);assert.equal(u.deck.climb,1);
 let enemy;for(let z=108;z<117;z++)for(let x=226;x<231;x++)if(!enemy&&m.isWalkable(x,z)&&Math.hypot(x+.5-u.x,z+.5-u.z)<u.def.range-.5)enemy=g._spawnZombie('walker',x+.5,z+.5,true,true);assert.ok(enemy);
 g.events=[];for(let j=0;j<90;j++)g._updateUnits(1/30);assert.ok(g.events.some(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2));assert.ok(enemy.hp<enemy.maxHp);assert.ok(!g.buildings.some(b=>b.kind==='tower'));
 const r=new Game(m,'normal','scott',g.snapshot(),l.id,'campaign'),v=r.units.find(o=>o.id===u.id);assert.deepEqual(v.deck,u.deck);
 r.setStance('guard');for(let i=0;i<36;i++)r._updateUnits(1/30);assert.ok(!v.deck);assert.ok(r._safeTile(v.x,v.z));
});
test('three purchased P06 gate lines enclose the Keep, open for troops; breaching a gate opens the enclosure',()=>{
 const g=init();g.gold=500;const wards=g.plots.filter(p=>p.wallWalk);assert.equal(wards.length,18);for(const p of wards)pay(g,p);
 for(const p of g.plots)if(!p.tier)g._construct(p,true);g._computeEnclosure();assert.ok(g._enclosure);for(const p of wards){for(const [x,z] of p.arch)assert.ok(g._safeTile(x+.5,z+.5));for(const [x,z,dx,dz] of p.wallWalk){assert.ok(!g._safeTile(x+.5,z+.5));assert.ok(g._safeTile(x+dx+.5,z+dz+.5),'ladder '+[x,z]);}}
 for(const [x,z] of [[187,100],[211,83],[231,112],[195,123]])assert.equal(g._enclosure[m.idx(x,z)],0);
 const [x,z]=wards[0].gate;g._destroyBuilding(g.buildings.find(b=>b.id===g.occ[m.idx(x,z)]));g._computeEnclosure();assert.ok(!g._enclosure||g._enclosure[m.idx(211,83)],'north gate breach reconnects northern outlet');
});
test('pre-gate save retains 19 plots',()=>{const g=init(),s=g.snapshot();delete s.ravineGates;const r=new Game(m,'normal','scott',s,l.id,'campaign');assert.equal(r.plots.length,19);assert.ok(!r.plots.some(p=>p.wallWalk))});

test('partial click costs exactly once and saves the unbuilt breach',()=>{
 const g=init(),h=g.heroes[0],parts=g.plots.filter(p=>p.ruinSection),p=parts.at(-1),other=parts.at(-2),gold=g.gold;
 h.x=p.cx-1;h.z=p.cz;g.exec({t:'restoreRuin',id:p.id,p:0});g.exec({t:'restoreRuin',id:p.id,p:0});
 assert.equal(g.gold,gold-g.tierDef(p,1).cost);assert.equal(parts.filter(p=>p.tier).length,1);
 const r=new Game(m,'normal','scott',g.snapshot(),l.id,'campaign');assert.equal(r.plots.find(q=>q.id===p.id).tier,1);assert.equal(r.occ[m.idx(other.x,other.z)],0);
});
test('old grouped ravine ward preserves all plot ids and payments on load',()=>{
 const g=new Game(m,'normal','scott',null,l.id,'campaign');g.ravineSections=false;g.foundCity(site);
 const p=g.plots.find(p=>p.name==='Switchback Gate');pay(g,p);
 const save=g.snapshot();delete save.ravineSections;const r=new Game(m,'normal','scott',save,l.id,'campaign');
 assert.deepEqual(r.plots.map(p=>[p.id,p.name,p.tier]),g.plots.map(p=>[p.id,p.name,p.tier]));assert.equal(r.plots.filter(p=>p.wallWalk).length,3);
});
