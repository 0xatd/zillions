import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { applySpellAttackImpact, spellAfterAttack, spellState, updateSpells } from '../src/hero-spells.js';
import { tickUnitBuffs, unitBuffMod } from '../src/combat-buffs.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
function arena(key, save = null, rival = 'sven') {
  const g = new Game(map, 'normal', [key, 'aaron', rival, 'alexander'], save, level.id, 'campaign', { rngSeed: 466 });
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

test('a Thorn Seed breaks a Waystone crossing, while the pinned Draco can still cast a ward', () => {
  const g = arena('rowan', null, 'draco');
  g.zombies = [];
  g.exec({ t:'cast', p:2, slot:2, x:35, z:40 });
  g.exec({ t:'cast', p:0, slot:0, x:32, z:40 });
  for (let i = 0; i < 3; i++) g.update(SIM_DT);
  assert.equal(g.heroes[2].spells.effects[0].kind, 'redeploy');
  const copy = arena('rowan', JSON.parse(JSON.stringify(g.snapshot())), 'draco');
  for (const match of [g, copy]) {
    const draco = match.heroes[2];
    for (let i = 0; i < 5; i++) match.update(SIM_DT);
    assert.equal(unitBuffMod(draco, 'root'), 1);
    assert.equal(draco.spells.effects.length, 0);
    match.exec({ t:'cast', p:2, slot:0, x:34, z:40 });
    assert.equal(draco.spells.effects[0].kind, 'ward');
    for (let i = 0; i < 33; i++) match.update(SIM_DT);
    assert.equal(unitBuffMod(draco, 'root'), 0);
    assert.equal(draco.x, 32);
    assert.equal(match.events.some(e => e.abilityKey === 'relay_step' && e.arrival), false);
  }
  assert.equal(stateHash(g), stateHash(copy));
});

test('Deep Roots reaches a new outer ring without reapplying the snare at any rank', () => {
  for (const rank of [0, 1, 2]) {
    const g = arena('rowan'), [h, , center, edge] = g.heroes;
    g.zombies = [];
    h.level = 8;
    Object.assign(h.upgrades, { aura:rank, passive1:rank, passive2:rank });
    const beyond = g._spawnUnit('soldier', 39.6, 40, null, 2);
    center.x = 36;
    edge.x = 39.4;
    for (const target of [center, edge, beyond]) target.hp = target.maxHp = 1000;
    g.exec({ t:'cast', p:0, slot:0, x:36, z:40 });
    updateSpells(g, h, .2);
    assert.equal(center.spellBuffs['thorn_root:' + h.id].t, [1, 1.2, 1.4][rank]);
    assert.equal(edge.hp, 1000);
    for (let i = 0; i < 3; i++) spellAfterAttack(g, h, center, 40);
    g.exec({ t:'cast', p:0, slot:1 });
    updateSpells(g, h, SIM_DT);
    const seed = [58, 84, 114][rank], bloom = [52, 74, 99][rank] + 3 * [14, 20, 26][rank];
    assert.equal(center.hp, 1000 - 2 * seed - bloom);
    assert.equal(edge.hp, 1000 - seed - bloom);
    assert.equal(unitBuffMod(edge, 'root'), 0);
    assert.equal(beyond.hp, 1000);
  }
});

test('Vault clips both recoil and displacement at occupied cells, keeping the original facing', () => {
  const g = arena('alexander'), [h, , foe] = g.heroes;
  h.facing = Math.PI / 2;
  foe.x = 35.6;
  g.zombies = [];
  const start = {x:h.x, z:h.z}, other = {x:foe.x, z:foe.z};
  g.occ[40 * map.size + 28] = 100;
  g.occ[40 * map.size + 36] = 101;
  g.exec({ t:'cast', p:0, slot:1 });
  assert.ok(h.x < 30 && h.x >= 29);
  assert.ok(foe.x > 35.6 && foe.x < 36);
  assert.ok(g.clearStride(start, h.x, h.z));
  assert.ok(g.clearStride(other, foe.x, foe.z));
  assert.equal(h.facing, Math.PI / 2);
  const stride = g.events.find(e => e.type === 'stride' && e.abilityKey === 'grenade');
  const blast = g.events.find(e => e.type === 'grenade');
  assert.deepEqual([stride.fx,stride.fz,stride.x,stride.z], [start.x,start.z,h.x,h.z]);
  assert.deepEqual([blast.endX,blast.endZ], [h.x,h.z]);
});

test('Vault moves a target at dead center forward, cancels Meridian and leaves Trueflight in the air', () => {
  const g = arena('alexander'), [h, , foe] = g.heroes;
  h.facing = Math.PI / 2;
  foe.x = 35;
  g.zombies = [];
  for (const slot of [3,0,1]) g.exec({ t:'cast', p:0, slot, id:foe.id });
  assert.ok(foe.x > 35);
  assert.deepEqual(h.spells.effects.map(e => e.key), ['trueflight']);
  updateSpells(g, h, 2);
  assert.equal(foe.hp, foe.maxHp - 72 - 84);
});

test('a dodge cannot chain into Vault before the roll ends', () => {
  const g = arena('alexander'), h = g.hero;
  spellState(h).mana = 100;
  g.exec({ t:'dodge', p:0, x:1, z:0 });
  assert.ok(h.dodgeT > 0);
  g.exec({ t:'cast', p:0, slot:1 });
  assert.equal(h.abilityCds[1], 0);
  assert.equal(h.spells.mana, 100);
  assert.equal(g.events.some(e => e.type === 'grenade'), false);
});
