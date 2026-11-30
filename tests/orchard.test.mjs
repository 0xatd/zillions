import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';
import {Game} from '../src/game.js';import {TerrainField} from '../src/terrain.js';
import test from 'node:test';import assert from 'node:assert/strict';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID);
function setup(){const m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(m.sites.findIndex(s=>s.referenceId==='P08'));return g;}
test('Orchard south shutter: one paid section; independent ruins persist, ranged troop boards and shoots an approaching enemy',()=>{
 const g=setup(),p=g.plots.find(p=>p.name?.startsWith('South seed yard')&&p.wallWalk.length),h=g.heroes[0],m=g.map;h.x=p.cx;h.z=p.cz+1;
 const old=g.gold;g.exec({t:'restoreRuin',id:p.id,p:0});assert.equal(old-g.gold,g.tierDef(p,1).cost);
 const restored=new Game(m,'normal','scott',g.snapshot(),l.id,'campaign');assert.deepEqual(restored.plots.filter(p=>p.ruinSection&&p.tier).map(p=>p.id),[p.id]);
 g.setStance('defend');let u;for(let i=0;i<1500&&!u;i++){g.update(1/30);u=g.units.find(u=>u.deck?.climb===1);}
 assert.ok(u);const enemy=g._spawnZombie('brute',u.x,u.z+4,true,true),initial=enemy.hp;let shot;
 for(let i=0;i<180&&!shot;i++){g.events=[];g.update(1/30);shot=g.events.find(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2);}
 assert.ok(shot);assert.ok(enemy.hp<initial);assert.equal(g.buildings.some(b=>b.kind==='tower'),false);
});
test('full P08 still admits a hero from keep to eastern cliff mill and southern mine',()=>{
 const g=setup();for(const p of g.plots.filter(p=>!p.tier))g._construct(p,true);
 const h=g.heroes[0],roads=[];for(const p of [g.plots.filter(p=>p.kind==='mill').at(-1),g.plots.find(p=>p.kind==='mine')]){
 const dest=[p.x-1+.5,p.z+.5];g.exec({t:'horder',p:0,k:'move',x:dest[0],z:dest[1]});
 let ticks=0;while(ticks++<2700&&Math.hypot(h.x-dest[0],h.z-dest[1])>1)g.update(1/30);
 assert.ok(ticks<2700,p.kind);roads.push([p.kind,+(ticks/30).toFixed(2)]);}
 console.log('full colony mill → mine route, seconds:',roads);
});
test('old P08 snapshots keep legacy plots',()=>{const g=setup(),s=g.snapshot();delete s.orchard;s.plots=s.plots.filter(p=>p.id<20);
 const r=new Game(g.map,'normal','scott',s,l.id,'campaign');assert.equal(r.plots.length,19);});
test('paid frost-door section stands again independently after combat destruction',()=>{
 const g=setup(),p=g.plots.find(p=>p.ruinSection&&p.gate),h=g.heroes[0];
 h.x=p.cx;h.z=p.cz+1;const cmd={t:'restoreRuin',id:p.id,p:0};g.exec(cmd);
 const old=g.buildings.find(b=>b.plotId===p.id);assert.ok(g.gateIds.has(old.id));
 g._destroyBuilding(old,true);assert.ok(p.ruined);const price=g.plotAction(p).cost,gold=g.gold;
 g.exec(cmd);const again=g.buildings.find(b=>b.plotId===p.id);assert.ok(again&&g.gateIds.has(again.id));assert.equal(p.ruined,false);assert.equal(gold-g.gold,price);
 assert.ok(g.plots.filter(v=>v.ruinSection&&v.id!==p.id).every(v=>v.tier===0));
});
