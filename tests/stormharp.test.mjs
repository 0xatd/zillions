import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';
import {Game} from '../src/game.js';import {TerrainField} from '../src/terrain.js';
import test from 'node:test';import assert from 'node:assert/strict';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID);
function setup(){const m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(m.sites.findIndex(s=>s.referenceId==='P03'));return g;}
test('Windward shutter: one paid section; independent ruins persist, ranged troop boards and shoots an approaching enemy',()=>{
 const g=setup(),p=g.plots.find(p=>p.ruinSection&&p.wallWalk.length),h=g.heroes[0],m=g.map;h.x=p.cx+1;h.z=p.cz;
 const old=g.gold;g.exec({t:'restoreRuin',id:p.id,p:0});assert.equal(old-g.gold,g.tierDef(p,1).cost);
 const restored=new Game(m,'normal','scott',g.snapshot(),l.id,'campaign');assert.deepEqual(restored.plots.filter(p=>p.ruinSection&&p.tier).map(p=>p.id),[p.id]);
 g.setStance('defend');let u;for(let i=0;i<1500&&!u;i++){g.update(1/30);u=g.units.find(u=>u.deck?.climb===1);}
 assert.ok(u);const enemy=g._spawnZombie('brute',u.x-4,u.z,true,true),initial=enemy.hp;let shot;
 for(let i=0;i<180&&!shot;i++){g.events=[];g.update(1/30);shot=g.events.find(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2);}
 assert.ok(shot);assert.ok(enemy.hp<initial);assert.equal(g.buildings.some(b=>b.kind==='tower'),false);
});
test('full P03 still admits a hero from keep to sheltered timber mill and exposed western mine',()=>{
 const g=setup();for(const p of g.plots.filter(p=>!p.tier))g._construct(p,true);
 const h=g.heroes[0],roads=[];for(const p of [g.plots.find(p=>p.kind==='mill'),g.plots.find(p=>p.kind==='mine')]){
 const dest=[p.x-1+.5,p.z+.5];g.exec({t:'horder',p:0,k:'move',x:dest[0],z:dest[1]});
 let ticks=0;while(ticks++<2700&&Math.hypot(h.x-dest[0],h.z-dest[1])>1)g.update(1/30);
 assert.ok(ticks<2700,p.kind);roads.push([p.kind,+(ticks/30).toFixed(2)]);}
 console.log('full colony mill → mine route, seconds:',roads);
});
test('old P03 snapshots keep legacy plots',()=>{const g=setup(),s=g.snapshot();delete s.harpSections;s.plots=s.plots.filter(p=>p.id<20);
 const r=new Game(g.map,'normal','scott',s,l.id,'campaign');assert.equal(r.plots.length,19);});
