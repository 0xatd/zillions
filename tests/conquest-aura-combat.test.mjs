import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { tickUnitBuffs, unitBuffMod } from '../src/combat-buffs.js';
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

test('Heavy Gravity catches visible rival troops and guards without slowing captains or allies', () => {
  const g = field('scott'), [h, , foe] = g.heroes;
  g.units = [...g.heroes];
  const guard = g.zombies[0];
  g.zombies = [guard];
  Object.assign(guard, { x:27, z:40 });
  const near = g._spawnUnit('soldier',27,40,null,2);
  const ally = g._spawnUnit('soldier',27,40,null,1);
  const edge = g._spawnUnit('ranger',32,40,null,3);
  const concealed = g._spawnUnit('soldier',27,40,null,3);
  concealed.weaveT = 1;
  g._updateAuras(SIM_DT);
  assert.equal(unitBuffMod(near,'speed'), .65 - 1);
  assert.equal(guard.slowMul, .65);
  assert.equal(h.auraEnemies, 2);
  for (const unit of [foe, ally, edge, concealed]) assert.equal(unitBuffMod(unit,'speed'), 0);
  h.upgrades.aura = 3;
  for (let i = 0; i < 9; i++) g._updateAuras(SIM_DT);
  const speed = g.heroAuraEffect(h).slow;
  assert.equal(guard.slowMul, speed);
  assert.equal(unitBuffMod(edge,'speed'), speed - 1);
  tickUnitBuffs(edge, .61);
  assert.equal(unitBuffMod(edge,'speed'), 0);
});

test('Daniel drains nearby soldiers on the guard clock with healing capped at three targets', () => {
  const g = field('danny'), [h, , rival] = g.heroes;
  g.units = [...g.heroes];
  g.zombies = [];
  h.hp = 25;
  const foes = Array.from({length:6}, () => g._spawnUnit('soldier',27,40,null,2));
  const ally = g._spawnUnit('soldier',27,40,null,1);
  const distant = g._spawnUnit('soldier',33,40,null,2);
  for (let i = 0; i < 90; i++) g._updateAuras(SIM_DT);
  for (const unit of foes) assert.equal(unit.hp, unit.maxHp - 15);
  for (const unit of [rival, ally, distant]) assert.equal(unit.hp, unit.maxHp);
  assert.equal(h.hp, 25 + 3 * 15 * .5);
  h.weaveT = 2;
  for (let i = 0; i < 15; i++) g._updateAuras(SIM_DT);
  assert.equal(h.auraEnemies, 0);
  assert.equal(h.hp, 25 + 3 * 15 * .5);
  for (const unit of foes) {
    assert.equal(unit.hp, unit.maxHp - 15);
    assert.equal(unit.auraSources.length, 0);
  }
});

test('a shield or overkill cannot give Daniel extra health, and a saved pulse retains its deadline', () => {
  const g = field('danny'), h = g.hero;
  g.units = [...g.heroes];
  g.zombies = [];
  h.hp = 25;
  const shielded = g._spawnUnit('soldier',27,40,null,2);
  shielded.shieldHp = 3;
  const weak = g._spawnUnit('soldier',27,40,null,2);
  weak.hp = .5;
  g._updateAuras(SIM_DT);
  assert.equal(h.hp, 25.25);
  assert.equal(shielded.hp, shielded.maxHp);
  assert.equal(shielded.shieldHp, 1.5);
  assert.ok(weak.dead);
  g.units = g.units.filter(u => !u.dead);
  const copy = field('danny', JSON.parse(JSON.stringify(g.snapshot())));
  assert.equal(stateHash(g), stateHash(copy));
  copy.hero._auraT += SIM_DT;
  assert.notEqual(stateHash(g), stateHash(copy));
  copy.hero._auraT = h._auraT;
  for (const match of [g, copy]) {
    for (let i = 0; i < 9; i++) match._updateAuras(SIM_DT);
    assert.equal(match.hero.hp, 25.25);
    assert.equal(match.units.find(u => u.id === shielded.id).shieldHp, 0);
    for (let i = 0; i < 9; i++) match._updateAuras(SIM_DT);
    assert.equal(match.hero.hp, 26);
  }
  assert.equal(stateHash(g), stateHash(copy));
});
