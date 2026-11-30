import test from 'node:test';import assert from 'node:assert/strict';
import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),i=m.sites.findIndex(s=>s.referenceId==='P13');
const game=save=>new Game(m,'normal','scott',save,l.id,'campaign');
test('the dead engine anchors paid shield sections and two protected bastions; old founding layouts stay unchanged',()=>{
 const g=game();g.foundCity(i);const parts=g.plots.filter(p=>p.ruinSection);assert.equal(parts.length,9);assert.equal(parts.filter(p=>p.gate).length,2);
 for(const p of parts)for(const [x,z]of p.tiles){assert.ok(m.isWalkable(x,z),p.name+' off the yard');assert.ok(!g.plots.some(b=>!b.ruinSection&&x>=b.x&&z>=b.z&&x<b.x+b.size&&z<b.z+b.size),p.name+' overlaps a founding plot');}
 const h=g.heroes[0],p=parts[7];h.x=p.cx;h.z=p.cz-1;const start=g.gold;g.exec({t:'restoreRuin',p:0,id:p.id});assert.equal(g.gold,start-g.tierDef(p,1).cost);assert.equal(parts.filter(p=>p.tier).length,1);assert.equal(game(g.snapshot()).plots.find(q=>q.id===p.id).tier,1);
 const old=game();old.gripWorks=false;old.foundCity(i);assert.ok(!game(old.snapshot()).plots.some(p=>p.ruinSection));
 assert.ok(!game(old.snapshot()).plots.some(p=>p.gripGun));const guns=g.plots.filter(p=>p.gripGun);assert.equal(guns.length,2);for(const gun of guns){const gate=parts.find(p=>p.name===gun.serves);assert.ok(!gun.tier&&Math.hypot(gun.cx-gate.cx,gun.cz-gate.cz)<11);}assert.equal(g.plots.filter(p=>p.gripOutpost).length,2);
 const legacy=game();legacy.gripBastions=false;legacy.foundCity(i);const before=legacy.plots.map(p=>[p.id,p.name,p.x,p.z]);assert.ok(legacy.plots.some(p=>p.name==='Thumb Bastion'));assert.deepEqual(game(legacy.snapshot()).plots.map(p=>[p.id,p.name,p.x,p.z]),before);
 for(const p of g.plots.filter(p=>p.gripGun||p.gripOutpost))for(let x=p.x;x<p.x+p.size;x++)for(let z=p.z;z<p.z+p.size;z++){assert.ok(m.isWalkable(x,z));assert.ok(!g.plots.some(v=>v!==p&&!v.ruinSection&&x>=v.x&&x<v.x+v.size&&z>=v.z&&z<v.z+v.size),p.name+' intersects another building');}
});
test('both gates seal the full yard and permit a real hero and troop sortie when open',()=>{
 const g=game();g.foundCity(i);for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const gates=g.plots.filter(p=>p.gate),start=[108,233],north=[109,226],south=[106,243];
 function reach(open){const q=[start],seen=new Set([String(start)]);for(let n=0;n<q.length;n++){const[x,z]=q[n];for(const[dx,dz]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const a=[x+dx,z+dz],k=String(a);if(seen.has(k)||Math.abs(a[0]-106)>30||Math.abs(a[1]-235)>25||!m.isWalkable(...a)||g.occ[m.idx(...a)]&&!open.some(p=>p.arch.some(t=>String(t)===k)))continue;q.push(a);seen.add(k);}}return seen;}
 const closed=reach([]);assert.ok(!closed.has(String(north))&&!closed.has(String(south)));
 for(const [p,t]of [[gates[0],north],[gates[1],south]]){assert.ok(reach([p]).has(String(t)),p.name);for(const u of [g.heroes[0],g.units[0]]){
 u.x=start[0]+.5;u.z=start[1]+.5;delete u._path;let crossed=false;
 for(let j=0;j<1000;j++){const dx=t[0]+.5-u.x,dz=t[1]+.5-u.z,d=Math.hypot(dx,dz);if(d<.44)break;
 g._moveActor(u,dx/d,dz/d,4,1/30,t[0]+.5,t[1]+.5,!u.hero);crossed ||=p.arch.some(([x,z])=>x===(u.x|0)&&z===(u.z|0));}
 assert.ok(crossed,p.name+' not traversed');assert.ok(Math.hypot(t[0]+.5-u.x,t[1]+.5-u.z)<.44);
 }}
});
test('a defending marksman fires off the snapped span without a gun tower',()=>{
 const g=game();g.foundCity(i);const p=g.plots.find(p=>p.name==='Broken Span · shield 2');g._construct(p,true);g.setStance('defend');const u=g.units.find(o=>o.deck);assert.ok(u);
 for(let n=0;n<1000&&u.deck?.climb!==1;n++)g._updateUnits(1/30);assert.equal(u.deck.climb,1);const z=g._spawnZombie('walker',u.x,u.z-3,true,true);g.events=[];
 for(let n=0;n<80;n++){g._updateUnits(1/30);g._updateZombies(1/30);}assert.ok(g.events.some(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2));assert.ok(z.hp<z.maxHp);
});
import {GRIP_HAUL_WAY} from '../src/castle-last-grip.js';
test('the skid road leads through the lower gate to the mill with all plots occupied',()=>{
 const g=game();g.foundCity(i);for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const h=g.heroes[0];[h.x,h.z]=GRIP_HAUL_WAY[0];delete h._path;
 for(const [x,z]of GRIP_HAUL_WAY.slice(1)){for(let j=0;j<300;j++){const dx=x-h.x,dz=z-h.z,d=Math.hypot(dx,dz);if(d<.4)break;g._moveActor(h,dx/d,dz/d,4,1/30,x,z);}assert.ok(Math.hypot(x-h.x,z-h.z)<.4,'blocked mill aisle at '+[x,z]);}
 assert.ok(g.plots.some(p=>p.kind==='mill'&&Math.hypot(h.x-p.cx,h.z-p.cz)<2.4));
});
