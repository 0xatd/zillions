import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { applySpellAttackImpact, updateSpells } from '../src/hero-spells.js';
import { tickUnitBuffs, unitBuffMod } from '../src/combat-buffs.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
function arena(key, save = null) {
  const g = new Game(map, 'normal', [key, 'aaron', 'sven', 'john'], save, level.id, 'campaign', { rngSeed: 466 });
  if (save) return g;
  g.units = [...g.heroes];
  for (const [seat, hero] of g.heroes.entries()) {
    Object.assign(hero, { x:[30, 15, 32, 60][seat], z:40, level:4, cooldown:100 });
    g._refreshHeroDerived(hero, false);
    g.exec({ t:'hhalt', p:seat, k:'hold' });
  }
  const guard = g.zombies.find(z => z.id === g.conquest.sites[0].guardIds[0]);
  g.zombies = [guard];
  Object.assign(guard, { x:32, z:40 });
  return g;
}

test('landing Stonebound after Earthfall cannot shorten the earlier stun', () => {
  const g = arena('scott'), [h, ,rival] = g.heroes;
  const troop = g._spawnUnit('soldier', 32, 40, null, 2);
  troop.hp = troop.maxHp = 450;
  g.exec({ t:'cast', p:0, slot:0 });
  g.exec({ t:'cast', p:0, slot:1, x:32, z:40 });
  updateSpells(g, h, SIM_DT);
  for (const target of [rival, troop]) {
    assert.equal(target.spellBuffs['rival_stun:' + h.id].t, .8);
    tickUnitBuffs(target, .5);
    assert.equal(unitBuffMod(target, 'stun'), 1);
    tickUnitBuffs(target, .31);
    assert.equal(unitBuffMod(target, 'stun'), 0);
  }
});

test('Winter Touch waits behind a stronger Rime Lance slow and ends on its own clock', () => {
  const g = arena('iska'), [h, , rival] = g.heroes;
  const troop = g._spawnUnit('soldier', 32, 40, null, 2);
  g.exec({ t:'cast', p:0, slot:0, x:35, z:40 });
  updateSpells(g, h, .2);
  for (const target of [rival, troop]) {
    tickUnitBuffs(target, .2);
    const touch = { slow:h.def.trait.slow[0] };
    applySpellAttackImpact(g, target, touch, h.x, h.z, h);
    assert.equal(unitBuffMod(target, 'speed'), -.48);
    tickUnitBuffs(target, .41);
    assert.equal(unitBuffMod(target, 'speed'), touch.slow - 1);
    tickUnitBuffs(target, .2);
    assert.equal(unitBuffMod(target, 'speed'), 0);
  }
});

test('even stunned guards shed each slow on time, including the weaker one in a restored match', () => {
  const g = arena('iska'), h = g.hero, guard = g.zombies[0];
  g.exec({ t:'cast', p:0, slot:0, x:35, z:40 });
  updateSpells(g, h, .2);
  assert.equal(guard.slowMul, .52);
  guard.stunT = 2;
  for (let i = 0; i < 6; i++) g.update(SIM_DT);
  applySpellAttackImpact(g, guard, { slow:.85 }, h.x, h.z);
  assert.equal(guard.slowMul, .52);
  const copy = arena('iska', JSON.parse(JSON.stringify(g.snapshot())));
  assert.equal(stateHash(g), stateHash(copy));
  const timers = copy.zombies[0].fieldSlows, prior = timers[.85];
  timers[.85] = .2;
  assert.notEqual(stateHash(g), stateHash(copy));
  timers[.85] = prior;
  for (const match of [g, copy]) {
    for (let i = 0; i < 13; i++) match.update(SIM_DT);
    assert.equal(match.zombies[0].slowMul, .85);
    for (let i = 0; i < 6; i++) match.update(SIM_DT);
    assert.equal(match.zombies[0].slowMul, 1);
    assert.equal(match.zombies[0].slowT, 0);
    assert.ok(match.zombies[0].stunT > 0);
  }
  assert.equal(stateHash(g), stateHash(copy));
});

test('a guard leaving an old freeze does not carry that speed into a new ward', () => {
  const g = arena('draco'), guard = g.zombies[0];
  Object.assign(guard, { slowT:0, slowMul:.15 });
  g.exec({ t:'cast', p:0, slot:0, x:32, z:40 });
  updateSpells(g, g.hero, SIM_DT);
  assert.equal(guard.slowMul, .72);
});
