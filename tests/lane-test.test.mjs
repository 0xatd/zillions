import test from 'node:test';
import assert from 'node:assert/strict';
import { customMapCatalog } from '../src/custom-map-catalog.js';
import { levelById, SIM_DT } from '../src/config.js';
import { LANE_DUEL_ID, LANE_TEST_ID } from '../src/lane-test.js';
import { castleSideResult } from '../src/castle-relations.js';
import { Game } from '../src/game.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';
import { updateSpells } from '../src/hero-spells.js';
import { unitBuffMod } from '../src/combat-buffs.js';
import { stateHash } from '../src/lockstep-hash.js';
import { TerrainField } from '../src/terrain.js';

const level = levelById(LANE_TEST_ID);
function start(snapshot = null) {
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  return new Game(map, 'normal', 'sniper', snapshot, level.id);
}

test('Twin Outposts has one browser entry and practice starts with two built outposts', () => {
  const entry = customMapCatalog().find(map => map.level === LANE_TEST_ID);
  assert.equal(entry.supportsSolo, true);
  assert.equal(entry.supportsHosting, true);
  assert.equal(entry.laneRules, true);
  assert.equal(customMapCatalog().some(map => map.level === LANE_DUEL_ID), false);
  const game = start();
  assert.equal(game.phase, 'live');
  assert.ok(game.hq.alive);
  assert.equal(game.plots.find(plot => plot.kind === 'hq').tier, 1);
  assert.equal(game.upcomingSiege()[0].seconds, 1);
  assert.equal(game.nests[0].name, 'East Outpost');
  assert.equal(game.stance, 'attack');
  assert.equal(game.units.filter(unit => !unit.hero).length, 2);
});

test('both waves reach combat quickly and a paid troop upgrade survives restore', () => {
  const game = start();
  const camp = game.plots.find(plot => plot.kind === 'camp_militia');
  let contacted = false;
  for (let i = 0; i < 20 / SIM_DT; i++) {
    game.update(SIM_DT);
    contacted ||= game.units.some(unit => !unit.hero && unit.target && unit.x > 18 && unit.x < 34);
  }
  assert.equal(contacted, true);
  const before = game.gold;
  game.exec({ t: 'raise', p: 0, id: camp.id });
  assert.ok(game.gold < before);
  for (let i = 0; i < 8 / SIM_DT; i++) game.update(SIM_DT);
  assert.equal(camp.tier, 2);
  const restored = start(game.snapshot());
  assert.equal(restored.nests[0].name, 'East Outpost');
  assert.equal(stateHash(restored), stateHash(game));
  for (let i = 0; i < 3 / SIM_DT; i++) {
    game.update(SIM_DT);
    restored.update(SIM_DT);
  }
  assert.equal(stateHash(restored), stateHash(game));
  game._damageNest(game.nests[0], 99999);
  game.update(SIM_DT);
  assert.equal(game.won, true);
  assert.equal(game.boss, null);
});


test('computer duel starts equal, resumes the computer seat, and can end by destroying a Keep', () => {
  const duel = levelById(LANE_DUEL_ID);
  const startDuel = snapshot => new Game(new TerrainField(duel.seed, duel.theme, duel),
    'normal', ['tynor', 'sniper'], snapshot, duel.id);
  const game = startDuel(null);
  assert.deepEqual(game.heroKeys, ['tynor', 'sniper']);
  assert.equal(game.goldFor(0), game.goldFor(1));
  assert.equal(game.hqFor(0).hp, game.hqFor(1).hp);
  for (let tick = 0; tick < 8 / SIM_DT; tick++) game.update(SIM_DT);
  assert.ok(game.plots.some(plot => plot.ownerSeat === 1 && (plot.work || plot.tier > 1)));
  const resumed = startDuel(game.snapshot());
  assert.equal(stateHash(resumed), stateHash(game));
  for (let tick = 0; tick < 3 / SIM_DT; tick++) {
    game.update(SIM_DT);
    resumed.update(SIM_DT);
  }
  assert.equal(stateHash(resumed), stateHash(game));
  for (let tick = 0; tick < 360 / SIM_DT && !game.over; tick++) game.update(SIM_DT);
  assert.deepEqual(castleSideResult(game.castleRelations).winners, [1]);
  assert.equal(game.hqFor(0), null);
});


test('a duel replay regenerates computer orders instead of playing them twice', () => {
  const level = levelById(LANE_DUEL_ID);
  const game = new Game(new TerrainField(level.seed, level.theme, level),
    'normal', ['tynor', 'sniper'], null, level.id);
  game.inputLog = [];
  game.exec({ t: 'stance', p: 0, s: 'defend' });
  for (let tick = 0; tick < 12 / SIM_DT && !game.over; tick++) game.update(SIM_DT);
  assert.ok(game.stats.spent > 0, 'computer should have purchased an upgrade');
  assert.equal(game.inputLog.length, 1);
  const replay = buildShareReplay(game);
  assert.ok(replay);
  assert.equal(replayShare(replay).status, 'verified');
});


test('duel abilities damage and disable visible rivals without hitting friendly troops', () => {
  const mapLevel = levelById(LANE_DUEL_ID);
  const game = new Game(new TerrainField(mapLevel.seed, mapLevel.theme, mapLevel),
    'normal', ['tynor', 'sniper'], null, mapLevel.id);
  const [tynor, rykus] = game.heroes;
  tynor.x = 21;
  rykus.x = 26;
  const friend = game._spawnUnit('soldier', 27, rykus.z, null, 0);
  const rivalHealth = rykus.hp, allyHealth = friend.hp;
  game.exec({ t: 'cast', p: 0, slot: 1, x: rykus.x, z: rykus.z });
  updateSpells(game, tynor, .6);
  assert.ok(rykus.hp < rivalHealth);
  assert.ok(unitBuffMod(rykus, 'stun'));
  assert.equal(friend.hp, allyHealth);
  assert.equal(unitBuffMod(friend, 'stun'), 0);

  // Let the control wear off before checking the targeted Rail Lance.
  rykus.spellBuffs = {};
  rykus.level = 6;
  const before = tynor.hp;
  game.exec({ t: 'cast', p: 1, slot: 2, id: tynor.id });
  assert.ok(rykus.spells.effects.some(effect => effect.key === 'assassinate'));
  updateSpells(game, rykus, 2.01);
  assert.ok(tynor.hp < before);
  assert.ok(game.events.some(event => event.type === 'shot' && event.abilityKey === 'assassinate'));
});


test('two human commanders in Duel remain human after snapshot restore', () => {
  const duel = levelById(LANE_DUEL_ID);
  const make = (snapshot = null) => new Game(new TerrainField(duel.seed, duel.theme, duel),
    'normal', [{ k: 'sniper' }, { k: 'draco', human: true }], snapshot, duel.id);
  const game = make();
  assert.deepEqual(game.computerSeats, {});
  const restored = make(game.snapshot());
  assert.deepEqual(restored.computerSeats, {});
  assert.equal(stateHash(restored), stateHash(game));
});

test('duel rifle attacks use a cancellable windup and deterministic rival projectiles', () => {
  const duel = levelById(LANE_DUEL_ID);
  const make = (snapshot = null) => new Game(new TerrainField(duel.seed, duel.theme, duel),
    'normal', [{ k: 'sniper' }, { k: 'tynor', human: true }], snapshot, duel.id);
  const game = make();
  const [rykus, tynor] = game.heroes;
  const step = sim => {
    sim.time += SIM_DT;
    sim._updateUnits(SIM_DT);
    sim._updateHero(SIM_DT);
  };
  game.units = [rykus, tynor];
  rykus.x = 21;
  tynor.x = 27;
  tynor.z = rykus.z = 24;
  game.exec({ t: 'hhalt', k: 'stop', p: 1 });
  const health = tynor.hp;

  step(game);
  assert.equal(rykus.attack.id, tynor.id);
  assert.equal(rykus.attack.rival, true);
  assert.equal(tynor.hp, health);
  assert.equal(rykus.attackShots.length, 0);
  game.exec({ t: 'hhalt', k: 'stop', p: 0 });
  step(game);
  assert.equal(rykus.attack, null);
  assert.equal(rykus.attackShots.length, 0);
  game.exec({ t: 'hhalt', k: 'hold', p: 0 });
  for (let frame = 0; frame < 20 && !rykus.attackShots.length; frame++) step(game);
  assert.equal(tynor.hp, health);
  assert.equal(rykus.attackShots[0]?.rival, true);
  assert.ok(game.events.some(event => event.type === 'herorelease'
    && event.heroKey === 'sniper' && event.targetId === tynor.id && event.targetKind === 'rival'));

  game.exec({ t: 'hhalt', k: 'stop', p: 0 });
  const restored = make(game.snapshot());
  const allied = make(game.snapshot());
  allied.castleRelations.sides[1] = allied.castleRelations.sides[0];
  for (let frame = 0; frame < 6; frame++) {
    step(game);
    step(restored);
    step(allied);
    assert.equal(stateHash(restored), stateHash(game));
  }
  assert.ok(tynor.hp < health);
  assert.equal(allied.heroes[1].hp, health);
  assert.ok(game.events.some(event => event.type === 'heroimpact'
    && event.heroKey === 'sniper' && event.targetId === tynor.id && event.damage > 0));
});
