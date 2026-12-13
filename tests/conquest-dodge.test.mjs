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
