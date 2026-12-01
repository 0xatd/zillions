import test from 'node:test';
import assert from 'node:assert/strict';
import {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById} from '../src/config.js';
import {Game} from '../src/game.js';
import {TerrainField} from '../src/terrain.js';
import {tickOccupation} from '../src/castle-occupation.js';
import {stateHash} from '../src/lockstep-hash.js';
test('four seat-owned fortresses: first guest claim leaves others scouting, contention, treasury, crew and reconnect',()=>{
 enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:0});
 const party=['scott','alexander','danny','john'],make=s=>new Game(map,'normal',party,s,l.id,'campaign',{rngSeed:12});
 let g=make();g.zombies=[];
 function beside(p,s){const h=g.heroes[p],site=map.sites[s];h.x=site.x;h.z=site.z+3;}
 const sites=["P26","P13","P14","played-SW"].map(id=>map.sites.findIndex(s=>s.referenceId===id));
 for(const p of [3,1,2,0]){
   const before=g.heroes.map(h=>[h.x,h.z]);beside(p,sites[p]);g.exec({t:'found',s:sites[p],p});tickOccupation(g,15);
   assert.ok(g.hqFor(p));assert.equal(g.commanderBases[p].site,sites[p]);
   g.heroes.forEach((h,i)=>{if(i!==p)assert.deepEqual([h.x,h.z],before[i]);});
   if(p===3){beside(0,sites[3]);g.exec({t:'found',s:sites[3],p:0});assert.equal(g.canFound(0),true);}
 }
 assert.equal(new Set(g.plots.map(p=>p.id)).size,g.plots.length);
 const occupied=new Map();
 for(const plot of g.plots)if(plot.ownerSeat!=null){
   const tiles=plot.tiles||Array.from({length:plot.size**2},(_,i)=>[plot.x+i%plot.size,plot.z+Math.floor(i/plot.size)]);
   for(const [x,z] of tiles){const k=x+','+z;assert.ok(!occupied.has(k)||occupied.get(k)===plot.ownerSeat);occupied.set(k,plot.ownerSeat);}
 }
 const plot=g.plots.find(q=>q.ownerSeat===1&&q.kind==='house'),h=g.heroes[1],other=g.heroes[3];
 [h.x,h.z]=g.payPoint(plot,h);other.x=h.x;other.z=h.z;
 assert.notEqual(g.buildTargetFor(other)?.plot.ownerSeat,1);assert.equal(g.buildTargetFor(h).plot.ownerSeat,1);
 const start=g.goldFor(1),otherGold=g.goldFor(3);g.exec({t:'raise',id:plot.id,p:1});g._updatePlots(.1);
 assert.ok(g.goldFor(1)<start);assert.equal(g.goldFor(3),otherGold);
 g.exec({t:'unraise',id:plot.id,p:1});g._updatePlots(.1);assert.equal(g.goldFor(1),start);
 g.exec({t:'builderOrder',p:1,s:'fortify'});assert.equal(g.commanderBases[1].crew.order,'fortify');assert.equal(g.commanderBases[0].crew.paused,true);
 g.exec({t:'stance',p:3,s:'attack'});assert.equal(g.stanceFor(3),'attack');assert.equal(g.stanceFor(0),'defend');
 const before=stateHash(g),restored=make(g.snapshot());assert.equal(stateHash(restored),before);
 assert.deepEqual(restored.plots.map(q=>q.id),g.plots.map(q=>q.id));for(let p=0;p<4;p++)assert.equal(restored.hqFor(p).id,g.hqFor(p).id);
 for(let i=0;i<6;i++){g.update(1/30);restored.update(1/30);}assert.equal(stateHash(g),stateHash(restored));
 const old=g.snapshot();
 for(const p of [3,2,1,0]){g._destroyBuilding(g.hqFor(p),true);assert.equal(g.over,p===0);}
 delete old.commanderBases;old.phase='found';old.plots=[];old.buildings=[];old.site=-1;assert.equal(make(old).commanderBases,null);
});
test('rival sim: out-of-sight raid denied, damage only in range, no allied fire, restore during raid, defeat and coalition victory',()=>{
 enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:0});
 const party=['scott','danny','alexander'],make=s=>new Game(map,'normal',party,s,l.id,'battle-or-ally',{rngSeed:836});
 let g=make();
 assert.equal(g.ironRain,null,'Battle or Ally has no campaign Regent book');
 assert.doesNotThrow(()=>g._damageNest(g.nests[0],1e9));
 assert.equal(g.nests[0].alive,false);assert.equal(g.boss,null);
 g.zombies=[];for(const [p,ref] of ['P01','played-SW','P14'].entries()){
   const i=map.sites.findIndex(s=>s.referenceId===ref),s=map.sites[i];g.heroes[p].x=s.x;g.heroes[p].z=s.z+4;g.exec({t:'found',s:i,p});tickOccupation(g,15);assert.ok(g.hqFor(p));
 }
 const raid=(p,to)=>g.exec({t:'horder',k:'attack',p,rival:to,x:0,z:0}),offer=(p,to)=>g.exec({t:'diplomacy',action:'offer',p,to});
 raid(0,1);assert.equal(g.heroes[0].raidSeat??null,null);
 const home=g.hqFor(1),h=g.heroes[0],target=g.heroes[1];
 target.x=home.cx+25;target.z=home.cz+25;
 h.x=home.cx;h.z=home.cz+4;raid(0,1);assert.equal(h.raidSeat,1);
 const old=home.hp;g.update(1/30);assert.ok(home.hp<old);
 g=make(g.snapshot());assert.equal(g.heroes[0].raidSeat,1);assert.equal(g.hqFor(1).hp,home.hp);
 offer(0,1);offer(1,0);assert.equal(g.castleRelations.sides[1],g.castleRelations.sides[0]);const branchHp=g.hqFor(1).hp;g.update(1/30);
 assert.equal(g.heroes[0].raidSeat??null,null);assert.equal(g.hqFor(1).hp,branchHp);assert.equal(g.over,false);
 const rival=g.hqFor(2);g.heroes[0].x=rival.cx;g.heroes[0].z=rival.cz+4;g.heroes[0].cooldown=0;raid(0,2);
 rival.hp=1;g.update(1/30);assert.ok(g.over);assert.ok(g.won);assert.equal(g.castleRelations.alive,3);assert.equal(g.heroes[2].fallen,true);
});
