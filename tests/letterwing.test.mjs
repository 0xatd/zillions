import test from 'node:test';import assert from 'node:assert/strict';
import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),i=m.sites.findIndex(s=>s.referenceId==='P26');
const game=save=>new Game(m,'normal','scott',save,l.id,'campaign');
test('thirteen paid storm shutters preserve the airfield lots; old saves retain their lots',()=>{
 const g=game();g.foundCity(i);const parts=g.plots.filter(p=>p.ruinSection);assert.equal(parts.length,13);assert.equal(parts.filter(p=>p.gate).length,3);const all=new Set();
 for(const p of g.plots){const footprint=p.tiles||Array.from({length:p.size*p.size},(_,i)=>[p.x+i%p.size,p.z+Math.floor(i/p.size)]);for(const [x,z]of footprint){const k=[x,z].join(':');assert.ok(m.isWalkable(x,z),'blocked '+k);assert.ok(!all.has(k),p.name+' overlap '+k);all.add(k);}}
 const h=g.heroes[0],p=parts[6];h.x=p.cx+.9;h.z=p.cz;const start=g.stats.spent;g.exec({t:'restoreRuin',p:0,id:p.id});assert.equal(g.stats.spent-start,g.tierDef(p,1).cost);assert.equal(parts.filter(p=>p.tier).length,1);assert.equal(game(g.snapshot()).plots.find(q=>q.id===p.id).tier,1);
 const old=game();old.letterwing=false;old.foundCity(i);assert.ok(!game(old.snapshot()).plots.some(p=>p.ruinSection||p.wingGun));
});
test('three field gates seal the full yard and permit a real hero and troop sortie when open',()=>{
 const g=game();g.foundCity(i);for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const gates=g.plots.filter(p=>p.gate),start=[298,183],north=[298,174],south=[299,192],west=[283,183];
 function reach(open){const q=[start],seen=new Set([String(start)]);for(let n=0;n<q.length;n++){const[x,z]=q[n];for(const[dx,dz]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const a=[x+dx,z+dz],k=String(a);if(seen.has(k)||Math.abs(a[0]-296)>30||Math.abs(a[1]-182)>25||!m.isWalkable(...a)||g.occ[m.idx(...a)]&&!open.some(p=>p.arch.some(t=>String(t)===k)))continue;q.push(a);seen.add(k);}}return seen;}
 const closed=reach([]);assert.ok(!closed.has(String(north))&&!closed.has(String(south))&&!closed.has(String(west)));
 for(const [p,t]of [[gates[0],west],[gates[1],north],[gates[2],south]]){assert.ok(reach([p]).has(String(t)),p.name);for(const u of [g.heroes[0],g.units[0]]){
 u.x=start[0]+.5;u.z=start[1]+.5;delete u._path;let crossed=false;
 for(let j=0;j<1000;j++){const dx=t[0]+.5-u.x,dz=t[1]+.5-u.z,d=Math.hypot(dx,dz);if(d<.44)break;
 g._moveActor(u,dx/d,dz/d,4,1/30,t[0]+.5,t[1]+.5,!u.hero);crossed ||=p.arch.some(([x,z])=>x===(u.x|0)&&z===(u.z|0));}
 assert.ok(crossed,p.name+' not traversed');assert.ok(Math.hypot(t[0]+.5-u.x,t[1]+.5-u.z)<.44);
 }}
});
test('a defending marksman fires off the landing apron without a gun tower',()=>{
 const g=game();g.foundCity(i);const p=g.plots.find(p=>p.name==='Apron · southern sill');g._construct(p,true);g.setStance('defend');const u=g.units.find(o=>o.deck);assert.ok(u);
 for(let n=0;n<1000&&u.deck?.climb!==1;n++)g._updateUnits(1/30);assert.equal(u.deck.climb,1);const z=g._spawnZombie('walker',u.x,u.z+3,true,true);g.events=[];
 for(let n=0;n<80;n++){g._updateUnits(1/30);g._updateZombies(1/30);}assert.ok(g.events.some(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2));assert.ok(z.hp<z.maxHp);
});
test('paid battlefield repair fills only missing levee cells without replacing the surviving masonry',()=>{
 const g=game();g.foundCity(i);const p=g.plots.find(p=>p.name==='Apron · southern sill'),h=g.heroes[0];h.x=p.cx;h.z=p.cz-1;g.exec({t:'restoreRuin',p:0,id:p.id});const cells=g.buildings.filter(b=>b.plotId===p.id),[broken,...survivors]=cells;
 g._damageBuilding(broken,broken.hp+1);const cost=g.plotAction(p).cost,spent=g.stats.spent,hp=survivors[0].hp;g.exec({t:'restoreRuin',p:0,id:p.id});assert.equal(g.stats.spent-spent,cost);assert.ok(!p.ruined);assert.equal(g.buildings.filter(b=>b.plotId===p.id).length,cells.length);assert.ok(survivors.every(b=>g.buildings.includes(b)));assert.equal(survivors[0].hp,hp);assert.notEqual(g.occ[m.idx(broken.x,broken.z)],broken.id);
});
test('all three exterior resource aprons are dry and reachable with all three gates standing',()=>{const g=game();g.foundCity(i);for(const p of g.plots)if(!p.tier)g._construct(p,true);for(const p of g.plots.filter(p=>p.kind==='mill'||p.kind==='mine')){const h=g.heroes[0];[h.x,h.z]=[298.5,183.5];delete h._path;g.exec({t:'horder',p:0,k:'move',x:p.cx,z:p.cz});for(let n=0;n<650&&Math.hypot(h.x-p.cx,h.z-p.cz)>2.5;n++)g.update(1/30);assert.ok(Math.hypot(h.x-p.cx,h.z-p.cz)<2.5,p.name||p.kind);assert.ok(m.groundY(p.cx,p.cz)>.25);}});
import {WING_ROUTES} from '../src/castle-letterwing.js';
test('the shorter stepped runner path and long, wide freight ramp both carry the real hero to the elevated sorting quay after build-out',()=>{
 const g=game();g.foundCity(i);for(const p of g.plots)if(!p.tier)g._construct(p,true);const D={};
 for(const [name,path]of Object.entries(WING_ROUTES)){const h=g.heroes[0];[h.x,h.z]=path[0];delete h._path;let length=0;for(let j=1;j<path.length;j++){const [x,z]=path[j];length+=Math.hypot(path[j-1][0]-x,path[j-1][1]-z);for(let n=0;n<230;n++){const dx=x-h.x,dz=z-h.z,d=Math.hypot(dx,dz);if(d<.33)break;g._moveActor(h,dx/d,dz/d,4,1/30,x,z);}assert.ok(Math.hypot(h.x-x,h.z-z)<.33,name+' blocked at '+[x,z]);}D[name]=length;}
 assert.ok(D.freight>D.runner+3);assert.ok(m.groundY(307.45,184.55)>m.groundY(289.75,182.95)+1.8);
});
