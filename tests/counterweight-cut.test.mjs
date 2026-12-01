import test from 'node:test';import assert from 'node:assert/strict';
import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),i=m.sites.findIndex(s=>s.referenceId==='P02'),s=m.sites[i];
function game(save){return new Game(m,'normal','scott',save,l.id,'campaign');}
test('ore cut slopes from winding yard to lumber expansion, retains clear plots and two independently paid entrances',()=>{
 const g=game();g.foundCity(i);assert.ok(m.groundY(183,52)>m.groundY(187,65)+1.5);
 const sections=g.plots.filter(p=>p.ruinSection);assert.equal(sections.length,8);assert.equal(sections.filter(p=>p.gate).length,2);
 for(const p of sections){assert.ok(m.isWalkable(p.x,p.z));assert.ok(!g.plots.some(b=>!b.ruinSection&&p.x>=b.x&&p.z>=b.z&&p.x<b.x+b.size&&p.z<b.z+b.size));}
 const p=sections[1],h=g.heroes[0];h.x=p.cx;h.z=p.cz+1;const gold=g.gold,cost=g.tierDef(p,1).cost;g.exec({t:'restoreRuin',id:p.id,p:0});assert.equal(g.gold,gold-cost);assert.equal(sections.filter(s=>s.tier).length,1);const rest=game(g.snapshot());assert.equal(rest.plots.find(b=>b.id===p.id).tier,1);
 const old=game();old.cutSections=false;old.foundCity(i);assert.ok(!game(old.snapshot()).plots.some(p=>p.ruinSection));
});
test('a ranger climbs the southern brake pier and fires into the approach',()=>{
 const g=game();g.foundCity(i);const p=g.plots.find(s=>s.name==='Ore brake · pier 5');g._construct(p,true);g.setStance('defend');
 const u=g.units.find(o=>o.deck);assert.ok(u);for(let n=0;n<1400&&u.deck?.climb!==1;n++)g._updateUnits(1/30);
 assert.equal(u.deck.climb,1);const z=g._spawnZombie('walker',u.x,u.z+3,true,true);for(let n=0;n<100;n++){g._updateUnits(1/30);g._updateZombies?.(1/30);}
 assert.ok(g.events.some(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2));assert.ok(z.hp<z.maxHp);
});
test('both natural entrances independently connect to the occupied keep apron; closing both isolates it',()=>{
 const g=game();g.foundCity(i);
 for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const gates=g.plots.filter(p=>p.ruinSection&&p.gate),origin=[184,55],north=[188,49],south=[187,60];
 function reach(open){
 const q=[origin],v=new Set([String(origin)]);for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const k=[x+dx,z+dz],id=g.occ[m.idx(...k)];if(v.has(String(k))||Math.abs(k[0]-184)>30||Math.abs(k[1]-53)>25||!m.isWalkable(...k)||id&&!open.some(p=>p.x===k[0]&&p.z===k[1]))continue;q.push(k);v.add(String(k));}}return v;}
 const shut=reach([]);assert.ok(!shut.has(String(north))&&!shut.has(String(south)));
 assert.ok(reach([gates[0]]).has(String(north)));assert.ok(reach([gates[1]]).has(String(south)));
 for(const [gate,target]of [[gates[0],north],[gates[1],south]])for(const actor of [g.heroes[0],g.units.find(u=>!u.hero)]){
 actor.x=184.5;actor.z=55.5;delete actor._path;let used=false;
 for(let t=0;t<1000;t++){const dx=target[0]+.5-actor.x,dz=target[1]+.5-actor.z,d=Math.hypot(dx,dz);if(d<.41)break;
 g._moveActor(actor,dx/d,dz/d,4,1/30,target[0]+.5,target[1]+.5,!actor.hero);
 used ||= (actor.x|0)===gate.x&&(actor.z|0)===gate.z;}
 assert.ok(used,gate.name+' not traversed');assert.ok(Math.hypot(actor.x-target[0]-.5,actor.z-target[1]-.5)<.41);}

});
test('pre-alignment Cut snapshots keep restored northern pieces on their original row',()=>{
 const g=game();g.cutNorthThroat=false;g.foundCity(i);const gate=g.plots.find(p=>p.name==='Cable throat · gate');
 assert.equal(gate.z,49);g._construct(gate,true);const save=g.snapshot();delete save.cutNorthThroat;
 const r=game(save),p=r.plots.find(p=>p.name===gate.name);assert.equal(p.z,49);assert.equal(p.tier,1);assert.equal(p.id,gate.id);
});
