import test from 'node:test';import assert from 'node:assert/strict';
import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),i=m.sites.findIndex(s=>s.referenceId==='P05');
const game=save=>new Game(m,'normal','scott',save,l.id,'campaign');
test('the abandoned landing barge has two independent bulkhead lines and playable expansion terrain',()=>{
 const g=game();g.foundCity(i);const parts=g.plots.filter(p=>p.ruinSection);assert.equal(parts.length,12);assert.equal(parts.filter(p=>p.gate).length,2);
 for(const p of parts)for(const [x,z]of p.tiles){assert.ok(m.isWalkable(x,z),p.name+' off the yard');assert.ok(!g.plots.some(b=>!b.ruinSection&&x>=b.x&&z>=b.z&&x<b.x+b.size&&z<b.z+b.size),p.name+' overlaps a founding plot');}
 const h=g.heroes[0],p=parts[7];h.x=p.cx;h.z=p.cz-1;const start=g.gold;g.exec({t:'restoreRuin',p:0,id:p.id});assert.equal(g.gold,start-g.tierDef(p,1).cost);assert.equal(parts.filter(p=>p.tier).length,1);assert.equal(game(g.snapshot()).plots.find(q=>q.id===p.id).tier,1);
 const old=game();old.keelSections=false;old.foundCity(i);assert.ok(!game(old.snapshot()).plots.some(p=>p.ruinSection));
 assert.ok(m.groundY(150,75)>m.groundY(154,99)+1.5);
});
test('both gates seal the full yard and permit a real hero and troop sortie when open',()=>{
 const g=game();g.foundCity(i);for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const gates=g.plots.filter(p=>p.gate),start=[150,91],north=[151,84],south=[152,95];
 function reach(open){const q=[start],seen=new Set([String(start)]);for(let n=0;n<q.length;n++){const[x,z]=q[n];for(const[dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const a=[x+dx,z+dz],k=String(a);if(seen.has(k)||Math.abs(a[0]-148)>30||Math.abs(a[1]-89)>25||!m.isWalkable(...a)||g.occ[m.idx(...a)]&&!open.some(p=>p.arch.some(t=>String(t)===k)))continue;q.push(a);seen.add(k);}}return seen;}
 const closed=reach([]);assert.ok(!closed.has(String(north))&&!closed.has(String(south)));
 for(const [p,t]of [[gates[0],north],[gates[1],south]]){assert.ok(reach([p]).has(String(t)),p.name);for(const u of [g.heroes[0],g.units[0]]){
 u.x=start[0]+.5;u.z=start[1]+.5;delete u._path;let crossed=false;
 for(let j=0;j<1000;j++){const dx=t[0]+.5-u.x,dz=t[1]+.5-u.z,d=Math.hypot(dx,dz);if(d<.44)break;
 g._moveActor(u,dx/d,dz/d,4,1/30,t[0]+.5,t[1]+.5,!u.hero);crossed ||=p.arch.some(([x,z])=>x===(u.x|0)&&z===(u.z|0));}
 assert.ok(crossed,p.name+' not traversed');assert.ok(Math.hypot(t[0]+.5-u.x,t[1]+.5-u.z)<.44);
 }}
});
test('boarding a section of the southern hull allows a defender to shoot outside without towers',()=>{
 const g=game();g.foundCity(i);const p=g.plots.find(p=>p.name==='Slip Gate · bulkhead 4');g._construct(p,true);g.setStance('defend');const u=g.units.find(o=>o.deck);assert.ok(u);
 for(let n=0;n<1000&&u.deck?.climb!==1;n++)g._updateUnits(1/30);assert.equal(u.deck.climb,1);const z=g._spawnZombie('walker',u.x,u.z+3,true,true);g.events=[];
 for(let n=0;n<80;n++){g._updateUnits(1/30);g._updateZombies(1/30);}assert.ok(g.events.some(e=>e.type==='shot'&&e.fromId===u.id&&e.fy>2));assert.ok(z.hp<z.maxHp);
});
import {KEEL_SERVICE_WAY} from '../src/castle-hollow-keel.js';
test('launch floor visibly descends between real upper banks; working towpath reaches the mill with the yard occupied',()=>{
 const heights=[3,7,11,15,19,23,27].map(t=>m.groundY(134+.94*t,86.7+.341*t));
 assert.ok(heights[0]-heights.at(-1)>3.8);
 for(let i=1;i<heights.length;i++)assert.ok(heights[i-1]>heights[i]+.1);
 const x=134+.94*7,z=86.7+.341*7;assert.ok(m.groundY(x+1,z-3)>heights[1]+1.2);assert.ok(m.groundY(x-1,z+3)>heights[1]+.65);
 const g=game();g.foundCity(i);for(const p of g.plots)if(!p.tier)g._construct(p,true);
 const h=g.heroes[0];[h.x,h.z]=KEEL_SERVICE_WAY[0];delete h._path;
 for(const [X,Z] of KEEL_SERVICE_WAY.slice(1)){for(let n=0;n<300;n++){
 const dx=X-h.x,dz=Z-h.z,d=Math.hypot(dx,dz);if(d<.36)break;
 g._moveActor(h,dx/d,dz/d,4,1/30,X,Z);}
 assert.ok(Math.hypot(X-h.x,Z-h.z)<.36,'blocked towpath near '+[X,Z]);}
 const mill=g.plots.find(p=>p.kind==='mill'&&p.cz>90);
 assert.ok(Math.hypot(h.x-mill.cx,h.z-mill.cz)<2.3);
});
