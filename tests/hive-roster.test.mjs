import assert from 'node:assert/strict';
import test from 'node:test';
import { levelById, SIM_DT } from '../src/config.js';
import { CLAIM_SECONDS, KEEP_PRICE } from '../src/claim.js';
import { Game } from '../src/game.js';
import { hiveRoster } from '../src/hive-rosters.js';
import { stateHash } from '../src/lockstep-hash.js';
import { TerrainField } from '../src/terrain.js';
import { placeCrewAtWork } from '../src/builders.js';

function createGame(levelId, snapshot = null) {
  const level = levelById(levelId);
  const map = new TerrainField(level.seed, level.theme, level);
  return new Game(map, 'normal', 'scott', snapshot, levelId, 'campaign', { rngSeed: 123 });
}

test('Barrow and Cinder telegraph their specialized rosters before the armies muster', () => {
  for (const [level, expected] of [[4, ['burrower', 'breaker']], [3, ['brood', 'spore']]]) {
    const game = createGame(level);
    game.foundCity(0, 0);
    const warnings = new Set();
    const arrivals = new Set();
    const firstAdvisoryAt = new Map();
    for (let tick = 0; tick < 175 / SIM_DT && !game.over && arrivals.size < expected.length; tick++) {
      game.update(SIM_DT);
      const advisory = game.specialistAlert();
      if (advisory && !firstAdvisoryAt.has(advisory.roster.specialist)) {
        firstAdvisoryAt.set(advisory.roster.specialist, game.time);
      }
      for (const warning of game.upcomingSiege()) {
        if (warning.roster && warning.seconds <= 7) {
          assert.ok(warning.roster.response.length > 10);
          warnings.add(warning.roster.specialist);
        }
      }
      for (const enemy of game.zombies) {
        if (!expected.includes(enemy.type) || arrivals.has(enemy.type)) continue;
        // The general threat mix can raise a conventional burrower too.
        if (enemy.type !== 'burrower') {
          assert.ok(warnings.has(enemy.type), enemy.type);
          assert.ok(game.time - firstAdvisoryAt.get(enemy.type) >= 20, enemy.type);
        }
        arrivals.add(enemy.type);
      }
    }
    assert.deepEqual([...warnings].filter(type => expected.includes(type)), expected);
    assert.deepEqual([...arrivals], expected);
  }
  assert.equal(hiveRoster(4, 'survival', 0, 1000).specialist, 'burrower');
  assert.equal(hiveRoster(1, 'campaign', 0, 1000), null);
});

test('elite detachment recovery lasts across save and restore', () => {
  const game = createGame(4);
  game.foundCity(0, 0);
  const eligible = game.nests[0];
  game.time = 49;
  for (const nest of game.nests) nest.musterT = nest === eligible ? 0 : 100;
  game.ironRain.prep = 0;
  game._updateHives(SIM_DT);
  assert.ok(eligible.specialistReadyAt >= 82, eligible.specialistReadyAt);
  const restored = createGame(4, game.snapshot());
  assert.equal(restored.nests[0].specialistReadyAt, eligible.specialistReadyAt);
  assert.equal(stateHash(game), stateHash(restored));
  for (const match of [game, restored]) {
    const nest = match.nests[0];
    nest.musterT = 2;
    assert.ok(!match.upcomingSiege().find(front => front.nest === nest)?.roster);
    match.time = nest.specialistReadyAt;
    assert.equal(match.upcomingSiege().find(front => front.nest === nest)?.roster?.specialist, 'burrower');
  }
});

test('a breaker telegraphs structural damage and restores that pending strike', () => {
  const live = createGame(4);
  live.foundCity(0, 0);
  const keep = live.hq;
  const breaker = live._spawnZombie('breaker', keep.cx + 0.9, keep.cz, true);
  live._updateSieger(breaker, SIM_DT, 1);
  assert.equal(breaker.windup.kind, 'breach');
  assert.equal(breaker.windup.targetId, keep.id);
  const health = keep.hp;
  const restored = createGame(4, live.snapshot());
  assert.equal(stateHash(live), stateHash(restored));
  const savedBreaker = restored.zombies.find(enemy => enemy.id === breaker.id);
  for (const [game, enemy] of [[live, breaker], [restored, savedBreaker]]) {
    assert.equal(game.hq.hp, health);
    game._resolveEnemyWindup(enemy, 0.4);
    assert.equal(game.hq.hp, health);
    game._resolveEnemyWindup(enemy, 0.6);
    assert.ok(game.hq.hp < health);
  }
  assert.equal(live.hq.hp, restored.hq.hp);
  assert.equal(stateHash(live), stateHash(restored));
});

test('scout sensors warn of ambushes early and remove the burrower damage bonus against tanks', () => {
  const game = createGame(4);
  const burrower = game._spawnZombie('burrower', 80, 80, true);
  const tank = { key: 'siege_tank', x: 80.5, z: 80 };
  game._windupAmbush(burrower, tank, 1);
  const exposed = burrower.windup;
  game.units.push({ x: 82, z: 80, rosterUpgrade: 'sensors', def: { detectRadius: 6 } });
  game._windupAmbush(burrower, tank, 1);
  assert.ok(burrower.windup.duration > exposed.duration);
  assert.ok(burrower.windup.damage < exposed.damage);
  assert.equal(burrower.windup.kind, 'ambush');
});

test('flyers cross unwalkable ground and spore shots require an airborne target', () => {
  const game = createGame(3);
  const brood = game._spawnZombie('brood', 2, 3, true);
  const spore = game._spawnZombie('spore', 2, 3, true);
  const runner = game._spawnZombie('runner', 2, 3, true);
  game.map.isWalkable = () => false;
  game._moveZombie(runner, 1, 0, 3, SIM_DT, false);
  game._moveZombie(brood, 1, 0, 3, SIM_DT, false);
  assert.equal(runner.x, 2);
  assert.ok(brood.x > 2);
  assert.equal(game._enemyCanTarget(runner, { def: { air: true } }), false);
  assert.equal(game._enemyCanTarget(spore, { def: { air: false } }), false);
  const target = { id: 50000, x: 7, z: 3, hp: 100, def: { air: true } };
  game.units.push(target);
  spore.windup = { targetId: target.id, kind: 'spore', damage: 10, t: 0.3 };
  game._resolveEnemyWindup(spore, 0.4);
  assert.equal(target.hp, 90);
  target.x = 20;
  spore.windup = { targetId: target.id, kind: 'spore', damage: 10, t: 0.3 };
  game._resolveEnemyWindup(spore, 0.4);
  assert.equal(target.hp, 90);
});

test('Rotmire teaches the ground matchups and Black Vale gives each hive a distinct role', () => {
  const roles = [
    [2, ['runner', 'spitter', 'runner']],
    [5, ['breaker', 'burrower', 'brood', 'spore', 'caller']],
  ];
  for (const [level, specialists] of roles) {
    const live = createGame(level);
    live.foundCity(0, 0);
    live.update(SIM_DT);
    assert.equal(live.nests.length, specialists.length);
    for (const [index, specialist] of specialists.entries()) {
      const roster = hiveRoster(level, 'campaign', index);
      assert.equal(roster.specialist, specialist);
      assert.equal(hiveRoster(level, 'survival', index), roster);
      assert.equal(hiveRoster(level, 'daily', index), null);
      assert.equal(hiveRoster(level, 'campaign', index, roster.at - 1), null);
      const nest = live.nests[index];
      live.time = live.foundedAt + roster.at;
      for (const front of live.nests) front.musterT = front === nest ? SIM_DT : 100;
      live.events.length = 0;
      live._updateHives(SIM_DT);
      assert.equal(live.events.find(event => event.type === 'hivemuster')?.specialist, specialist);
      assert.ok(nest.specialistReadyAt > roster.at + 30);
    }
  }
  assert.equal(hiveRoster(1, 'campaign', 0), null);
});

test('authored campaign counters fit the starting purse and intercept the first Black Vale flyers', () => {
  const expected = [
    [2, [['motor_pool', 'recon'], ['camp_militia']], 'scout_jeep'],
    [2, [['camp_sniper'], ['camp_militia']], 'sniper'],
    [5, [['airfield'], ['camp_militia'], ['tower']], 'anti_air'],
  ];
  for (const [level, opening, counter] of expected) {
    const game = createGame(level);
    const landingGold = game.gold;
    const { x, z } = game.map.sites[0];
    Object.assign(game.heroes[0], { x, z });
    game.exec({ t: 'found', s: 0, p: 0 });
    for (let tick = 0; tick < Math.ceil(CLAIM_SECONDS / SIM_DT); tick++) game.update(SIM_DT);
    assert.equal(game.phase, 'live');
    const purse = game.gold;
    assert.equal(purse, landingGold - KEEP_PRICE);
    let spent = 0;
    assert.equal(game.stats.coins, 0);
    for (const [kind, branch = null] of opening) {
      const plot = game.plots.find(plot => plot.kind === kind);
      assert.ok(plot, kind);
      const offer = game.plotOffers(plot).find(offer => offer.branch === branch);
      assert.ok(offer && offer.cost <= game.gold, kind);
      game.exec({ t: 'raise', id: plot.id, b: branch, p: 0 });
      assert.ok(plot.work, kind);
      assert.equal(plot.work.owner, 'crew');
      assert.equal(placeCrewAtWork(game, game.builders, plot), true);
      game._updatePlots(offer.time + SIM_DT);
      spent += offer.cost;
    }
    assert.equal(game.gold, purse - spent);
    const advance = seconds => {
      for (let tick = 0; tick < seconds / SIM_DT && !game.over; tick++) game.update(SIM_DT);
    };
    advance(5);
    assert.ok(game.units.some(unit => unit.key === counter && !unit.dead));
    if (level === 5) {
      // A paid tier-one battery can engage the actual first brood, with no
      // extra spending or loot pickups required to unlock an interceptor.
      advance(170);
      assert.ok(game.events.some(event => event.type === 'hivemuster' && event.specialist === 'brood'));
      const interceptors = new Set(game.units.filter(unit => unit.key === 'anti_air').map(unit => unit.id));
      assert.ok(game.events.some(event => event.type === 'shot' && event.targetAirHeight > 0 && interceptors.has(event.fromId)));
      assert.ok(!game.over);
    }
  }
});
