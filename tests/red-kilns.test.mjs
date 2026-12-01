import test from 'node:test';import assert from 'node:assert/strict';
import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),i=m.sites.findIndex(s=>s.referenceId==='P20');
const game=save=>new Game(m,'normal','scott',save,l.id,'campaign');
test('eleven individually purchased dikes and floodgates fit the saltworks; old saves retain their lots',()=>{
 const g=game();g.foundCity(i);const parts=g.plots.filter(p=>p.ruinSection);assert.equal(parts.length,11);assert.equal(parts.filter(p=>p.gate).length,2);const all=new Set();
 for(const p of g.plots){const footprint=p.tiles||Array.from({length:p.size*p.size},(_,i)=>[p.x+i%p.size,p.z+Math.floor(i/p.size)]);for(const [x,z]of footprint){const k=[x,z].join(':');assert.ok(m.isWalkable(x,z),'blocked '+k);assert.ok(!all.has(k),p.name+' overlap '+k);all.add(k);}}
 const h=g.heroes[0],p=parts[6];h.x=p.cx+.9;h.z=p.cz;const start=g.stats.spent;g.exec({t:'restoreRuin',p:0,id:p.id});assert.equal(g.stats.spent-start,g.tierDef(p,1).cost);assert.equal(parts.filter(p=>p.tier).length,1);assert.equal(game(g.snapshot()).plots.find(q=>q.id===p.id).tier,1);
 const old=game();old.redKilns=false;old.foundCity(i);assert.ok(!game(old.snapshot()).plots.some(p=>p.ruinSection||p.kilnGun));
});
test('two saltwork gates seal the full yard and permit a real hero and troop sortie when open',()=>{
 const g=game();g.foundCity(i);for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const gates=g.plots.filter(p=>p.gate),start=[334,269],north=[328,268],south=[336,279],west=[335,259];
 function reach(open){const q=[start],seen=new Set([String(start)]);for(let n=0;n<q.length;n++){const[x,z]=q[n];for(const[dx,dz]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const a=[x+dx,z+dz],k=String(a);if(seen.has(k)||Math.abs(a[0]-338)>30||Math.abs(a[1]-269)>25||!m.isWalkable(...a)||g.occ[m.idx(...a)]&&!open.some(p=>p.arch.some(t=>String(t)===k)))continue;q.push(a);seen.add(k);}}return seen;}
 const closed=reach([]);assert.ok(!closed.has(String(north))&&!closed.has(String(south))&&!closed.has(String(west)));
 for(const [p,t]of [[gates[0],north],[gates[1],south]]){assert.ok(reach([p]).has(String(t)),p.name);for(const u of [g.heroes[0],g.units[0]]){
 u.x=start[0]+.5;u.z=start[1]+.5;delete u._path;let crossed=false;
 for(let j=0;j<1000;j++){const dx=t[0]+.5-u.x,dz=t[1]+.5-u.z,d=Math.hypot(dx,dz);if(d<.44)break;
 g._moveActor(u,dx/d,dz/d,4,1/30,t[0]+.5,t[1]+.5,!u.hero);crossed ||=p.arch.some(([x,z])=>x===(u.x|0)&&z===(u.z|0));}
 assert.ok(crossed,p.name+' not traversed');assert.ok(Math.hypot(t[0]+.5-u.x,t[1]+.5-u.z)<.44);
 }}
});
test('a defending marksman fires off the salt dike without a gun tower',()=>{
 const g=game();g.foundCity(i);const p=g.plots.find(p=>p.name==='Raker · low dike');g._construct(p,true);g.setStance('defend');const u=g.units.find(o=>o.deck);assert.ok(u);
 for(let n=0;n<1000&&u.deck?.climb!==1;n++)g._updateUnits(1/30);assert.equal(u.deck.climb,1);const z=g._spawnZombie('walker',u.x-3,u.z,true,true);g.events=[];
 for(let n=0;n<80;n++){g._updateUnits(1/30);g._updateZombies(1/30);}assert.ok(g.events.some(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2));assert.ok(z.hp<z.maxHp);
});
import {KILN_WAYS} from '../src/castle-red-kilns.js';
test('after build-out, haulers can follow each graded road through its gate to a paying resource apron',()=>{
 const g=game();g.foundCity(i);for(const p of g.plots)if(!p.tier)g._construct(p,true);
 for(const [key,way]of Object.entries({salt:KILN_WAYS.salt,fuel:KILN_WAYS.fuel,eastMill:[...KILN_WAYS.fuel.slice(0,6),...KILN_WAYS.eastMill]})){const route=key==='salt'?[...way].reverse():way,gate=g.plots.find(p=>p.name===({salt:'Raker Gate',fuel:'Timber Gate',eastMill:'Timber Gate'}[key])),h=g.heroes[0];[h.x,h.z]=route[0];delete h._path;let passed=false;
 for(const [x,z]of route.slice(1)){for(let n=0;n<260;n++){const dx=x-h.x,dz=z-h.z,d=Math.hypot(dx,dz);if(d<.35)break;g._moveActor(h,dx/d,dz/d,4,1/30,x,z);passed ||= gate.arch.some(([a,b])=>a===(h.x|0)&&b===(h.z|0));}assert.ok(Math.hypot(x-h.x,z-h.z)<.35,key+' blocked at '+[x,z]);}
 assert.ok(passed,key+' avoided its gate');assert.ok(g.plots.some(p=>p.kind===(key==='salt'?'mine':'mill')&&Math.hypot(h.x-p.cx,h.z-p.cz)<2.40),key+' route ended short of resource');}
});
import {KILN_FEED} from '../src/castle-red-kilns.js';
test('the last ore cart can reach the kiln mouth behind a fully occupied keep; the sea end stays closed',()=>{
 const g=game();g.foundCity(i);for(const p of g.plots)if(!p.tier)g._construct(p,true);const u=g.units[0];[u.x,u.z]=KILN_FEED[0];
 for(const [x,z]of KILN_FEED.slice(1)){for(let n=0;n<260;n++){const dx=x-u.x,dz=z-u.z,d=Math.hypot(dx,dz);if(d<.32)break;g._moveActor(u,dx/d,dz/d,4,1/30,x,z,true);}assert.ok(Math.hypot(x-u.x,z-u.z)<.32,'cart stranded at '+[x,z]);}
 assert.ok(!m.isWalkable(346,263)&&!m.isWalkable(346,268)&&!m.isWalkable(353,268));
});
test('paid battlefield repair fills only missing levee cells without replacing the surviving masonry',()=>{
 const g=game();g.foundCity(i);const p=g.plots.find(p=>p.name==='Timber · drying sill'),h=g.heroes[0];h.x=p.cx;h.z=p.cz-1;g.exec({t:'restoreRuin',p:0,id:p.id});const cells=g.buildings.filter(b=>b.plotId===p.id),[broken,...survivors]=cells;
 g._damageBuilding(broken,broken.hp+1);const cost=g.plotAction(p).cost,spent=g.stats.spent,hp=survivors[0].hp;g.exec({t:'restoreRuin',p:0,id:p.id});assert.equal(g.stats.spent-spent,cost);assert.ok(!p.ruined);assert.equal(g.buildings.filter(b=>b.plotId===p.id).length,cells.length);assert.ok(survivors.every(b=>g.buildings.includes(b)));assert.equal(survivors[0].hp,hp);assert.notEqual(g.occ[m.idx(broken.x,broken.z)],broken.id);
});
