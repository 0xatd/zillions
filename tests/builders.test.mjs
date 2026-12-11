import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {TerrainField} from '../src/terrain.js';
import {CASTLE_FLAGSHIP_ID,levelById,PLOT_KINDS,SIEGE,SIM_DT} from '../src/config.js';
import {LANE_DUEL_ID,LANE_TEST_ID} from '../src/lane-test.js';
import {OCCUPATION_AWARD} from '../src/castle-occupation.js';
import {updateBuilders,builderCandidates,builderGrowth,placeCrewAtWork} from '../src/builders.js';
import {BUILDER_FOCUS} from '../src/builder-orders.js';
import {stateHash} from '../src/lockstep-hash.js';
import {buildShareReplay, replayShare} from '../src/share-replay.js';
import {walkAndClaim} from './helpers/claim.mjs';
function fresh(){const l=levelById(5),g=new Game(new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),'normal','scott',null,5);g.foundCity(0,0);g.gold=400;g.zombies=[];return g;}
function approve(g, ids = g.plots.map(p => p.id)) { g.exec({ t: 'builderZone', ids, on: true, p: 0 }); }
function order(g,s){approve(g);g.exec({t:'builderOrder',s,p:0});}
function ticks(g,n=600){for(let i=0;i<n;i++){g._updatePlots(1/60);updateBuilders(g,1/60);}}
test('crew walks, completes work and never spends protected gold',()=>{
 const g=fresh(),b=g.builders,start=[b.x,b.z];g.gold=50;g.exec({t:'builderReserve',gold:20,p:0});order(g,'prosper');ticks(g,6000);
 assert.ok(b.completed>0);assert.notDeepEqual([b.x,b.z],start);assert.ok(g.gold>=20-1e-7);assert.ok(g.plots.some(p=>['farm','house','mill','mine'].includes(p.kind)&&p.tier>0));
 assert.equal(g.plots.filter(p=>p.kind.startsWith('camp_')&&p.tier>0).length,0);
});
test('all orders choose different eligible work and Maintain never builds new plots',()=>{
 const g=fresh(),b=g.builders;
 const kinds=s=>{order(g,s);return builderCandidates(g,b).choices.map(c=>c.p.kind);};
 assert.equal(kinds('maintain').length,0);
 assert.ok(kinds('prosper').every(k=>['hq','house','farm','mill','mine'].includes(k)));
 assert.ok(kinds('mobilize').every(k=>k==='hq'||k.startsWith('camp_')));
 assert.ok(kinds('fortify').every(k=>['hq','wall','tower'].includes(k)));
 assert.ok(kinds('develop').some(k=>k.startsWith('camp_')));
 const outer=g.plots.find(p=>p.role==='outer');const h=g.heroes[0];h.x=outer.cx;h.z=outer.cz;
 order(g,'defense');assert.ok(builderCandidates(g,b).choices.some(c=>c.p.role==='outer'));
 g.exec({t:'builderZone',ids:g.plots.filter(p=>p.role==='outer').map(p=>p.id),on:false,p:0});
 assert.ok(builderCandidates(g,b).choices.every(c=>c.p.role!=='outer'));
});
test('Maintain repairs without upgrading, pause refunds only uncompleted construction',()=>{
 const g=fresh(),p=g.plots.find(p=>p.kind==='farm');g._construct(p,true);const building=g.buildings.find(b=>b.plotId===p.id);building.hp-=60;const tier=p.tier,before=g.gold;
 order(g,'maintain');ticks(g,5000);assert.equal(building.hp,building.maxHp);assert.equal(p.tier,tier);assert.ok(before-g.gold<=Math.ceil(60/SIEGE.repairHpPerGold)+.01);
 order(g,'mobilize');for(let i=0;i<10000&&!g.plots.some(p=>p.work?.owner==='crew');i++)ticks(g,1);
 const job=g.plots.find(p=>p.work?.owner==='crew');assert.ok(job);const escrow=job.work.cost,gold=g.gold;g.exec({t:'builderPause',on:true,p:0});assert.ok(Math.abs(g.gold-gold-escrow)<1e-6);assert.equal(g.builders.job,null);const stopped=g.gold;ticks(g,100);assert.equal(g.gold,stopped);
});
test('a hero order does not double-buy crew work, and cancelling refunds it',()=>{
 const g=fresh();order(g,'prosper');for(let i=0;i<10000&&!g.plots.some(p=>p.work?.owner==='crew');i++)ticks(g,1);
 const b=g.builders,p=g.plots.find(p=>p.work?.owner==='crew'),h=g.heroes[0];h.x=p.cx;h.z=p.cz;
 const gold=g.gold,escrow=p.work.cost; g.exec({t:'raise',p:0,id:p.id});assert.equal(p.work.owner,'crew');assert.equal(g.gold,gold);
 g.exec({t:'unraise',p:0,id:p.id});assert.equal(p.work,null);assert.equal(b.job,null);assert.ok(Math.abs(g.gold-gold-escrow)<1e-6);
 g.exec({t:'raise',p:0,id:p.id});assert.equal(p.work.owner,'crew');assert.equal(p.work.manualCrew,true);
 order(g,'prosper');for(let i=0;i<10000&&!(b.job&&!g.plots.find(q=>q.id===b.job.id)?.work);i++)ticks(g,1);
 const target=g.plots.find(q=>q.id===b.job?.id);if(target&&!target.work){g._construct(target,true);ticks(g,1);assert.equal(b.job,null);}
});
test('builder job, escrow, route and reserve restore deterministically and affect the hash',()=>{
 const g=fresh();order(g,'develop');ticks(g,100);const snap=g.snapshot(),l=levelById(5),other=new Game(new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),'normal','scott',snap,5);
 assert.deepEqual(other.builders,g.builders);assert.equal(stateHash(other),stateHash(g));ticks(g,300);ticks(other,300);assert.deepEqual(other.builders,g.builders);assert.equal(other.gold,g.gold);
 const hash=stateHash(g);g.builders.reserve++;assert.notEqual(stateHash(g),hash);
});
test('only valid host commands act; threat pauses spending and a lost crew recovers',()=>{
 const g=fresh(),b=g.builders;for(const c of [{t:'builderOrder',s:'develop',p:1},{t:'builderReserve',gold:NaN,p:0},{t:'builderReserve',gold:-1,p:0},{t:'builderOrder',s:'bogus',p:0}])g.exec(c);assert.equal(b.paused,true);assert.equal(b.reserve,10);
 order(g,'develop');ticks(g,100);const gold=g.gold;b.hp=1;g.zombies=[{id:123,x:b.x,z:b.z,hp:10,dead:false,state:2,atkT:0,stunT:0,def:{dmg:60}}];ticks(g,1);assert.equal(b.hp,0);assert.ok(b.recover>0);assert.ok(g.gold>=gold);g.zombies=[];ticks(g,1600);assert.equal(b.recover,0);assert.ok(b.hp>0);
});
test('minor wall wear cannot starve development; established frontier holdings remain serviceable',()=>{
 const g=fresh(),b=g.builders,wall=g.plots.find(p=>p.kind==='wall'&&p.role!=='outer');g._construct(wall,true);const section=g.buildings.find(x=>x.plotId===wall.id);section.hp-=1;
 order(g,'develop');assert.ok(builderCandidates(g,b).choices.every(c=>c.p.id!==wall.id));
 order(g,'maintain');assert.ok(builderCandidates(g,b).choices.some(c=>c.p.id===wall.id));
 const fort=g.plots.find(p=>p.role==='outer'),same=p=>p.keep?.[0]===fort.keep[0]&&p.keep?.[1]===fort.keep[1];
 for(const p of g.plots.filter(same))if(p.kind==='wall'||p.outerDefense!=null)g._construct(p,true);
 g.heroes[0].x=fort.cx;g.heroes[0].z=fort.cz;order(g,'fortify');assert.ok(builderCandidates(g,b).choices.some(c=>same(c.p)),'Fortify should upgrade an already secured outpost');
});
test('Expand finishes one selected fort before another; configured doctrines permit upgrades',()=>{
 const g=fresh(),b=g.builders,fort=g.plots.find(p=>p.role==='outer');g.heroes[0].x=fort.cx;g.heroes[0].z=fort.cz;
 order(g,'expand');b.frontier=`fort:${fort.keep.join(',')}`;
 const other=g.plots.find(p=>p.role==='outer'&&p.keep.join(',')!==fort.keep.join(','));
 g._spawnUnit('soldier',other.cx,other.cz);
 const frontier=builderCandidates(g,b).choices.filter(c=>c.p.role==='outer');assert.ok(frontier.length);assert.ok(frontier.every(c=>c.p.keep.join(',')===fort.keep.join(',')));
 const tower=g.plots.find(p=>p.kind==='tower'&&!p.keep);g._construct(tower,true);g._construct(tower,true);order(g,'fortify');assert.ok(!builderCandidates(g,b).choices.some(c=>c.p.id===tower.id));
 g.exec({t:'builderDoctrine',kind:'tower',branch:'flame',p:0});assert.ok(builderCandidates(g,b).choices.some(c=>c.p.id===tower.id&&c.branch==='flame'));
});
test('a newly sealed route cannot teleport the worker or charge a stranded job',()=>{
 const g=fresh(),b=g.builders;order(g,'prosper');for(let i=0;i<3000&&!b.route.length;i++)ticks(g,1);assert.ok(b.job&&b.route.length);
 const original=g.map.isWalkable.bind(g.map),x=b.x|0,z=b.z|0;
 g.map.isWalkable=(nx,nz)=>Math.abs(nx-x)+Math.abs(nz-z)===1?false:original(nx,nz);
 const start=[b.x,b.z],gold=g.gold;ticks(g,300);assert.deepEqual([b.x,b.z],start);assert.equal(g.gold,gold);assert.equal(b.paid,0);
});
test('a new critical repair interrupts and refunds discretionary work',()=>{
 const g=fresh(),b=g.builders;order(g,'prosper');for(let i=0;i<3000&&!b.job;i++)ticks(g,1);assert.ok(b.job);
 const hq=g.plots.find(p=>p.kind==='hq');g.hq.hp=g.hq.maxHp*.3;
 ticks(g,122);assert.ok(b.job?.id===hq.id||g.hq.hp>g.hq.maxHp*.3,'new emergency must displace discretionary job');
});
test('an unaffordable emergency saves instead of repeatedly buying and cancelling lesser work',()=>{
 const g=fresh(),b=g.builders;g.hq.hp=g.hq.maxHp*.3;g.gold=30;order(g,'develop');const gold=g.gold;ticks(g,600);
 assert.equal(b.job,null);assert.equal(b.status,'Saving gold');assert.equal(g.gold,gold);assert.equal(b.completed,0);
});

test('host can pause and protect gold while their hero is down',()=>{
 const g=fresh();order(g,'develop');g.heroes[0].dead=true;g.exec({t:'builderPause',on:true,p:0});g.exec({t:'builderReserve',gold:100,p:0});
 assert.equal(g.builders.paused,true);assert.equal(g.builders.reserve,100);const gold=g.gold;ticks(g,120);assert.equal(g.gold,gold);
});
test('worker takes actual bites, not damage from stunned, idle, or engaged enemies',()=>{
 const g=fresh(),b=g.builders;g.exec({t:'builderPause',on:true,p:0});const e={id:777,x:b.x,z:b.z,hp:100,dead:false,state:2,atkT:0,stunT:5,def:{dmg:10}};g.zombies=[e];
 const hp=b.hp;ticks(g,1);assert.equal(b.hp,hp);e.stunT=0;e.windup={t:.4};ticks(g,1);assert.equal(b.hp,hp);e.windup=null;e.state=0;ticks(g,1);assert.equal(b.hp,hp);
 e.state=2;e.targetU={dead:false};ticks(g,1);assert.equal(b.hp,hp);e.targetU=null;e.x=b.x;e.z=b.z;ticks(g,1);
 assert.equal(b.hp,hp-10);assert.equal(e.atkT,.8);assert.ok(g.events.some(x=>x.type==='bite'&&x.fromId===777));
 ticks(g,1);assert.equal(b.hp,hp-10,'same enemy cannot double-bite without its combat cooldown elapsing');
});
test('clearing approval cancels the crew job and refunds unspent construction',()=>{
 const g=fresh(),b=g.builders,house=g.plots.find(p=>p.kind==='house');
 g.plots=g.plots.filter(q=>q.kind==='hq'||q===house);
 g.exec({t:'builderZone',ids:[house.id],on:true,p:0});g.exec({t:'builderOrder',s:'economy',p:0});
 for(let i=0;i<4000&&!house.work;i++)ticks(g,1);
 assert.equal(b.job?.id,house.id);assert.ok(house.work?.cost>0);
 const gold=g.gold,escrow=house.work.cost;
 g.exec({t:'builderZone',ids:[house.id],on:false,p:0});ticks(g,1);
 assert.equal(b.job,null);assert.equal(house.work,null);assert.ok(Math.abs(g.gold-gold-escrow)<1e-6);
 ticks(g,60);assert.equal(house.tier,0);
});
test('cancelling a configured branch purchase does not consume the specialisation',()=>{
 const g=fresh(),b=g.builders,p=g.plots.find(p=>p.kind==='tower'&&!p.keep);g._construct(p,true);g._construct(p,true);
 g.plots=g.plots.filter(q=>q.kind==='hq'||q===p);order(g,'fortify');g.exec({t:'builderDoctrine',kind:'tower',branch:'flame',p:0});
 for(let i=0;i<3000&&!p.work;i++)ticks(g,1);assert.ok(p.work);assert.equal(p.branch,null);
 const gold=g.gold,paid=p.work.cost;g.exec({t:'builderPause',on:true,p:0});assert.equal(p.branch,null);assert.ok(Math.abs(g.gold-gold-paid)<1e-6);assert.equal(p.tier,2);
});
test('a crew cannot be bitten diagonally through a blocked wall corner',()=>{
 const g=fresh(),b=g.builders;const x=b.x|0,z=b.z|0;b.x=x+.99;b.z=z+.99;
 g.map.isWalkable=(tx,tz)=>!(tx===x+1&&tz===z)&&!(tx===x&&tz===z+1);g.occ.fill(0);
 g.zombies=[{id:778,x:x+1.01,z:z+1.01,hp:100,dead:false,state:2,atkT:0,stunT:0,def:{dmg:10}}];
 const hp=b.hp;ticks(g,1);assert.equal(b.hp,hp);assert.equal(g.zombies[0].atkT,0);
});
test('gold below the best approved price waits, and an unapproved farm is not a substitute',()=>{
 const g=fresh(),b=g.builders,house=g.plots.find(p=>p.kind==='house'),farm=g.plots.find(p=>p.kind==='farm');
 g._construct(house,true);
 g.exec({t:'builderZone',ids:[house.id],on:true,p:0});g.exec({t:'builderOrder',s:'economy',p:0});
 g.gold=10;const gold=g.gold;ticks(g,600);
 assert.equal(g.gold,gold);assert.equal(b.status,'Saving gold');assert.equal(b.completed,0);assert.equal(farm.tier,0);assert.equal(house.tier,1);
});
test('Expand physically completes the selected forward perimeter and defenders before another fort',()=>{
 const g=fresh(),b=g.builders,first=g.plots.find(p=>p.role==='outer'),same=(p,fort)=>p.keep?.[0]===fort.keep[0]&&p.keep?.[1]===fort.keep[1];
 const second=g.plots.find(p=>p.role==='outer'&&!same(p,first));assert.ok(second);
 const firstDefenses=g.plots.filter(p=>same(p,first)&&(p.kind==='wall'||p.outerDefense!=null));assert.ok(firstDefenses.some(p=>p.kind==='wall'));assert.ok(firstDefenses.some(p=>p.kind==='tower'));
 const secondDefenses=g.plots.filter(p=>same(p,second)&&(p.kind==='wall'||p.outerDefense!=null));
 const h=g.heroes[0];h.x=first.keep[0]+.5;h.z=first.keep[1]+.5;[b.x,b.z]=g._reseat(h.x,h.z,4);g._spawnUnit('soldier',second.keep[0]+.5,second.keep[1]+.5);g.gold=2000;
 g.exec({t:'builderZone',ids:firstDefenses.map(p=>p.id),on:true,p:0});g.exec({t:'builderOrder',s:'defense',p:0});
 for(let i=0;i<18000&&!firstDefenses.every(p=>p.tier>0&&!p.ruined);i++)ticks(g,1);
 assert.ok(firstDefenses.every(p=>p.tier>0&&!p.ruined),'crew must fund and construct walls AND gate defenders, not merely choose an expansion');
 assert.ok(secondDefenses.every(p=>p.tier===0),'another safe fort must wait until selected defenses finish');
 assert.ok(b.completed>=firstDefenses.length);assert.ok(g.gold<2000&&g.gold>=b.reserve);
});
test('Maintain rebuilds a safe previously built fort without recalling its escort',()=>{
 const g=fresh(),b=g.builders,fort=g.plots.find(p=>p.role==='outer'),same=p=>p.keep?.[0]===fort.keep[0]&&p.keep?.[1]===fort.keep[1];
 const defenses=g.plots.filter(p=>same(p)&&(p.kind==='wall'||p.outerDefense!=null));
 for(const p of defenses)g._construct(p,true);
 const wall=defenses.find(p=>p.kind==='wall'),section=g.buildings.find(x=>x.plotId===wall.id);
 g._damageBuilding(section,section.maxHp+1);g.buildings=g.buildings.filter(x=>x.alive);
 assert.equal(wall.ruined,true);assert.ok(g.units.every(u=>Math.hypot(u.x-wall.cx,u.z-wall.cz)>=12));
 order(g,'maintain');assert.ok(builderCandidates(g,b).choices.some(c=>c.p.id===wall.id),'safe owned ruin remains a maintenance job without an escort');
 for(let i=0;i<12000&&wall.ruined;i++)ticks(g,1);
 assert.equal(wall.ruined,false,'crew must travel and complete the rebuild without cancelling its job');
 // Repair eligibility does not turn an unfinished new fort into an established
 // holding or permit unsafe work through active enemy pressure.
 const other=g.plots.find(p=>p.role==='outer'&&!same(p));
 order(g,'develop');assert.ok(!builderCandidates(g,b).choices.some(c=>c.p.id===other.id));
 const rebuilt=g.buildings.find(x=>x.plotId===wall.id);g._damageBuilding(rebuilt,rebuilt.maxHp+1);g.buildings=g.buildings.filter(x=>x.alive);
 g.zombies=[{x:wall.cx,z:wall.cz,hp:100,dead:false}];order(g,'maintain');assert.ok(!builderCandidates(g,b).choices.some(c=>c.p.id===wall.id),'hostile work site remains unsafe');
});

function customOpening(id, mode = 'campaign', { snapshot = null, heroes = 'sniper' } = {}) {
  const level = levelById(id);
  const map = new TerrainField(level.seed, level.theme, level);
  const game = new Game(map, 'normal', heroes, snapshot, id, mode, { rngSeed: 47, builderOpening: true });
  if (!snapshot && game.phase === 'found' && mode !== 'labyrinth') {
    for (let player = 0; player < game.heroes.length; player++) {
      const site = map.sites[player];
      Object.assign(game.heroes[player], { x: site.x, z: site.z + 3 });
      game.foundCity(player, player, OCCUPATION_AWARD);
    }
  }
  return game;
}

test('new Custom Games fund the first Develop jobs without granting a free army', () => {
  for (const [id, mode] of [[1, 'campaign'], [2, 'campaign'], [1, 'survival'], [CASTLE_FLAGSHIP_ID, 'campaign']]) {
    const game = customOpening(id, mode);
    assert.equal(game.builders.paused, false);
    assert.equal(game.builders.order, 'develop');
    assert.deepEqual(game.builders.approved, []);
    assert.equal(game.units.filter(unit => !unit.hero).length, 0);
    for (let tick = 0; tick < 4 / SIM_DT; tick++) game.update(SIM_DT);
    assert.equal(game.builders.completed, 0, `map ${id} ${mode} does not build before an area is approved`);
    approve(game);
    for (let tick = 0; tick < 40 / SIM_DT; tick++) game.update(SIM_DT);
    assert.ok(game.builders.completed >= 1, `map ${id} ${mode} completes construction inside the approved area`);
    assert.ok(game.plots.some(plot => plot.tier > 0 && plot.kind !== 'hq'), `map ${id} ${mode} raises a structure`);
  }
  for (const id of [LANE_TEST_ID, LANE_DUEL_ID, 9001]) {
    const game = customOpening(id, id === 9001 ? 'labyrinth' : 'campaign');
    assert.equal(game.builderOpening, false);
  }
  const old = fresh();
  const restoredOld = customOpening(5,'campaign',{snapshot:old.snapshot(),heroes:'scott'});
  assert.equal(restoredOld.builderOpening, false);
  assert.equal(restoredOld.builders.paused, true);
});

test('Balanced funds income, a squad and a tower before the first attack reaches Greenfall', () => {
  const level = levelById(1);
  const map = new TerrainField(level.seed, level.theme, level);
  const game = new Game(map, 'normal', 'scott', null, 1, 'campaign', {
    rngSeed: 43, builderOpening: true, instantTownClaim: true,
  });
  game.inputLog = [];
  walkAndClaim(game);
  assert.equal(game.units.filter(unit => !unit.hero).length, 0);
  approve(game);
  for (let i = 0; i < 30 / SIM_DT; i++) {
    game.update(SIM_DT);
    assert.ok(game.gold >= game.builders.reserve);
  }
  const standing = game.plots.filter(plot => plot.tier > 0 && !plot.ruined);
  assert.ok(standing.some(plot => plot.kind === 'farm'));
  assert.ok(standing.some(plot => plot.kind.startsWith('camp_')));
  assert.ok(standing.some(plot => plot.kind === 'tower'));
  assert.ok(game.units.some(unit => !unit.hero && !unit.dead));
  const replay = buildShareReplay(game);
  assert.ok(replay);
  assert.equal(replayShare(replay).status, 'verified');
});

test('Balanced respects approval, damaged Keeps, and player focus while filling missing defenses', () => {
  const game = customOpening(2);
  const crew = game.builders;
  const farm = game.plots.find(plot => plot.kind === 'farm');
  game._construct(farm, true);
  const top = () => builderCandidates(game, crew).choices[0].p.kind;
  approve(game, game.plots.filter(plot => !plot.kind.startsWith('camp_')).map(plot => plot.id));
  assert.equal(top(), 'tower');
  approve(game);
  assert.match(top(), /^camp_/);
  order(game, 'economy');
  assert.equal(top(), 'farm');
  order(game, 'develop');
  game.hq.hp = game.hq.maxHp / 3;
  assert.equal(top(), 'hq');
});

test('Auto-Workshop tiers grow the crew, speed paid work and survive restore', () => {
  const game = customOpening(2);
  game.gold = 400;
  const workshop = game.plots.find(plot => plot.kind === 'workshop');
  const job = game.plots.find(plot => plot.kind === 'house');
  const work = { mode: 'build', cost: game.tierDef(job, 1).cost };
  assert.match(game.plotOffers(workshop)[0].blurb, /2 builders/);
  assert.ok(game.beginWork(job, work, { owner: 'crew', player: 0 }));
  game._updatePlots(0.5);
  const remaining = job.work.left;
  game._construct(workshop, true);
  assert.deepEqual([game.builders.workers, game.builders.rate], [2, 1.25]);
  game._updatePlots(0.5);
  assert.equal(remaining - job.work.left, 0.625);
  game._construct(workshop, true);
  assert.deepEqual([game.builders.workers, game.builders.rate], [3, 1.5]);
  game._construct(workshop, true);
  assert.deepEqual([game.builders.workers, game.builders.rate], [4, 1.75]);
  const restored = customOpening(2, 'campaign', { snapshot: game.snapshot() });
  assert.deepEqual(restored.builders, game.builders);
  assert.equal(stateHash(restored), stateHash(game));

  const workshopBuilding = game.buildings.find(building => building.plotId === workshop.id);
  game._destroyBuilding(workshopBuilding, true);
  assert.deepEqual([game.builders.workers, game.builders.rate], [1, 1]);
  assert.ok(job.work?.left > 0, 'work remains paid when the crew shrinks');
  game._rebuildPlot(workshop);
  assert.deepEqual([game.builders.workers, game.builders.rate], [4, 1.75]);
});

test('authored Iron Rain bases use Keep upgrades for independently owned crews', () => {
  const game = customOpening(CASTLE_FLAGSHIP_ID, 'battle-or-ally', { heroes: ['sniper', 'scott'] });
  assert.ok(game.commanderBases.every(base => base.crew && !base.crew.paused));
  assert.ok(!game.plots.some(plot => plot.kind === 'workshop'));
  assert.equal(game.units.filter(unit => !unit.hero).length, 0);
  const keep = game.plots.find(plot => plot.kind === 'hq' && plot.ownerSeat === 1);
  assert.match(game.plotOffers(keep)[0].blurb, /2 builders/);
  game._construct(keep, true);
  assert.deepEqual(game.commanderBases.map(base => [base.crew.workers, base.crew.rate]), [[1, 1], [2, 1.25]]);
  const restored = customOpening(CASTLE_FLAGSHIP_ID, 'battle-or-ally', { snapshot: game.snapshot(), heroes: ['sniper', 'scott'] });
  assert.equal(stateHash(restored), stateHash(game));
});

test('building focus filters discretionary jobs while retaining critical repairs and old saves', () => {
  const kinds = Object.values(BUILDER_FOCUS).flatMap(focus => focus.kinds);
  assert.deepEqual([...new Set(kinds)].sort(), ['camp_militia','camp_ranger','camp_sniper','farm','house','hq','mill','mine','tower','wall','workshop'].sort());
  for (const kind of ['outpost','hero_forge','motor_pool','airfield']) assert.equal(kinds.includes(kind), false, kind);
  const game = fresh(), crew = game.builders;
  const keep = game.hq;
  keep.hp = keep.maxHp / 3;
  order(game, 'towers');
  const candidates = builderCandidates(game, crew).choices;
  assert.equal(candidates[0].p.kind, 'hq');
  assert.equal(candidates[0].a.mode, 'repair');
  assert.ok(candidates.some(({ p }) => p.kind === 'tower'));
  assert.ok(candidates.every(({ p }) => ['hq', 'tower'].includes(p.kind)));
  game.exec({ t: 'builderReserve', gold: 60, p: 0 });
  ticks(game, 1800);
  assert.ok(game.gold >= 60);

  const level = levelById(5);
  const restored = new Game(new TerrainField(level.seed, level.theme, level), 'normal', 'scott', game.snapshot(), 5);
  assert.equal(restored.builders.order, 'towers');
  assert.equal(stateHash(restored), stateHash(game));
  order(restored, 'develop');
  assert.ok(builderCandidates(restored, restored.builders).choices.some(({ p }) => p.kind !== 'tower'));
});


test('paid manual upgrades queue behind the current job and require an on-site crew', () => {
  const game = customOpening(2);
  game.zombies = [];
  game.gold = 500;
  game.exec({ t: 'builderPause', on: true, p: 0 });
  const [first, second] = game.plots.filter(plot => plot.kind === 'house');
  for (const plot of [first, second]) game._construct(plot, true);
  const cost = game.plotOffers(first)[0].cost;
  for (const plot of [first, second]) game.exec({ t: 'raise', id: plot.id, p: 0 });
  assert.equal(game.gold, 500 - cost * 2);
  assert.deepEqual(game.builders.manualQueue, [first.id, second.id]);
  assert.match(game.crewUpgradeStatus(first), /Queued/);
  const initial = first.work.left;
  game._updatePlots(1);
  assert.equal(first.work.left, initial);
  assert.equal(second.work.left, initial);

  const restored = customOpening(2, 'campaign', { snapshot: game.snapshot() });
  assert.equal(stateHash(restored), stateHash(game));
  for (let tick = 0; tick < 3600 && first.tier < 2; tick++) {
    ticks(game, 1);
    ticks(restored, 1);
  }
  assert.equal(stateHash(restored), stateHash(game));
  assert.equal(first.tier, 2);
  assert.equal(second.tier, 1);
  assert.equal(second.work.left, initial);
  assert.equal(game.builders.paused, true);
  const reserved = game.gold;
  game.exec({ t: 'unraise', id: second.id, p: 0 });
  assert.equal(game.gold, reserved + cost);
  assert.deepEqual(game.builders.manualQueue, []);
  assert.equal(second.work, null);
});

test('manual upgrade escrow remains intact during retreat and follows the growth facility', () => {
  const game = customOpening(2);
  game.gold = 500;
  game.zombies = [];
  game.exec({ t: 'builderPause', on: true, p: 0 });
  const crew = game.builders, next = builderGrowth(game, 0, crew);
  assert.match(next.label, /Build Workshop .*2 builders/);
  const workshop = game.plots.find(plot => plot.id === next.id);
  game._construct(workshop, true);
  assert.match(builderGrowth(game, 0, crew).label, /Upgrade Workshop .*3 builders/);
  game.exec({ t: 'raise', id: workshop.id, p: 0 });
  ticks(game, 1);
  assert.equal(crew.job.id, workshop.id);
  const gold = game.gold, left = workshop.work.left;
  const zombie = game._spawnZombie('runner', crew.x, crew.z, true);
  ticks(game, 12);
  assert.equal(game.gold, gold);
  assert.equal(workshop.work.left, left);
  assert.deepEqual(crew.manualQueue, [workshop.id]);
  zombie.dead = true;
  ticks(game, 3000);
  assert.equal(workshop.tier, 2);
  assert.equal(crew.workers, 3);
});

test('a house upgrade is queued for the crew even when the hero is the one who ordered it', () => {
  const game = fresh();
  const house = game.plots.find(plot => plot.kind === 'house');
  game._construct(house, true);
  const hero = game.heroes[0];
  hero.x = 2; hero.z = 2;
  game.exec({ t: 'raise', id: house.id, p: 0 });
  assert.equal(house.work.owner, 'crew');
  assert.equal(house.work.manualCrew, true);
  assert.deepEqual(game.builders.manualQueue, [house.id]);
  assert.ok(Math.hypot(hero.x - house.cx, hero.z - house.cz) > 20);
  const left = house.work.left;
  game._updatePlots(0.2);
  assert.equal(house.work.left, left, 'the timer waits until a builder is on the plot');
  assert.equal(placeCrewAtWork(game, game.builders, house), true);
  game._updatePlots(left + 0.1);
  assert.equal(house.tier, 2);
});


test("a shared guest's grouped upgrades retain requester and refund ownership", () => {
  const game = customOpening(2, 'campaign', { heroes: ['sniper', 'scott'] });
  game.gold = 500;
  game.zombies = [];
  const sections = game.plots.filter(plot => plot.kind === 'wall' && plot.gate).slice(0, 2);
  for (const plot of sections) game._construct(plot, true);
  const ids = sections.map(plot => plot.id).sort((a, b) => a - b);
  const offer = game.fortificationGroupOffers(ids, 1).find(item => item.mode === 'upgrade');
  assert.ok(offer);
  game.exec({ t: 'raiseGroup', ids, mode: 'upgrade', b: offer.key, cost: offer.cost, p: 1 });
  assert.equal(game.gold, 500 - offer.cost);
  assert.deepEqual(game.builders.manualQueue, ids);
  for (const section of sections) {
    assert.equal(section.work.player, 1);
    assert.equal(section.work.manualCrew, true);
    assert.equal(game.canCancelWork(section, 0), false);
    game.exec({ t: 'unraise', id: section.id, p: 1 });
  }
  assert.equal(game.gold, 500);
  assert.deepEqual(game.builders.manualQueue, []);
});

function twoRuins() {
  const game = customOpening(2);
  game.gold = 400;
  game.zombies = [];
  const farms = game.plots.filter(p => p.kind === 'farm' && !p.keep && p.nodeId == null).slice(0, 2);
  assert.equal(farms.length, 2);
  for (const farm of farms) {
    game._construct(farm, true);
    game._destroyBuilding(game.buildings.find(b => b.plotId === farm.id), true);
    assert.ok(farm.ruined);
  }
  approve(game, [...farms.map(p => p.id), game.hq.plotId]);
  game.exec({ t: 'builderOrder', p: 0, s: 'maintain' });
  const cost = farms.reduce((sum, farm) => sum + game.plotAction(farm).cost, 0);
  for (let i = 0; i < 1800 && !farms.some(p => p.work); i++) ticks(game, 1);
  assert.ok(farms.some(p => p.work));
  return { game, farms, cost };
}

test('a second approved ruin cannot restart a paid rebuild at every replan', () => {
  const { game, farms, cost } = twoRuins();
  const restored = customOpening(2, 'campaign', { snapshot: game.snapshot() });
  ticks(game, 3600);
  ticks(restored, 3600);
  assert.equal(stateHash(restored), stateHash(game));
  assert.equal(game.builders.completed, 2);
  assert.ok(farms.every(p => !p.ruined));
  assert.equal(game.gold, 400 - cost);
});

test('a critical Keep interrupts rebuilding once, finishes its repair and lets rebuilding resume', () => {
  const { game, farms, cost } = twoRuins();
  const crew = game.builders;
  game.hq.hp = game.hq.maxHp * 0.3;
  const repairCost = game.plotAction(game.plots.find(p => p.id === game.hq.plotId)).cost;
  ticks(game, 122);
  assert.equal(crew.job?.id, game.hq.plotId);
  assert.equal(crew.completed, 0);
  ticks(game, 3600);
  assert.equal(game.hq.hp, game.hq.maxHp);
  assert.ok(farms.every(p => !p.ruined));
  assert.equal(crew.completed, 3);
  assert.equal(game.gold, 400 - cost - repairCost);
});
