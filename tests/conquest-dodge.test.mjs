import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { updateHeroAttack, tickHeroProjectiles } from '../src/hero-attacks.js';
import { spellAfterAttack, spellState, tauntTarget, updateConquestSpells } from '../src/hero-spells.js';
import { unitBuffMod } from '../src/combat-buffs.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
function duel(key, snapshot = null) {
  const g = new Game(map, 'normal', [key, 'aaron', 'sven', 'turtle'], snapshot,
    level.id, 'campaign', { rngSeed:1489 });
  if (!snapshot) {
    g.zombies = [];
    g.units = g.heroes.slice();
    const [hero, , foe] = g.heroes;
    g.addXp(hero, 450);
    Object.assign(hero, { x:30, z:40, facing:Math.PI / 2 });
    Object.assign(foe, { x:31.8, z:40 });
    for (const h of g.heroes) spellState(h);
    g.events = [];
  }
  return g;
}
function cast(g, slot) {
  const { id, x, z } = g.heroes[2];
  g.exec({ t:'cast', p:0, slot, id, x, z });
  assert.ok(g.hero.abilityCds[slot] > 0, g.hero.key + ' cast slot ' + slot);
}
function roll(g) {
  g.exec({ t:'dodge', p:2, x:1, z:0 });
  assert.ok(g.heroes[2].dodgeIT > 0);
}

function shoot(g) {
  const [hero, , foe] = g.heroes;
  for (let frame = 0; frame < 15 && !hero.attackSerial; frame++) updateHeroAttack(g, hero, SIM_DT, 1, foe);
  tickHeroProjectiles(g, hero, .5);
  const impact = g.events.find(e => e.type === 'heroimpact');
  assert.ok(impact, hero.key);
  return impact;
}

test('a point-blank attack keeps the last heading for a standing dodge on both peers', () => {
  // Position pairs observed in the same 2v2 input log on V8 and JavaScriptCore.
  // The rival landed on the same tile as the hero, rounded to the contact grid.
  const peers = [[39.70892507630023, 40.35668904205325], [39.70892507630024, 40.356689042053254]];
  const facing = 1.113286819051993;
  const games = peers.map(([x,z]) => {
    const g = duel('axe');
    const [h, , foe] = g.heroes;
    Object.assign(h, { x, z, facing });
    Object.assign(foe, { x:39.70892524719238, z:40.356689453125 });
    return g;
  });
  const [a,b] = games;
  assert.equal(stateHash(a), stateHash(b));
  for (const g of games) {
    assert.ok(shoot(g).damage > 0);
    g.exec({ t:'dodge', p:0, x:0, z:0 });
    assert.ok(g.hero.dodgeT > 0);
  }
  assert.equal(stateHash(a), stateHash(b));
  assert.equal(a.hero.dodgeX, b.hero.dodgeX);
  assert.equal(a.hero.dodgeZ, b.hero.dodgeZ);
  assert.ok(Math.abs(a.hero.facing - facing) < 1e-12);
  for (let i=0; i<12; i++) {
    for (const g of games) g.update(SIM_DT);
    assert.equal(stateHash(a), stateHash(b));
  }
});

test('a close rival with a distinct bearing still turns the next standing dodge', () => {
  const g = duel('axe');
  Object.assign(g.heroes[2], { x:g.hero.x, z:g.hero.z - .01 });
  assert.ok(shoot(g).damage > 0);
  g.exec({ t:'dodge', p:0, x:0, z:0 });
  assert.ok(Math.abs(g.hero.dodgeX) < 1e-12);
  assert.equal(g.hero.dodgeZ, -1);
});

test('a dodged basic hit grants no resource, mark, slow, stagger or cleave', () => {
  for (const key of ['vesper','kesh','iska','tynor','nightshed','sniper','sven']) {
    const g = duel(key);
    const [h, , foe, flank] = g.heroes;
    Object.assign(flank, { x:32.5, z:40 });
    if (key === 'sniper') h.def = { ...h.def, headshot:{ ...h.def.headshot, chance:1 } };
    roll(g);
    const impact = shoot(g);
    assert.equal(impact.damage, 0, key);
    assert.equal(impact.precision, false, key);
    assert.equal(flank.hp, flank.maxHp, key);
    assert.equal(unitBuffMod(foe, 'speed'), 0, key);
    assert.equal(unitBuffMod(foe, 'stun'), 0, key);
    assert.ok(!h.spells.chill?.[foe.id] && !h.spells.fractures?.[foe.id], key);
    assert.ok(!h.spells.heat && !h.spells.thread, key);
  }
});

test('a shield still receives a hit, while evasion prevents it entirely', () => {
  for (const evade of [true, false]) {
    const g = duel('vesper'), foe = g.heroes[2];
    foe.shieldHp = 100;
    if (evade) foe.mods.evadeChance = 1;
    assert.equal(shoot(g).damage, 0);
    assert.equal(g.hero.spells.thread || 0, evade ? 0 : 1);
    assert.equal(foe.shieldHp === 100, evade);
  }
});

test('a roll avoids impact control, forced movement, taunts and contact bonuses from every field spell family', () => {
  for (const [key, slot] of [
    ['alexander',1], ['tiger',1], ['tiger',2], ['lina',1], ['axe',0], ['sven',0],
    ['tynor',1], ['nightshed',1], ['draco',0], ['sniper',0], ['aaron',2], ['scott',0],
    ['danny',2], ['john',0], ['torren',0], ['torren',2], ['kesh',0], ['rowan',0], ['iska',0],
  ]) {
    const g = duel(key), [hero, , target] = g.heroes;
    roll(g);
    cast(g, slot);
    // Resolve the cast in isolation while the target is still untouchable.
    updateConquestSpells(g, 1.3);
    assert.equal(target.hp, target.maxHp, key);
    assert.equal(target.x, 31.8, key);
    assert.equal(tauntTarget(g, target), null, key);
    for (const kind of ['speed','root','stun']) assert.equal(unitBuffMod(target, kind), 0, key);
    assert.equal(unitBuffMod(hero, 'armor'), 0, key);
    assert.ok(!hero.spells.heat && !hero.spells.soul && !hero.spells.essence, key);
    assert.ok(!hero.spells.chill?.[target.id] && !hero.spells.fractures?.[target.id], key);
    assert.ok(!hero.spells.effects.some(e => e.rootT && e.hit.includes(target.id)), key);
  }
});

test('a roll can evade a fresh curse and keep a saved mark or Chill from detonating', () => {
  for (const key of ['danny', 'axe', 'tynor', 'nightshed', 'iska']) {
    const g = duel(key), [hero, , target] = g.heroes;
    if (hero.def.fractureDuration || key === 'iska') spellAfterAttack(g, hero, target, 20);
    roll(g);
    cast(g, hero.def.fractureDuration ? 0 : 1);
    updateConquestSpells(g, .4);
    assert.equal(target.hp, target.maxHp, key);
    assert.ok(!hero.spells.effects.some(e => e.kind === 'curse'), key);
    if (hero.def.fractureDuration) assert.ok(hero.spells.fractures[target.id] > 0, key);
    if (key === 'iska') assert.ok(hero.spells.chill[target.id] > 0, key);
  }
});

test('a zone can catch the end of a roll after its protected window, also after restore', () => {
  const g = duel('draco');
  // Aim ahead so both the start and end of the roll cross the active field.
  g.exec({ t:'cast', p:0, slot:0, x:34, z:40 });
  roll(g);
  updateConquestSpells(g, SIM_DT);
  assert.equal(unitBuffMod(g.heroes[2], 'speed'), 0);
  const copy = duel('draco', JSON.parse(JSON.stringify(g.snapshot())));
  for (const match of [g, copy]) {
    const foe = match.heroes[2];
    for (let frame = 0; frame < 12 && foe.dodgeIT > 0; frame++) match._updateHeroOne(foe, SIM_DT);
    assert.ok(foe.dodgeT > 0);
    updateConquestSpells(match, SIM_DT);
    assert.ok(unitBuffMod(foe, 'speed') < 0);
  }
  assert.equal(stateHash(g), stateHash(copy));
});

test('rolling after a projectile launches prevents its proc on the live clock and through a save', () => {
  const g = duel('vesper');
  const foe = g.heroes[2];
  foe.x = 38;
  for (const other of g.heroes.slice(1)) other.cooldown = 100;
  g.exec({ t:'horder', p:0, k:'attack', id:foe.id, x:foe.x, z:foe.z });
  for (let i = 0; i < 15 && !g.hero.attackShots.length; i++) g.update(SIM_DT);
  const shot = g.hero.attackShots[0];
  assert.equal(shot.id, foe.id);
  for (let frame = 0; frame < 12 && shot.t > .16; frame++) g.update(SIM_DT);
  roll(g);
  g.events.length = 0;
  const copy = duel('vesper', JSON.parse(JSON.stringify(g.snapshot())));
  assert.equal(stateHash(g), stateHash(copy));
  for (const match of [g, copy]) {
    for (let frame = 0; frame < 7; frame++) match.update(SIM_DT);
    const impact = match.events.find(e => e.type === 'heroimpact' && e.fromId === match.hero.id);
    assert.ok(impact.evaded);
    assert.equal(impact.damage, 0);
    assert.ok(!match.hero.spells.thread);
  }
  assert.equal(stateHash(g), stateHash(copy));
});

test('the next field hash catches a shifted protection window, direction or cooldown', () => {
  const g = duel('iska');
  roll(g);
  const foe = g.heroes[2], hash = stateHash(g);
  for (const key of ['dodgeIT','dodgeT','dodgeCd','dodgeX','dodgeZ']) {
    const original = foe[key];
    foe[key] = original + .01;
    assert.notEqual(stateHash(g), hash, key);
    foe[key] = original;
  }
  assert.equal(stateHash(g), hash);
});

test('one passive evade roll decides damage and control together on every direct field impact', () => {
  for (const [key, slot] of [
    ['alexander',0], ['alexander',1], ['tiger',1], ['lina',1], ['sven',0], ['scott',0],
    ['danny',2], ['torren',0], ['rowan',0], ['iska',0], ['tynor',1], ['nightshed',1],
  ]) for (const evade of [false, true]) {
    const g = duel(key), [hero, , foe] = g.heroes;
    foe.mods.evadeChance = .5;
    let rolls = 0;
    g.rng = () => { rolls++; return evade ? .1 : .9; };
    cast(g, slot);
    updateConquestSpells(g, 1.3);
    const action = hero.def.abilities[slot].key;
    assert.equal(rolls, 1, action);
    assert.equal(foe.hp === foe.maxHp, evade, action);
    if (!evade) continue;
    assert.equal(foe.x, 31.8, action);
    for (const mod of ['root','stun','speed']) assert.equal(unitBuffMod(foe, mod), 0, action);
    assert.ok(!hero.spells.chill?.[foe.id] && !hero.spells.fractures?.[foe.id], action);
    assert.ok(!hero.spells.soul && !hero.spells.essence, action);
    assert.ok(!hero.spells.effects.some(e => e.rootT && e.hit.includes(foe.id)), action);
    assert.equal(g.events.filter(e => e.type === 'evade').length, 1, action);
    assert.equal(g.events.some(e => e.type === 'spellhit'), false, action);
  }
});

test('passive evasion preserves earned marks for a later strike, even after a restore', () => {
  for (const key of ['tynor','nightshed','iska']) {
    const g = duel(key), [hero, , foe] = g.heroes;
    spellAfterAttack(g, hero, foe, 30);
    cast(g, key === 'iska' ? 1 : 0);
    const copy = duel(key, JSON.parse(JSON.stringify(g.snapshot())));
    for (const match of [g, copy]) {
      const [caster, , target] = match.heroes;
      target.mods.evadeChance = 1;
      updateConquestSpells(match, .5);
      assert.equal(target.hp, target.maxHp);
      const marks = key === 'iska' ? caster.spells.chill : caster.spells.fractures;
      assert.ok(marks[target.id] > match.time, key);
      assert.equal(match.events.some(e => e.type === 'fractureburst'), false);
    }
    assert.equal(stateHash(g), stateHash(copy));
  }
});

test('evading damage from a curse or persistent field leaves its duration and slow intact', () => {
  for (const [key, slot] of [['axe',1], ['danny',1], ['sniper',0], ['tynor',2]]) {
    const g = duel(key), [hero, , foe] = g.heroes;
    foe.mods.evadeChance = .5;
    let rolls = 0;
    g.rng = () => ++rolls === 1 ? .1 : .9;
    cast(g, slot);
    const effect = hero.spells.effects[0];
    updateConquestSpells(g, effect.delay + .1);
    assert.equal(rolls, 1, key);
    assert.equal(foe.hp, foe.maxHp, key);
    assert.ok(unitBuffMod(foe, 'speed') < 0, key);
    const remaining = effect.t;
    updateConquestSpells(g, .1);
    assert.equal(rolls, 2, key);
    assert.ok(foe.hp < foe.maxHp, key);
    assert.equal(hero.spells.effects[0].t, remaining - .1, key);
  }
});

test('an active roll or prior lethal hit prevents an extra passive evasion check', () => {
  for (const rolling of [false, true]) {
    const g = duel('iska'), foe = g.heroes[2];
    foe.hp = 1;
    foe.mods.evadeChance = .15;
    let rolls = 0;
    g.rng = () => { rolls++; return .9; };
    if (rolling) roll(g);
    cast(g, 0);
    cast(g, 1);
    updateConquestSpells(g, .5);
    assert.equal(rolls, rolling ? 0 : 1);
    assert.equal(!!foe.dead, !rolling);
  }
});

test('Coil Tide gives one chance to avoid its first mark, then the pool still slows', () => {
  const g = duel('nightshed'), [h, , foe] = g.heroes;
  foe.mods.evadeChance = 1;
  let rolls = 0;
  g.rng = () => { rolls++; return .1; };
  cast(g, 1);
  updateConquestSpells(g, .5);
  assert.equal(unitBuffMod(foe, 'speed'), 0);
  updateConquestSpells(g, .1);
  assert.ok(unitBuffMod(foe, 'speed') < 0);
  assert.equal(rolls, 1);
  assert.equal(foe.hp, foe.maxHp);
  assert.ok(!h.spells.fractures?.[foe.id] && !h.spells.essence);
});
