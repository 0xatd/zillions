import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
import {stateHash} from '../src/lockstep-hash.js';
import {tickOccupation} from '../src/castle-occupation.js';
import {placeCrewAtWork} from '../src/builders.js';
test('automatic home, expansion and recapture all use one 15s neutral hold; disconnected state resumes, contested/death/departure and secondary-center survival',()=>{
 enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:0}),party=['scott','danny','john'],make=s=>new Game(map,'normal',party,s,l.id,'battle-or-ally',{rngSeed:428});
 let g=make();g.zombies=[];const S=['P01','P13','P14','P08'].map(id=>map.sites.findIndex(s=>s.referenceId===id)),wave=(sec)=>{for(let i=0;i<sec*2;i++)tickOccupation(g,.5);};
 const arrive=(p,s)=>Object.assign(g.heroes[p],{x:map.sites[s].x,z:map.sites[s].z+3});
 const starts=g.heroes.map(h=>({x:h.x,z:h.z}));const leave=p=>Object.assign(g.heroes[p],starts[p]);
 party.forEach((_,p)=>leave(p));arrive(0,S[0]);const start=g.goldFor(0);
 g.exec({t:'found',p:0,s:S[0]});assert.equal(g.hqFor(0),null);wave(5);assert.equal(g.captureStatus(0).progress,5);
 arrive(1,S[0]);wave(20);assert.equal(g.captureStatus(0).state,'contested');assert.equal(g.captureStatus(0).progress,5);
 leave(1);wave(3);assert.equal(g.captureStatus(0).progress,8);const hash=stateHash(g);g=make(g.snapshot());assert.equal(stateHash(g),hash);
 leave(0);wave(1);arrive(0,S[0]);assert.equal(g.captureStatus(0).progress,0);wave(4);g.heroes[0].dead=true;wave(1);g.heroes[0].dead=false;assert.equal(g.captureStatus(0).progress,0);
 wave(14);assert.equal(g.hqFor(0),null);wave(1);assert.ok(g.hqFor(0));assert.equal(g.goldFor(0),start);
 arrive(1,S[1]);arrive(2,S[2]);wave(15);assert.ok(g.hqFor(1));assert.ok(g.hqFor(2));
 // Even an uncontested attacker alone at an undefended enemy-owned capital accumulates nothing.
 arrive(1,S[0]);wave(30);assert.equal(g.captureStatus(1).state,'enemy');assert.equal(g.castleCapture[S[0]],undefined);
 arrive(1,S[1]);arrive(0,S[3]);const troops=g.units.length;g.exec({t:'expandBase',s:S[3],p:0});assert.equal(g.expansionAt(S[3]),null);
 wave(14);assert.equal(g.expansionAt(S[3]),null);wave(1);assert.equal(g.expansionAt(S[3]).ownerSeat,0);assert.equal(g.goldFor(0),start);assert.equal(g.units.length,troops);
 // Direct siege damage isolates ownership from path/combat noise; separate integration test covers commanded ranged raids.
 const old=g.hqFor(0);g._damageBuilding(old,old.hp);g.update(1/30);
 assert.equal(g.over,false);assert.equal(g.castleRelations.alive,7);assert.equal(g.hqFor(0).expansionSite,S[3]);
 assert.equal(g.expansionAt(S[0]).state,'ruined');
 g=make(g.snapshot());assert.equal(g.hqFor(0).expansionSite,S[3]);
 arrive(1,S[0]);wave(3);assert.equal(g.captureStatus(1).state,'contested'); // surviving old home garrison
 for(const u of g.units)if(!u.hero&&u.ownerSeat===0){u.x=map.sites[S[3]].x;u.z=map.sites[S[3]].z;}
 wave(14);assert.equal(g.expansionAt(S[0]).state,'ruined');wave(1);assert.equal(g.expansionAt(S[0]).ownerSeat,1);
 const held=g.expansionAt(S[0]);assert.equal(held.lastOwner,0);
 const after=g.snapshot();g=make(after);assert.equal(g.expansionAt(S[0]).ownerSeat,1);assert.equal(g.hqFor(0).expansionHall,true);
});
test('equal 56 gold development, automatic capture: compare home upgrade with a held and a lost developed outpost',()=>{
 enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:0}),party=['scott','danny'],make=s=>new Game(map,'normal',party,s,l.id,'battle-or-ally',{rngSeed:611});
 const base=make(),home=0,other=1,annex=map.sites.findIndex(s=>s.referenceId==='P08');
 function arrive(g,p,s){Object.assign(g.heroes[p],{x:map.sites[s].x,z:map.sites[s].z+3});}
 base.zombies=[];arrive(base,0,home);arrive(base,1,other);tickOccupation(base,15);
 const snap=base.snapshot(),tall=make(snap),wide=make(snap),lost=make(snap);
 function buy(g,plot){const h=g.heroes[0];h.x=plot.cx;h.z=plot.cz;assert.equal(g.buildTargetFor(h)?.plot.id,plot.id);g.exec({t:'raise',p:0,id:plot.id});assert.ok(plot.work);assert.equal(placeCrewAtWork(g,g.commanderBases?.[0]?.crew||g.builders,plot),true);g._updatePlots(20);}
 // Same sim timer/seed/purse. Isolate capture, income and autonomous mustering;
 // deliberately not a measurement of walking time, player skill or victory.
 function run(g,seconds){for(let i=0;i<seconds*2;i++){g.time+=.5;tickOccupation(g,.5);g._updateIncome(.5);g._updateCamps(.5);}}
 buy(tall,tall.plots.find(p=>p.kind==='hq'&&p.ownerSeat===0));run(tall,90);
 for(const g of [wide,lost]){
   arrive(g,0,annex);run(g,35);assert.equal(g.expansionAt(annex).ownerSeat,0);
   for(const kind of ['camp_militia','tower','house'])buy(g,g.plots.find(p=>p.expansionSite===annex&&p.kind===kind));
   if(g===lost){const hall=g.buildings.find(b=>b.expansionHall);g._damageBuilding(hall,hall.hp);arrive(g,0,home);}
   run(g,55);
 }
 const stats=g=>({spent:g.stats.spent,gold:g.goldFor(0),homeHp:g.hqFor(0).maxHp,troops:g.units.filter(u=>!u.dead&&u.ownerSeat===0).length});
 const out={tall:stats(tall),held:stats(wide),raided:stats(lost)};
 for(const row of Object.values(out))assert.equal(row.spent,56);
 assert.ok(out.tall.homeHp>out.held.homeHp);assert.ok(out.held.troops>out.tall.troops);assert.ok(out.held.gold>out.raided.gold);assert.ok(out.held.troops>out.raided.troops);
 console.log('automatic capture, 90s development fixture',JSON.stringify(out));
});
