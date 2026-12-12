import test from 'node:test';
import assert from 'node:assert/strict';
import { CASTLE_FLAGSHIP_ID, SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { tickOccupation } from '../src/castle-occupation.js';
import { nearbyTownClaim } from '../src/claim.js';
import { stateHash } from '../src/lockstep-hash.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { buildShareReplay, replayShare, validateShareReplay } from '../src/share-replay.js';
import { createSiegeDoctrine, siegeBriefing } from '../src/siege-doctrines.js';

const level = levelById(CASTLE_FLAGSHIP_ID);
const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
const make = (snap = null, party = ['scott'], options = {}, mode = 'campaign') =>
  new Game(map, 'normal', party, snap, level.id, mode,
    { rngSeed: 11, builderOpening: true, instantTownClaim: true, ...options });
const command = (id, choice) => ({ t: 'doctrine', p: 0, id, choice });
const snapshot = game => JSON.parse(JSON.stringify(game.snapshot()));
const ticks = seconds => Math.round(seconds / SIM_DT);
function found() {
  const game = make();
  game.inputLog = [];
  assert.equal(siegeBriefing(game).offer, null);
  game.exec({ t: 'found', p: 0, s: nearbyTownClaim(game) });
  assert.ok(game.hq);
  return game;
}

test('Only fresh builder-opening Long Siege, with seeded incidents independent of combat RNG', () => {
  const game = make();
  const rng = game.rng.getState();
  const same = createSiegeDoctrine(game, null);
  assert.deepEqual(same, game.siegeDoctrine);
  assert.notDeepEqual(createSiegeDoctrine({ ...game, rngSeed: 42 }, null).events, same.events);
  assert.equal(game.rng.getState(), rng);
  assert.equal(new Set(same.events.slice(0, 3).map(e => e.type)).size, 3);
  assert.ok(same.events.every((e, i) => !i || (e.type !== same.events[i - 1].type && e.at > same.events[i - 1].at + ticks(25))));
  assert.equal(createSiegeDoctrine({ ...game, levelId: 1 }, null), null);
  assert.equal(siegeBriefing(make(null, ['scott', 'danny'], {}, 'battle-or-ally')), null);
  assert.equal(siegeBriefing(make(null, ['scott'], { builderOpening: false })), null);
  const old = snapshot(game);
  delete old.siegeDoctrine;
  const legacy = make(old);
  legacy.foundCity(0);
  assert.equal(siegeBriefing(legacy), null);
  assert.equal('siegeDoctrine' in legacy.snapshot(), false);
});

test('Host decisions are single-use, recorded, validated, and replay to the same hash', () => {
  const game = found();
  const starting = game.gold;
  const order = command('orders-0', 'chest');
  assert.equal(guestCommand(order, 1, 2, game), null);
  for (const malformed of [
    { ...order, p: 1 }, { ...order, p: undefined }, { ...order, amount: 1000 },
    command('orders-0', 'volley'), command('orders-1', 'volley'), command('event-0', 'gold'),
  ]) game.exec(malformed);
  assert.equal(game.gold, starting);
  assert.equal(game.inputLog.length, 1);
  game.exec(order);
  game.exec(order);
  assert.equal(game.gold, starting + 40);
  assert.deepEqual(game.inputLog[1], [0, order]);
  assert.equal(game.inputLog.length, 2);
  assert.equal(siegeBriefing(game).nextSeconds, 240);
  game.update(SIM_DT);
  const replay = buildShareReplay(game);
  assert.equal(replayShare(replay, { mapFactory: () => map }).status, 'verified');
  replay.log[1][1].p = 1;
  assert.equal(validateShareReplay(replay).ok, false);
});

test('Incident is optional for exactly 25s, survives restore and accepts only the displayed choices', () => {
  const game = found();
  game.steps = game.siegeDoctrine.events[0].at - 1;
  const starting = game.gold;
  assert.equal(siegeBriefing(game).event, null);
  game.steps++;
  const { event } = siegeBriefing(game);
  assert.equal(event.seconds, 25);
  assert.equal(event.title, 'Supply skiffs');
  assert.ok(siegeBriefing(game).offer, 'unclaimed doctrine remains available');
  const saved = snapshot(game);
  const restored = make(saved);
  assert.equal(stateHash(restored), stateHash(game));
  assert.deepEqual(siegeBriefing(restored), siegeBriefing(game));
  game.steps += ticks(25);
  game.exec(command(event.id, 'gold'));
  assert.equal(siegeBriefing(game).event, null);
  assert.equal(game.gold, starting);
  restored.steps += ticks(25) - 1;
  assert.equal(siegeBriefing(restored).event.seconds, 1);
  restored.exec(command(event.id, 'medics'));
  assert.ok(siegeBriefing(restored).event);
  restored.exec(command(event.id, 'gold'));
  restored.exec(command(event.id, 'gold'));
  assert.equal(restored.gold, starting + 30);
  assert.equal(siegeBriefing(restored).event, null);
  const after = make(snapshot(restored));
  assert.equal(siegeBriefing(after).event, null);
  const hash = stateHash(after);
  after.siegeDoctrine.events[0].choice = null;
  assert.notEqual(stateHash(after), hash);
});

test('Timed milestones affect real Keep, troops and periodic repair without touching heroes', () => {
  const game = found();
  game.exec(command('orders-0', 'bulwark'));
  const keep = game.hq;
  game._damageBuilding(keep, 100);
  assert.equal(keep.hp, keep.maxHp - 80);
  game.steps = ticks(240) - 1;
  assert.equal(siegeBriefing(game).nextSeconds, 1);
  game.steps++;
  game.exec(command('orders-1', 'armor'));
  const troop = game._spawnUnit('ranger', keep.cx, keep.cz, null, 0);
  game._damageUnit(troop, 10);
  assert.equal(troop.hp, troop.maxHp - 7.5 * (1 - (troop.def.armor || 0)));
  assert.equal(siegeBriefing(game).nextSeconds, 300);
  game.steps = ticks(540);
  game.exec(command('orders-2', 'repair'));
  assert.deepEqual(siegeBriefing(game).chosen.map(o => o.key), ['bulwark', 'armor', 'repair']);
  game.steps += ticks(5) - 1;
  game.update(SIM_DT);
  assert.equal(keep.hp, Math.min(keep.maxHp, keep.maxHp - 80 + keep.maxHp * 0.02));
  assert.equal(siegeBriefing(game).offer, null);
  assert.equal(siegeBriefing(game).nextSeconds, null);
});

test('Fast conquests unlock later stages early, with training and reinforcements on simulation ticks', () => {
  const game = found();
  game.exec(command('orders-0', 'muster'));
  const camp = game.plots.find(p => p.kind === 'camp_ranger');
  game._construct(camp);
  camp.musterT = 10;
  game._campT = 0;
  game._updateCamps(SIM_DT);
  assert.equal(camp.musterT, 10 - 0.5 * 1.25);
  game.stats.nests = 2;
  game.exec(command('orders-1', 'volley'));
  game.stats.nests = 5;
  const count = () => game.units.filter(u => u.key === 'ranger').length;
  const before = count();
  game.exec(command('orders-2', 'reserve'));
  assert.equal(count(), before + 2);
  game.steps += ticks(60) - 2;
  game.update(SIM_DT);
  assert.equal(count(), before + 2);
  game.update(SIM_DT);
  assert.equal(count(), before + 4);
});

test('Guest can found first and see choices, host orders benefit each occupied Keep exactly once', () => {
  const party = ['scott', 'danny'];
  const game = make(null, party);
  for (const seat of [1, 0]) {
    const site = map.sites.find(s => s.referenceId === ['P26', 'P13'][seat]);
    Object.assign(game.heroes[seat], { x: site.x, z: site.z + 3 });
    tickOccupation(game, 15);
    assert.ok(game.hqFor(seat));
    assert.equal(siegeBriefing(game).offer.id, 'orders-0');
    game.steps++;
  }
  const before = party.map((_, i) => game.goldFor(i));
  game.exec(command('orders-0', 'chest'));
  assert.deepEqual(party.map((_, i) => game.goldFor(i)), before.map(gold => gold + 40));
  game.steps = game.siegeDoctrine.events[0].at;
  game.exec(command('event-0', 'rangers'));
  for (const seat of [0, 1]) assert.equal(game.units.filter(u => u.key === 'ranger' && u.ownerSeat === seat).length, 2);
  const restored = make(snapshot(game), party);
  assert.equal(stateHash(game), stateHash(restored));
  assert.deepEqual(siegeBriefing(game), siegeBriefing(restored));
});

test('Engineering and medical relief still pay gold when the entire garrison is healthy', () => {
  const game = found();
  const hero = game.heroes[0];
  const troop = game._spawnUnit('ranger', game.hq.cx, game.hq.cz, null, 0);
  const start = game.gold;
  let deliveries = 0;
  for (const event of game.siegeDoctrine.events) {
    game.steps = event.at;
    const { id, options } = siegeBriefing(game).event;
    const aid = options.find(o => o.key === 'engineers' || o.key === 'medics');
    if (!aid) continue;
    if (deliveries >= 2) {
      if (aid.key === 'engineers') game.hq.hp -= 100;
      else { hero.hp -= 5; troop.hp -= 5; }
    }
    game.exec(command(id, aid.key));
    deliveries++;
    assert.equal(game.gold, start + deliveries * 12);
    for (const unit of [game.hq, hero, troop]) assert.equal(unit.hp, unit.maxHp);
  }
  assert.equal(deliveries, 4);
});

test('Rolling volley and Siege corps compound on troop shots at a stronghold', () => {
  const game = found();
  game.exec(command('orders-0', 'muster'));
  game.stats.nests = 5;
  const nest = game.nests[0];
  nest.defendT = 120;
  const unit = game._spawnUnit('ranger', nest.x, nest.z, null, 0);
  game.zombies = [];
  function fire() {
    Object.assign(unit, { x: nest.x + 1, z: nest.z, holdX: nest.x + 1, holdZ: nest.z,
      targetNest: nest, cooldown: 0, retargetT: 10 });
    const hp = nest.hp;
    game._updateUnits(SIM_DT);
    return hp - nest.hp;
  }
  const base = fire();
  assert.ok(base > 0);
  game.exec(command('orders-1', 'volley'));
  assert.ok(Math.abs(fire() - base * 1.3) < 1e-8);
  game.exec(command('orders-2', 'sappers'));
  assert.ok(Math.abs(fire() - base * 1.3 * 1.6) < 1e-8);
});

test('Crossfire improves tower damage and the convoy can reinforce a defended Keep', () => {
  const game = found();
  game.exec(command('orders-0', 'bulwark'));
  game.stats.nests = 2;
  const plot = game.plots.find(p => p.kind === 'tower');
  game._construct(plot);
  const tower = game.buildings.find(b => b.plotId === plot.id);
  function fire() {
    game.zombies = [];
    const target = game._spawnZombie('walker', tower.cx + 2, tower.cz, true);
    tower.cooldown = 0;
    game._updateTowers(SIM_DT);
    return target.maxHp - target.hp;
  }
  const base = fire();
  assert.ok(base > 0);
  game.exec(command('orders-1', 'crossfire'));
  assert.ok(Math.abs(fire() - base * 1.4) < 1e-8);
  const soldiers = () => game.units.filter(u => u.key === 'soldier').length;
  const before = soldiers();
  game.steps = game.siegeDoctrine.events[1].at;
  game.exec(command('event-1', 'soldiers'));
  assert.equal(soldiers(), before + 3);
});

test('a resumed pre-Long Siege save shares the original combat and economy rules', () => {
  const old = snapshot(make());
  delete old.ironRain.longSiege;
  delete old.siegeDoctrine;
  delete old.castleBotsV2;
  const game = make(old);
  game.inputLog = [];
  game.exec({ t: 'found', p: 0, s: nearbyTownClaim(game) });
  game.update(SIM_DT);
  const replay = buildShareReplay(game);
  assert.equal(replayShare(replay, { mapFactory: () => map }).status, 'verified');
  assert.equal(replay.castleRules, 58);
  assert.equal(validateShareReplay({ ...replay, castleRules: '58' }).ok, false);
  assert.equal(validateShareReplay({ ...replay, castleRules: 99 }).ok, false);
});

test('battle 59 saves retain field orders and pre-bot rules in shared replays', () => {
  const old = snapshot(make());
  delete old.castleBotsV2;
  const game = make(old);
  game.inputLog = [];
  game.exec({ t: 'found', p: 0, s: nearbyTownClaim(game) });
  game.exec(command('orders-0', 'muster'));
  game.update(SIM_DT);
  const replay = buildShareReplay(game);
  assert.equal(replayShare(replay, { mapFactory: () => map }).status, 'verified');
  assert.equal(replay.castleRules, 59);
  assert.equal(validateShareReplay({ ...replay, castleRules: 58 }).ok, false);
});

test('a resumed pre-bot team battle shares without enabling new commander rules', () => {
  const party = ['scott', 'danny'];
  const old = snapshot(make(null, party, {}, 'battle-or-ally'));
  delete old.castleBotsV2;
  const game = make(old, party, {}, 'battle-or-ally');
  game.inputLog = [];
  game.update(SIM_DT);
  const replay = buildShareReplay(game);
  assert.equal(replayShare(replay, { mapFactory: () => map }).status, 'verified');
  assert.equal(replay.castleRules, 59);
});
