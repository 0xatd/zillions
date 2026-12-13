import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { pushLaneDuel } from '../src/lane-rival.js';

const level = levelById(CONQUEST_ID);
function field(key, snap = null) {
  const g = new Game(new TerrainField(level.seed, level.theme, level), 'normal',
    [key, 'sven', 'sniper', 'lina'], snap, level.id, 'campaign', { rngSeed:41517 });
  if (!snap) g.heroes.forEach((h, i) => {
    Object.assign(h, { x:[25,18,27,50][i], z:40, orderKind:'stop' });
  });
  return g;
}

test('a field soldier gains allied attack speed and crit against rivals only inside the aura', () => {
  for (const [key, roll, damage, rate] of [
    ['aaron', 0, 12, 2 * 1.08],
    ['john', 0, 21, 2],
    ['john', .16, 12, 2],
    ['tiger', 0, 13.44, 2],
  ]) {
    const g = field(key), rival = g.heroes[2];
    const troop = g._spawnUnit('soldier',26,40,null,0);
    troop.conquestPost = -1;
    troop.expireT = 20;
    troop.temp = true;
    g.rng = () => roll;
    const attack = (amount, speed) => {
      const before = rival.hp;
      troop.cooldown = 0;
      g._updateAuras(SIM_DT);
      g._updateUnits(SIM_DT);
      assert.ok(Math.abs(before - rival.hp - amount) < 1e-6, key + ' damage');
      assert.equal(troop.cooldown, 1 / speed, key + ' rate');
    };
    attack(damage, rate);
    g.hero.x = 7;
    attack(12, 2);
  }
});

test('the same haste applies to the ally stat card and a post wave at the Keep', () => {
  const g = field('aaron'), ally = g.heroes[1];
  const keep = g.hqFor(2);
  g.buildings = g.buildings.filter(b => b.kind !== 'tower');
  g.units = g.heroes.slice(); // Isolate the Keep from its starting defenders.
  const rate = g.heroStats(ally).rate;
  const troop = g._spawnUnit('ranger', keep.cx - 5, keep.cz, null, 0);
  for (const h of [ally,g.hero]) Object.assign(h,{x:troop.x, z:troop.z});
  g._updateAuras(SIM_DT);
  assert.equal(g.heroStats(ally).rate, rate * 1.08);
  troop.cooldown = 0;
  const before = keep.hp;
  pushLaneDuel(g, troop, SIM_DT);
  assert.ok(keep.hp < before);
  assert.equal(troop.cooldown, 1 / (troop.def.rof * 1.08));
});

test('the next guard slam keeps pre-snapshot armor on troops and their allied hero', () => {
  const g = field('turtle'), guard = g.zombies[0];
  Object.assign(g.hero,{x:guard.x-3, z:guard.z});
  Object.assign(g.heroes[1],{x:guard.x-4, z:guard.z});
  const troop = g._spawnUnit('soldier', guard.x-.4, guard.z, null, 0);
  troop.conquestPost = -1;
  troop.expireT = 20;
  troop.temp = true;
  troop.cooldown = guard.atkT = SIM_DT * 1.5;
  guard.targetU = troop;
  guard.retarget = 1;
  for (let i=0; i<24; i++) {
    g.update(SIM_DT);
    if (guard.windup?.t <= SIM_DT + 1e-6) break;
  }
  assert.ok(guard.windup?.t <= SIM_DT + 1e-6);
  const copy = field('turtle', JSON.parse(JSON.stringify(g.snapshot())));
  const other = copy.units.find(u=>u.id === troop.id);
  for (const u of [troop,other,g.heroes[1],copy.heroes[1]]) assert.equal(u.auraArmor,.15);
  assert.equal(stateHash(g),stateHash(copy));
  other.auraArmor = 0;
  assert.notEqual(stateHash(g),stateHash(copy));
  other.auraArmor = troop.auraArmor;
  const before = troop.hp;
  for (let i=0; i<60; i++) {
    g.update(SIM_DT);
    copy.update(SIM_DT);
    if (!i) assert.ok(troop.hp < before);
    assert.equal(troop.hp,other.hp);
    assert.equal(stateHash(g),stateHash(copy));
  }
});

test('leaving Warding Field before the next shot agrees across a JSON restore', () => {
  const g = field('aaron'), guard = g.zombies[0];
  Object.assign(g.hero,{x:guard.x-3, z:guard.z});
  const troop = g._spawnUnit('soldier', guard.x-.4, guard.z, null, 0);
  troop.cooldown = SIM_DT * 1.5;
  troop.conquestPost = -1;
  troop.expireT = 20;
  troop.temp = true;
  g.update(SIM_DT);
  assert.equal(troop.auraHaste, 1.08);
  g.hero.x = troop.x-6.52;
  const copy = field('aaron', JSON.parse(JSON.stringify(g.snapshot())));
  for (let i=0; i<60; i++) {
    g.update(SIM_DT);
    copy.update(SIM_DT);
    if (!i) assert.equal(troop.cooldown, 1 / troop.def.rof);
    assert.equal(stateHash(g),stateHash(copy));
  }
});
