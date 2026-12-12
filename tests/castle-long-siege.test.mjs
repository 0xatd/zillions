import assert from 'node:assert/strict';
import test from 'node:test';
import { CASTLE_FLAGSHIP_ID, SIM_DT, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { stateHash } from '../src/lockstep-hash.js';
import { regentExposed, supportedSiegeVolley } from '../src/castle-long-siege.js';

const level = levelById(CASTLE_FLAGSHIP_ID);
const map = new TerrainField(level.seed, level.theme, level);
const west = map.sites.findIndex(s => s.referenceId === 'defended-west-cove');
const make = (snap = null, difficulty = 'normal', keys = 'sniper', mode = 'campaign') =>
  new Game(map, difficulty, keys, snap, level.id, mode,
    { rngSeed: 43, builderOpening: true, instantTownClaim: true });
const save = g => JSON.parse(JSON.stringify(g.snapshot()));

test('scouts reach the Keep during preparation, with the first regular musters still at 110s', () => {
  const game = make();
  game.foundCity(west);
  const patrol = game.zombies.filter(z => z.wave);
  assert.equal(patrol.length, 5);
  const source = game.nests.find(n => patrol.every(z => Math.hypot(z.x - n.x, z.z - n.z) < 9));
  assert.ok(source?.alive);
  assert.deepEqual(game.upcomingSiege().map(s => s.seconds), [110, 110]);
  for (let tick = 0; tick < 30 / SIM_DT; tick++) game.update(SIM_DT);
  assert.ok(game.stats.kills > 0);
  assert.equal(game.threat, 0);
  assert.equal(game.nests[source.id].musterT, 30);
  const restored = make(save(game));
  assert.equal(stateHash(game), stateHash(restored));
  assert.deepEqual(restored.nests.map(n => n.maxHp), game.nests.map(n => n.maxHp));
});

test('old saves preserve original defenses, multiplayer keeps full fronts and rivals skip the Regent', () => {
  const fresh = make();
  const old = save(fresh);
  delete old.ironRain.longSiege;
  old.nests[0][0] = 15000;
  const legacy = make(old);
  legacy.foundCity(west);
  assert.equal(legacy.nests[0].hp, 15000);
  assert.equal(legacy.nests[0].maxHp, 15120);
  assert.ok(!legacy.zombies.some(z => z.wave));
  const party = ['sniper', 'alexander'];
  assert.equal(make(null, 'normal', party).nests[0].maxHp, 15120);
  assert.equal(make(null, 'normal', party, 'battle-or-ally').ironRain, null);
  assert.equal(fresh.nests[0].maxHp, 13608);
  assert.ok(make(null, 'brutal').nests[0].maxHp > fresh.nests[0].maxHp);
});

test('a siege volley rewards different camp units at a front alongside a living hero', () => {
  const game = make();
  game.foundCity(west);
  game.setStance('attack');
  assert.match(game.messages.at(-1).text, /two different camp troop types.*35%/);
  const n = game.nests[0];
  const attacker = game._spawnUnit('soldier', n.x, n.z);
  game._spawnUnit('soldier', n.x, n.z);
  const supported = () => supportedSiegeVolley(game, attacker, n);
  Object.assign(game.hero, { x: n.x, z: n.z });
  assert.equal(supported(), false);
  const support = game._spawnUnit('ranger', n.x, n.z);
  assert.equal(supported(), true);
  for (const key of ['dead', 'temp']) {
    support[key] = true;
    assert.equal(supported(), false);
    support[key] = false;
  }
  game.hero.dead = true;
  assert.equal(supported(), false);
  game.hero.dead = false;
  game.hero.x += 21;
  assert.equal(supported(), false);
});

test('Brutal sends heavy escorts from living fronts only', () => {
  const game = make(null, 'brutal');
  game.foundCity(west);
  const front = game.nests[0];
  const count = game.zombies.length;
  game._hiveMuster(front, 1);
  assert.ok(game.zombies.length > count + 1);
  const escort = game.zombies.at(-1);
  assert.equal(escort.type, 'brute');
  assert.ok(Math.hypot(front.x - escort.x, front.z - escort.z) < 9);
  front.alive = false;
  game._hiveMuster(front, 1);
  assert.equal(game.zombies.at(-1), escort);
});

function strike() {
  const game = make();
  game.foundCity(west);
  game.zombies = [];
  for (const n of game.nests) game._damageNest(n, n.hp);
  game._updateSiege(SIM_DT);
  const boss = game.boss;
  assert.equal(game.liveNests(), 0);
  Object.assign(game.hero, { x: boss.x, z: boss.z });
  boss.roarT = SIM_DT;
  game._updateBoss(boss, SIM_DT);
  assert.equal(boss.windup.kind, 'regent');
  assert.equal(boss.windup.duration, 2);
  return game;
}

test('the Regent locks a dodgeable point and restores during windup and exposure', () => {
  const game = strike();
  const charge = save(game);
  const evade = g => {
    const { hero, boss } = g;
    const hp = hero.hp;
    hero.x += 5;
    g._resolveEnemyWindup(boss, 2);
    assert.equal(hero.hp, hp);
    assert.equal(regentExposed(boss), true);
    assert.equal(boss.stunT, 3);
    const before = boss.hp;
    g.damageZombie(boss, 100, hero.x, hero.z);
    assert.equal(before - boss.hp, 126); // 16% armor, then 50% bonus
    return stateHash(g);
  };
  const hash = evade(game);
  assert.equal(evade(make(charge)), hash);
  const restored = make(save(game));
  assert.equal(regentExposed(restored.boss), true);
  assert.equal(stateHash(restored), hash);
  for (let tick = 0; tick <= 3 / SIM_DT; tick++) restored._updateBoss(restored.boss, SIM_DT);
  assert.equal(regentExposed(restored.boss), false);
});

test('the Regent punishes standing still, a stun interrupts, and enrage shortens the warning', () => {
  const game = strike();
  const { boss, hero } = game;
  const hp = hero.hp;
  game._resolveEnemyWindup(boss, 2);
  assert.ok(hero.hp < hp);
  assert.equal(regentExposed(boss), false);
  game.damageZombie(boss, boss.maxHp * 0.75, hero.x, hero.z);
  assert.equal(boss.enraged, true);
  boss.roarT = SIM_DT;
  game._updateBoss(boss, SIM_DT);
  assert.equal(boss.windup.duration, 1.5);
  boss.stunT = 0.2;
  game._updateBoss(boss, SIM_DT);
  assert.equal(boss.windup, null);
  assert.equal(regentExposed(boss), true);
  game.damageZombie(boss, boss.maxHp, hero.x, hero.z);
  assert.equal(game.won, true);
});

test('Long Siege keeps the same plot IDs across rounding differences in grid distances', () => {
  const game = make();
  const parcels = () => [
    ['defended-west-cove', [12, 15]],
    ['P14', [15, 18]],
    ['P21', [19]],
  ].map(([referenceId, ids]) => {
    const site = map.sites.findIndex(s => s.referenceId === referenceId);
    const plots = game._sitePlots(site, 0);
    return ids.map(id => {
      const { kind, cx, cz } = plots.find(p => p.id === id);
      return [kind, cx, cz];
    });
  });
  const expected = [
    [['house', 72, 112], ['house', 70, 108]],
    [['house', 311, 207], ['house', 295, 203]],
    [['mine', 67, 364]],
  ];
  assert.deepEqual(parcels(), expected);
  // For small integer grid offsets, a direct square root and a scaled
  // hypotenuse can round to adjacent doubles. Both are valid engine results.
  const native = Math.hypot;
  try {
    Math.hypot = (...values) => values.length === 2
      ? Math.sqrt(values[0] ** 2 + values[1] ** 2) : native(...values);
    assert.deepEqual(parcels(), expected);
  } finally {
    Math.hypot = native;
  }
});
