import test from 'node:test';import assert from 'node:assert/strict';
import {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),i=m.sites.findIndex(s=>s.referenceId==='P04');
function setup(legacy=false){const g=new Game(m,'normal','scott',null,l.id,'campaign');if(legacy)g.stormglass=false;g.foundCity(i);return g;}
test('two gate points and nine curtains do not occupy the existing nineteen plots; salt concession is a separate real mine',()=>{
 const g=setup(),parts=g.plots.filter(p=>p.ruinSection);assert.equal(parts.length,11);assert.equal(parts.filter(p=>p.gate).length,2);
 const used=new Set();for(const p of g.plots)for(let j=0;j<p.size;j++)for(let k=0;k<p.size;k++){const key=(p.x+k)+','+(p.z+j);assert.ok(!used.has(key),key);used.add(key);assert.ok(m.isWalkable(p.x+k,p.z+j));}
 const mine=g.plots.find(p=>p.stormglassLanding),h=g.heroes[0];assert.equal(mine.tier,0);const gold=g.gold;g.exec({t:'horder',p:0,k:'move',x:mine.cx,z:mine.cz});
 for(let k=0;k<1600&&g.buildTargetFor(h)?.plot!==mine;k++)g.update(1/30);assert.equal(g.buildTargetFor(h)?.plot.id,mine.id);
 g.exec({t:'raise',id:mine.id,p:0});for(let k=0;k<1000&&!mine.tier;k++)g.update(1/30);assert.equal(mine.tier,1);assert.ok(g.gold<gold);assert.ok(g.buildings.some(b=>b.plotId===mine.id&&b.kind==='mine'));
});
test('one paid parapet mounts a rifleman who hits an attacker from deck height; the wicket remains open',()=>{
 const g=setup(),p=g.plots.find(p=>p.ruinSection&&p.wallWalk.length&&p.x===330&&p.z===71),h=g.heroes[0];h.x=p.cx-1;h.z=p.cz;
 const before=g.gold;g.exec({t:'restoreRuin',p:0,id:p.id});g.exec({t:'restoreRuin',p:0,id:p.id});assert.equal(g.gold,before-g.tierDef(p,1).cost);assert.equal(g.plots.filter(p=>p.ruinSection&&p.tier).length,1);assert.equal(g.occ[m.idx(330,72)],0);
 g.setStance('defend');const u=g.units.find(u=>u.deck);assert.ok(u);for(let n=0;n<1600&&u.deck?.climb!==1;n++)g._updateUnits(1/30);assert.equal(u.deck.climb,1);
 const z=g._spawnZombie('walker',333.5,71.5,true,true);g.events=[];for(let n=0;n<90;n++)g._updateUnits(1/30);assert.ok(g.events.some(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2));assert.ok(z.hp<z.maxHp);
 const r=new Game(m,'normal','scott',g.snapshot(),l.id,'campaign');assert.equal(r.plots.filter(p=>p.ruinSection&&p.tier).length,1);assert.deepEqual(r.units.find(v=>v.id===u.id).deck,u.deck);
});
test('legacy site retains plot indices and has neither the salt concession nor independent ruins',()=>{
 const g=setup(true),s=g.snapshot();delete s.stormglass;const r=new Game(m,'normal','scott',s,l.id,'campaign');assert.deepEqual(r.plots.map(p=>[p.id,p.x,p.z]),g.plots.map(p=>[p.id,p.x,p.z]));assert.equal(r.plots.length,19);
});
