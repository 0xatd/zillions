import test from 'node:test';
import assert from 'node:assert/strict';
import { setFogViewer } from '../src/fog-of-war.js';
import { castleBattleAlerts } from '../src/castle-battle-alerts.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { Game } from '../src/game.js';
import { CASTLE_FLAGSHIP_ID, enableLocalCastleTrial, levelById, SIM_DT } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { castleScoutArrivals } from '../src/castle-scout-arrivals.js';
import { tickOccupation } from '../src/castle-occupation.js';
import { stateHash } from '../src/lockstep-hash.js';
import { commandCastleComputer } from '../src/castle-computer.js';
import { raidTarget } from '../src/castle-rival-combat.js';
import { scoutRide } from '../src/castle-scout-orders.js';
import { combatTarget, spellOpponents } from '../src/hero-spells.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';

enableLocalCastleTrial();
const level = levelById(CASTLE_FLAGSHIP_ID);
const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: 0 });
const party = ['sniper','draco','scott','tynor'].map((k, p) => ({ k, team: p >> 1, ...(p ? { computer: 'normal' } : {}) }));
const make = (seed, snapshot) => new Game(map, 'normal', party, snapshot, level.id, 'battle-or-ally', { rngSeed: seed, builderOpening: true });
const refs = ['P01','P13','P14','played-SW','P08','P26'].map(id => map.sites.findIndex(s => s.referenceId === id));
function arrive(hero,s,offset=0){ Object.assign(hero,{ x:map.sites[s].x + offset, z:map.sites[s].z + 3 }); }
function held(seed=428) {
 const g=make(seed); g.zombies=[];
 g.heroes.forEach((h,p) => arrive(h, refs[p]));
 tickOccupation(g,15); return g;
}

function scouts(seed = 428, snap = null) {
  const roster = party.map(({k, team}) => ({k, team}));
  const game = new Game(map, 'normal', roster, snap, level.id, 'battle-or-ally', { rngSeed: seed });
  if (!snap) game.zombies = [];
  setFogViewer(game, 0);
  return game;
}

function run(game, frames) {
  for (let i = 0; i < frames; i++) game.update(SIM_DT);
}

test('fixed pairs arrive near their teammate, including interleaved seats, and resume identically', () => {
  const g = make(428);
  const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  for (const seed of [0, 43, 428, 999, 0xffffffff]) {
    const arrivals = sides => castleScoutArrivals(map, g.nests, g.nodes, 4, seed, sides);
    const [a,b,c,d] = arrivals([0,0,1,1]);
    assert.deepEqual(arrivals([0,1,0,1]), [a,c,b,d]);
    assert.deepEqual(arrivals(), arrivals([0,1,2,3]));
    assert.deepEqual(a, arrivals()[0]);
    assert.ok(Math.max(distance(a,b),distance(c,d)) < 135);
    assert.ok(Math.min(distance(a,c),distance(a,d),distance(b,c),distance(b,d)) > 84);
    if (seed === 428) assert.deepEqual(g.heroes.map(h => [h.x,h.z]), [a,b,c,d]);
  }
  assert.equal(stateHash(g), stateHash(make(0, g.snapshot())));
});

test('the chosen founding route and all four paired starts reproduce from a shared replay', () => {
  const g = make(428);
  setFogViewer(g,0);
  g.inputLog = [];
  const { x,z,index } = scoutRide(g,0);
  g.exec({ t:'horder', p:0, k:'move', x,z });
  run(g,24*30);
  assert.equal(g.commanderBases[0].site,index);
  assert.equal(new Set(g.commanderBases.map(b=>b.site)).size,4);
  assert.ok(g.commanderBases.every(b=>b.site>=0));
  const replay = buildShareReplay(g);
  assert.equal(replay.log.length,1,'bot orders must stay out of the input log');
  const result = replayShare(replay);
  assert.equal(result.status,'verified');
  assert.equal(result.hash,stateHash(g));
});

test('two scouts can fight over a neutral circle, leave to cancel attacks, or settle the capture by combat', () => {
  const g = scouts(), [hero, ally, rival] = g.heroes;
  arrive(hero, refs[0], -4);
  arrive(rival, refs[0], 4);
  assert.equal(g.captureStatus(0).state, 'contested');
  assert.equal(combatTarget(g,hero,rival.id), rival);
  assert.ok(spellOpponents(g,hero).includes(rival));
  assert.equal(combatTarget(g,hero,ally.id), null);
  assert.notEqual(scoutRide(g,0).index, refs[0]);
  g.exec({t:'horder',p:0,k:'attack',id:rival.id,x:rival.x,z:rival.z});
  g.exec({t:'horder',p:2,k:'attack',id:hero.id,x:hero.x,z:hero.z});
  run(g, 9);
  assert.equal(hero.attackShots[0]?.rival, true);
  const copy = scouts(0,g.snapshot());
  const retreat = scouts(0,g.snapshot());
  const [archer,,escape] = retreat.heroes;
  arrive(escape,refs[0],9);
  assert.equal(combatTarget(retreat,archer,escape.id), null);
  assert.equal(spellOpponents(retreat,archer).includes(escape), false);
  run(retreat,30);
  assert.equal(archer.orderId,null);
  assert.equal(escape.hp,escape.maxHp);
  assert.equal(scoutRide(retreat,0),null);
  for (const game of [g,copy]) run(game, 30*30);
  assert.equal(stateHash(g),stateHash(copy));
  assert.equal(rival.heroKills, 1);
  assert.equal(rival.xp, 0);
  assert.equal(g.commanderBases[2].site, refs[0]);
  assert.ok(!hero.dead && !g.hqFor(0));
  assert.ok(scoutRide(g,0));
});

test('a protected scout can leave a founded rival for a fresh ruin without revealing hidden positions', () => {
  const g = scouts(), [hero, ally, rival, other] = g.heroes;
  arrive(rival, refs[2]);
  tickOccupation(g, 15);
  arrive(hero, refs[0], -2);
  arrive(rival, refs[0], 2);
  assert.equal(g.captureStatus(0).state,'contested');
  assert.equal(combatTarget(g,hero,rival.id), null);
  assert.equal(combatTarget(g,rival,hero.id), null);
  run(g,60);
  assert.equal(hero.hp,hero.maxHp);
  assert.equal(rival.hp,rival.maxHp);
  const route = scoutRide(g,0);
  assert.notEqual(route.index, refs[0]);
  arrive(other,route.index);
  assert.deepEqual(scoutRide(g,0), route, 'an enemy in darkness cannot change the suggested site');
  arrive(ally,route.index,10);
  assert.notEqual(scoutRide(g,0).index,route.index,'a newly visible enemy changes the choice');
  arrive(other,refs[3]);
  g.exec({t:'horder',p:1,k:'move',x:route.x,z:route.z});
  assert.notEqual(scoutRide(g,0).index,route.index,'avoid a teammate’s destination');
  const safe = scoutRide(g,0);
  g.exec({t:'horder',p:0,k:'move',x:safe.x,z:safe.z});
  assert.equal(scoutRide(g,0),null);
  for(let i=0;i<90*30&&!g.hqFor(0);i++)g.update(SIM_DT);
  assert.equal(g.commanderBases[0].site,safe.index);
});

test('a bot yields even a partial claim to an established army blocking the circle', () => {
  const g = make(428), [,bot,rival] = g.heroes;
  g.zombies = [];
  arrive(rival,refs[2]);
  tickOccupation(g,15);
  arrive(bot,refs[0]);
  tickOccupation(g,4);
  assert.equal(g.captureStatus(1).claimant,1);
  arrive(rival,refs[0],3);
  commandCastleComputer(g,1);
  assert.equal(bot.orderKind,'move');
  const target = map.sites.findIndex(s => s.x === bot.orderX && s.z === bot.orderZ);
  assert.ok(target >= 0 && target !== refs[0]);
  const copy = make(0, g.snapshot());
  for (const game of [g,copy]) {
    commandCastleComputer(game,1);
    assert.equal(game.heroes[1].orderX,map.sites[target].x);
  }
  assert.equal(stateHash(copy),stateHash(g));
});

test('an outpost keeps its commander, local crew and revived hero after the main Keep falls', () => {
  const g = held();
  const seat = 2, old = g.hqFor(seat), hero = g.heroes[seat], crew = g.commanderBases[seat].crew;
  crew.approved = [old.plotId];
  crew.manualQueue = [old.plotId];
  arrive(hero, refs[4]);
  tickOccupation(g, 15);
  const hall = g.buildings.find(b => b.expansionHall && b.ownerSeat === seat);
  assert.ok(hall);
  g._damageUnit(hero, 1e6);
  g._cleanup();
  g._damageBuilding(old, 1e6);
  assert.equal(g.hqFor(seat), hall);
  assert.equal(g.commanderBases[seat].site, -1);
  assert.deepEqual(crew.approved, []);
  assert.deepEqual(crew.manualQueue, []);
  assert.ok(Math.hypot(crew.x - hall.cx, crew.z - hall.cz) < 8);
  const oldSave = g.snapshot();
  for (const h of oldSave.heroes) delete h.heroKills;
  Object.assign(oldSave.commanderBases[seat].crew, {
    x:old.cx, z:old.cz, approved:[old.plotId], manualQueue:[old.plotId], job:{id:old.plotId}
  });
  const recovered = make(0,oldSave);
  const repaired = recovered.commanderBases[seat].crew;
  assert.equal(repaired.job,null);
  assert.deepEqual(repaired.approved,[]);
  assert.ok(Math.hypot(repaired.x - hall.cx, repaired.z - hall.cz) < 8);
  assert.equal(stateHash(recovered),stateHash(make(0,recovered.snapshot())));
  const copy = make(0, g.snapshot());
  assert.equal(stateHash(copy), stateHash(g));
  for (const game of [g, copy]) {
    const h = game.heroes[seat];
    game._updateHeroOne(h, h.reviveT);
    assert.ok(!h.dead && game._safeTile(h.x, h.z));
    assert.ok(Math.hypot(h.x - hall.cx, h.z - hall.cz) < 8);
    assert.equal(game.hqFor(seat).expansionSite, refs[4]);
  }
  assert.equal(stateHash(copy), stateHash(g));
});

test('an allied bot scouts unseen ruins, raids a visible last hall and can finish the match', () => {
  const g = held(), site = refs[4], hero = g.heroes[1];
  arrive(g.heroes[2], site);
  tickOccupation(g, 15);
  const old = g.hqFor(2);
  arrive(g.heroes[2], refs[2]);
  g._damageBuilding(old, 1e6);
  g._damageBuilding(g.hqFor(3), 1e6);
  g.update(SIM_DT);
  const hall = g.hqFor(2);
  assert.ok(hall.expansionHall && !g.over);
  g.setStance('guard', 1);
  for (let i = 0; i < 6; i++) g._spawnUnit('soldier', hero.x, hero.z, null, 1);
  setFogViewer(g, 0);
  commandCastleComputer(g, 1);
  assert.equal(hero.raidSeat ?? null, null);
  assert.equal(hero.orderKind, 'move');
  assert.ok(map.sites.some(s => s.x === hero.orderX && s.z === hero.orderZ));
  assert.equal(castleBattleAlerts(g, 0).some(a => a.kind === 'raid'), false);
  // Follow the bot's chosen landmarks, not a test-supplied target.
  const route = [];
  while (hero.raidSeat == null && route.length <= map.sites.length) {
    assert.equal(hero.orderKind, 'move');
    route.push([hero.orderX, hero.orderZ]);
    hero.x = hero.orderX;
    hero.z = hero.orderZ;
    commandCastleComputer(g, 1);
  }
  assert.equal(hero.raidSeat, 2);
  assert.equal(hero.raidSite, site);
  assert.equal(raidTarget(g, 1, 2, true, site), hall);
  const raid = castleBattleAlerts(g, 0).find(a => a.kind === 'raid');
  assert.equal(raid.site, site);
  assert.match(raid.detail, /outpost/);
  const guest = guestCommand({ t: 'horder', k: 'attack', rival: 2, site, x: hall.cx, z: hall.cz }, 1, 4, g);
  assert.equal(guest.site, site);
  g.exec({ t: 'horder', p: 0, k: 'attack', rival: 2, x: hall.cx, z: hall.cz });
  assert.equal(g.heroes[0].raidSite, site);
  const restored = make(0, g.snapshot());
  assert.equal(restored.heroes[1].raidSite, site);
  assert.equal(restored.heroes[0].raidSite, site);
  setFogViewer(g, 2);
  g._damageBuilding(hall, 20);
  const alert = castleBattleAlerts(g, 2).find(a => a.kind === 'hit');
  assert.equal(alert.site, site);
  assert.match(alert.title, /Your outpost/);
  arrive(hero, site);
  hero.cooldown = 0;
  hall.hp = 1;
  g.update(SIM_DT);
  assert.equal(g.hqFor(2), null);
  assert.equal(g.over, true);
  assert.equal(g.castleRelations.alive, 3);
});
