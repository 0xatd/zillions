import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
import {stateHash} from '../src/lockstep-hash.js';
import {castleSideResult} from '../src/castle-relations.js';
import {placeCrewAtWork} from '../src/builders.js';
test('previous charter-format save retains its equal 56-gold opening: stone keep vs held/raided annex; defended takeover, contention, restore',()=>{
 enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:0}),party=['scott','danny','john'];
 const make=s=>new Game(map,'normal',party,s,l.id,'battle-or-ally',{rngSeed:973});
 const sites=['P01','played-SW','P14','P08','P16'].map(id=>map.sites.findIndex(s=>s.referenceId===id));
 function arrive(g,p,s){g.heroes[p].x=map.sites[s].x;g.heroes[p].z=map.sites[s].z+3;}
 const previous=make().snapshot();delete previous.castleCapture;
 const fixture=make(previous);for(let i=0;i<3;i++){arrive(fixture,i,sites[i]);fixture.exec({t:'found',p:i,s:sites[i]});}
 // Isolate the economy and production clocks; known seed, no combat except
 // the explicit raid. This is not a timed network match or win-rate estimate.
 fixture.zombies=[];const snap=fixture.snapshot(),s=sites[3];
 function buy(g,p,s){g.exec({t:'expandBase',p,s});}
 const units=g=>g.units.filter(u=>u.ownerSeat===0&&!u.dead).length;
 const tall=make(snap),wide=make(snap),raided=make(snap);
 const hero=tall.heroes[0],hq=tall.hqFor(0),before=tall.goldFor(0);
 hero.x=hq.cx;hero.z=hq.cz+2;assert.equal(tall.buildTargetFor(hero).plot.kind,'hq');
 tall.exec({t:'raise',id:hq.plotId,p:0});
 const keepPlot=tall.plots.find(p=>p.id===hq.plotId);
 assert.equal(placeCrewAtWork(tall,tall.commanderBases[0].crew,keepPlot),true);
 tall._updatePlots(20);assert.equal(tall.goldFor(0),before-56);
 for(const g of [wide,raided]){
   arrive(g,0,s);const count=units(g);assert.equal(g.expansionQuote(0,s).goldCost,56);buy(g,0,s);buy(g,0,s);
   assert.equal(g.goldFor(0),before-56);assert.equal(g.expansionAt(s).ownerSeat,0);assert.equal(units(g),count);
 }
 const cycle=(g,n)=>{for(let i=0;i<n*2;i++){g.time+=.5;g._updateIncome(.5);g._updateCamps(.5);}};
 const firstHall=raided.buildings.find(b=>b.expansionHall);const victimKeep=raided.hqFor(0).hp;
 arrive(raided,1,s);raided.exec({t:'horder',p:1,k:'attack',x:firstHall.cx,z:firstHall.cz,rival:0,site:s});
 assert.equal(raided.heroes[1].raidSite,s);firstHall.hp=1;raided.update(1/30);
 assert.equal(raided.expansionAt(s).state,'ruined');assert.equal(raided.expansionAt(s).lastOwner,0);assert.equal(raided.hqFor(0).hp,victimKeep);assert.equal(castleSideResult(raided.castleRelations),null);
 const income=wide.commanderBases[0];cycle(wide,19);cycle(raided,19);
 assert.equal(wide.goldFor(0),raided.goldFor(0));assert.equal(units(wide),units(raided));
 cycle(wide,71);cycle(raided,71);cycle(tall,90);
 assert.ok(wide.goldFor(0)>raided.goldFor(0));assert.ok(tall.goldFor(0)>wide.goldFor(0));
 assert.ok(tall.hqFor(0).maxHp>wide.hqFor(0).maxHp);assert.ok(units(wide)>units(tall));assert.equal(units(raided),units(tall));
 console.log(JSON.stringify({openingSeconds:90,cost:56,tall:{gold:tall.goldFor(0),homeHp:tall.hqFor(0).maxHp,troops:units(tall)},held:{gold:wide.goldFor(0),homeHp:wide.hqFor(0).maxHp,troops:units(wide)},raided:{gold:raided.goldFor(0),homeHp:raided.hqFor(0).maxHp,troops:units(raided)}}));
 assert.match(raided.expansionQuote(1,s).blockedReason,/Contested/);const old=raided.goldFor(1);buy(raided,1,s);assert.equal(raided.goldFor(1),old);
 arrive(raided,0,sites[0]); // old defender withdraws
 for(const [p,to]of [[1,2],[2,1]])raided.exec({t:'diplomacy',p,to,action:'offer'});
 arrive(raided,2,s);const allyGold=raided.goldFor(2);buy(raided,1,s);buy(raided,2,s); // shared-window order
 assert.equal(raided.expansionAt(s).ownerSeat,1);assert.equal(raided.goldFor(1),old-56);assert.equal(raided.goldFor(2),allyGold);assert.equal(raided.canFound(1),false);
 assert.match(raided.expansionQuote(2,s).blockedReason,/Allied/);
 const restored=make(raided.snapshot());assert.equal(stateHash(restored),stateHash(raided));
 assert.equal(restored.buildings.filter(b=>b.expansionHall).length,1);assert.equal(restored.buildings.find(b=>b.expansionHall).ownerSeat,1);
 arrive(wide,0,sites[4]);cycle(wide,120);buy(wide,0,sites[4]);assert.equal(wide.castleExpansions.filter(e=>e.ownerSeat===0).length,2);
});
test('outpost raid must breach an armed local tower before the hall; recharter does not inherit the fallen garrison',()=>{
 enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:0}),party=['scott','danny'];
 const previous=new Game(map,'normal',party,null,l.id,'battle-or-ally',{rngSeed:72}).snapshot();delete previous.castleCapture;
 const g=new Game(map,'normal',party,previous,l.id,'battle-or-ally',{rngSeed:72}),s=map.sites.findIndex(x=>x.referenceId==='P08');
 for(const [p,i] of [[0,0],[1,1]]){Object.assign(g.heroes[p],{x:map.sites[i].x,z:map.sites[i].z+3});g.exec({t:'found',s:i,p});}
 g.zombies=[];
 const arm=(p,x,z)=>Object.assign(g.heroes[p],{x,z,cooldown:0});
 arm(0,map.sites[s].x,map.sites[s].z+3);g.exec({t:'expandBase',s,p:0});g.time+=21;
 const tp=g.plots.find(q=>q.expansionSite===s&&q.kind==='tower');assert.ok(tp);
 g._construct(tp,true);const tower=g.buildings.find(b=>b.plotId===tp.id),hall=g.buildings.find(b=>b.expansionHall);const hp=hall.hp;tower.hp=1;
 arm(1,tower.cx,tower.cz+2);g.exec({t:'horder',k:'attack',p:1,rival:0,site:s,x:hall.cx,z:hall.cz});
 g.update(1/30);assert.equal(tower.alive,false);assert.equal(hall.hp,hp);assert.equal(g.expansionAt(s).ownerSeat,0);
 arm(1,hall.cx,hall.cz+2);hall.hp=1;g.update(1/30);assert.equal(g.expansionAt(s).state,'ruined');assert.ok(g.hqFor(0));assert.equal(g.over,false);
});

test('an expansion hall and its barracks reinforce the expansion walls until the hall falls', () => {
  const level = levelById(CASTLE_FLAGSHIP_ID);
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: 0 });
  const party = ['scott', 'danny'];
  const make = snapshot => new Game(map, 'normal', party, snapshot, level.id, 'battle-or-ally', { rngSeed: 314 });
  const preOccupation = make().snapshot();
  delete preOccupation.castleCapture;
  const game = make(preOccupation);
  const homeSite = map.sites.findIndex(site => site.referenceId === 'P01');
  const rivalSite = map.sites.findIndex(site => site.referenceId === 'played-SW');
  const forwardSite = map.sites.findIndex(site => site.referenceId === 'P08');
  const place = (player, site) => Object.assign(game.heroes[player], { x: map.sites[site].x, z: map.sites[site].z + 3 });
  place(0, homeSite);
  place(1, rivalSite);
  game.exec({ t: 'found', s: homeSite, p: 0 });
  game.exec({ t: 'found', s: rivalSite, p: 1 });
  game.zombies = [];
  place(0, forwardSite);
  game.exec({ t: 'expandBase', s: forwardSite, p: 0 });
  game.time += 21;

  const walls = game.plots.filter(plot => plot.expansionSite === forwardSite && plot.kind === 'wall' && plot.role === 'rampart');
  const camp = game.plots.find(plot => plot.expansionSite === forwardSite && plot.kind === 'camp_militia');
  const hall = game.buildings.find(building => building.expansionHall && building.expansionSite === forwardSite);
  assert.ok(walls.length && camp && hall);
  const rivalHolds = game.units.filter(unit => unit.ownerSeat === 1 && !unit.hero)
    .map(unit => [unit.holdX, unit.holdZ]);
  for (const wall of walls) game._construct(wall, true);
  game._construct(camp, true);
  const hallPlot = game.plots.find(plot => plot.id === hall.plotId);
  game._muster(hallPlot, hall.def);
  const squads = game.units.filter(unit => unit.camp === camp.id || unit.camp === hall.plotId);
  assert.ok(squads.some(unit => unit.camp === camp.id) && squads.some(unit => unit.camp === hall.plotId));
  const nearWall = unit => walls.some(wall => wall.tiles.some(([x, z]) =>
    Math.hypot(unit.holdX - x - .5, unit.holdZ - z - .5) < 3.7));
  assert.ok(squads.every(nearWall));
  const restored = make(game.snapshot());
  assert.equal(stateHash(restored), stateHash(game));

  game._destroyBuilding(hall, true);
  assert.equal(game.expansionAt(forwardSite).state, 'ruined');
  const keep = game.hqFor(0);
  assert.ok(squads.every(unit => Math.hypot(unit.holdX - keep.cx, unit.holdZ - keep.cz) < 6));
  assert.deepEqual(game.units.filter(unit => unit.ownerSeat === 1 && !unit.hero)
    .map(unit => [unit.holdX, unit.holdZ]), rivalHolds);
});
