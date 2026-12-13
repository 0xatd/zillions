import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { spellAfterAttack, spellOnAttackTaken, spellState, updateSpells } from '../src/hero-spells.js';
import { tickHeroProjectiles, updateHeroAttack } from '../src/hero-attacks.js';

const level = levelById(CONQUEST_ID);
function arena(key, snapshot = null) {
  const field = new Game(new TerrainField(level.seed, level.theme, level), 'normal',
    [key, 'aaron', 'sven', 'john'], snapshot, level.id, 'campaign', { rngSeed: 43151 });
  if (!snapshot) {
    Object.assign(field.hero, { x: 30, z: 40, level: 6 });
    Object.assign(field.heroes[2], { x: 33, z: 40 });
    field.events = [];
  }
  return field;
}

test('each field cue keeps the casting seat, spell key and resolved aim point', () => {
  for (const [key, slot, type] of [
    ['scott', 0, 'spellhit'], ['aaron', 0, 'summon'], ['sniper', 1, 'stride'],
    ['tiger', 1, 'groundstrike'], ['john', 1, 'brewzone'], ['aaron', 1, 'mend'],
  ]) {
    const game = arena(key);
    const hero = game.hero;
    const ab = hero.def.abilities[slot];
    game.exec({ t: 'cast', p: 0, slot, x: 33, z: 40 });
    updateSpells(game, hero, .75);
    const cue = game.events.find(e => e.type === type);
    const cast = game.events.find(e => e.type === 'cast');
    assert.deepEqual([cast.targetX, cast.targetZ], [ab.target === 'point' ? 33 : 30, 40], key);
    for (const event of [cast, cue]) {
      assert.ok(event, key + ' ' + type);
      assert.deepEqual([event.heroId, event.heroKey, event.slot, event.abilityKey], [hero.id, key, slot, ab.key]);
    }
    if (type === 'spellhit') assert.equal(cue.damage, game.heroes[2].maxHp - game.heroes[2].hp);
  }
});

test('an in-flight projectile retains its release duration and lands exactly once across restore', () => {
  const game = arena('sniper');
  const target = game.heroes[2];
  for (let i = 0; i < 18 && !game.hero.attackShots.length; i++) {
    updateHeroAttack(game, game.hero, SIM_DT, 1, target);
  }
  const release = game.events.find(e => e.type === 'herorelease');
  tickHeroProjectiles(game, game.hero, SIM_DT);
  const restored = arena('sniper', JSON.parse(JSON.stringify(game.snapshot())));
  for (const match of [game, restored]) {
    const [shot] = match.hero.attackShots;
    assert.equal(shot.duration, release.duration);
    assert.ok(shot.t > 0 && shot.t < shot.duration);
    tickHeroProjectiles(match, match.hero, .5);
    tickHeroProjectiles(match, match.hero, .5);
    assert.equal(match.events.filter(e => e.type === 'heroimpact').length, 1);
    assert.ok(match.heroes[2].hp < target.maxHp);
  }
  assert.equal(stateHash(game), stateHash(restored));
});

function strikes(game, key) {
  return game.events.filter(e => e.type === 'groundstrike' && e.abilityKey === key);
}

test('Thorn Rain lands once after its delay even when restored between cast and impact', () => {
  const g = arena('sniper');
  g.exec({ t:'cast', p:0, slot:0, x:33, z:40 });
  updateSpells(g, g.hero, 1);
  assert.equal(strikes(g, 'shrapnel').length, 0);
  const saved = arena('sniper', JSON.parse(JSON.stringify(g.snapshot())));
  for (const match of [g, saved]) {
    updateSpells(match, match.hero, .3);
    updateSpells(match, match.hero, .5);
    const hits = strikes(match, 'shrapnel');
    assert.equal(hits.length, 1);
    assert.deepEqual([hits[0].x, hits[0].z, hits[0].slot], [33,40,0]);
    assert.ok(match.events.indexOf(hits[0]) < match.events.findIndex(e => e.type === 'brewzone'));
  }
});

test('ground fields announce the first active step once at 30 Hz, even across a save', () => {
  for (const [key, slot] of [
    ['sniper',0], ['tiger',2], ['tynor',2], ['nightshed',2], ['aaron',2], ['john',1],
  ]) {
    const g = arena(key);
    const ability = g.hero.def.abilities[slot];
    g.exec({ t:'cast', p:0, slot, x:33, z:40 });
    let count = 0, saved;
    for (let frame = 1; frame <= 50; frame++) {
      updateSpells(g, g.hero, SIM_DT);
      const cues = strikes(g, ability.key);
      if (frame * SIM_DT < ability.delay) assert.equal(cues.length, 0, key);
      count += cues.length;
      if (cues.length && !saved) {
        assert.equal(frame, Math.max(1, Math.ceil((ability.delay || 0) / SIM_DT)), key);
        const cue = cues[0];
        assert.deepEqual([cue.slot, cue.heroId, cue.x, cue.z, cue.radius], [slot, g.hero.id, 33, 40, ability.radius]);
        assert.ok(g.events.indexOf(cue) < g.events.findIndex(e => e.type === 'brewzone'));
        saved = arena(key, JSON.parse(JSON.stringify(g.snapshot())));
      }
      g.events = [];
    }
    assert.equal(count, 1, key);
    updateSpells(saved, saved.hero, SIM_DT);
    assert.equal(strikes(saved, ability.key).length, 0, key);
  }
});

test('Great Cleave gives one cue for the whole sweep and none when the flank is empty', () => {
  const g = arena('sven');
  const [hero, , primary, other] = g.heroes;
  Object.assign(primary, { x:31, z:40 });
  spellAfterAttack(g, hero, primary, 55);
  assert.equal(strikes(g, 'great_cleave').length, 0);
  Object.assign(other, { x:32, z:40 });
  g._spawnZombie('brute', 33, 40, true);
  spellAfterAttack(g, hero, primary, 55);
  const hits = strikes(g, 'great_cleave');
  assert.equal(hits.length, 1);
  assert.deepEqual([hits[0].heroId, hits[0].slot, hits[0].x, hits[0].fx], [hero.id, 3, 31, 30]);
});

test('Counter Helix waits for the deferred damage and a fully absorbed counter stays quiet', () => {
  for (const shielded of [false, true]) {
    const g = arena('axe');
    const [hero, , first, other] = g.heroes;
    for (const target of [first, other]) {
      Object.assign(target, { x:31, z:40, shieldHp:shielded ? 150 : 0 });
    }
    g._volleyDefeats = [];
    for (let i = 0; i < 7; i++) spellOnAttackTaken(g, hero, first);
    assert.equal(strikes(g, 'counter_helix').length, 0);
    g._updateHero(SIM_DT);
    assert.equal(strikes(g, 'counter_helix').length, shielded ? 0 : 1);
  }
});

test('Waystone identifies departure and arrival at their actual coordinates', () => {
  const game = arena('draco');
  game.exec({ t:'cast', p:0, slot:2, x:33, z:40 });
  updateSpells(game, game.hero, 2);
  const pulses = game.events.filter(e => e.type === 'mend' && e.abilityKey === 'relay_step');
  assert.deepEqual(pulses.map(e => [e.arrival, e.heroId, e.slot, e.x, e.z]),
    [[false, game.hero.id, 2, 30, 40], [true, game.hero.id, 2, 33, 40]]);
});

test('healing cues identify only captains who recovered health, once per effect', () => {
  for (const [key, slot, type] of [
    ['vesper', 0, 'mend'], ['vesper', 1, 'brewzone'], ['vesper', 2, 'mend'],
    ['rowan', 2, 'mend'], ['aaron', 1, 'mend'], ['draco', 0, 'brewzone'],
    ['nightshed', 2, 'brewzone'], ['john', 1, 'brewzone'],
  ]) {
    const g = arena(key), [h, ally, rival] = g.heroes;
    const troop = g._spawnUnit('soldier', 31, 40, null, 0);
    troop.hp = 1;
    h.hp = h.maxHp - 2;
    Object.assign(ally, { x:31, z:40, hp:ally.maxHp - 1 });
    Object.assign(rival, { x:31, z:40, hp:120 });
    g.exec({ t:'cast', p:0, slot, x:31, z:40 });
    updateSpells(g, h, .75);
    const cues = g.events.filter(e => e.type === type && e.recipients);
    assert.equal(cues.length, 1, key);
    assert.deepEqual(cues[0].recipients, [
      { id:h.id, x:30, z:40, heal:2 },
      { id:ally.id, x:31, z:40, heal:1 },
    ], key);
    assert.ok(troop.hp > 1);
    g.events.length = 0;
    updateSpells(g, h, 1);
    assert.ok(!g.events.some(e => e.recipients), key + ' full health');
  }
});

test('personal healing reports the capped health restored without emitting a second cue', () => {
  for (const key of ['kesh', 'john']) {
    const g = arena(key), [h, , rival] = g.heroes;
    h.hp -= 1;
    if (key === 'kesh') {
      g.exec({ t:'cast', p:0, slot:1 });
      updateSpells(g, h, .3);
    } else {
      for (let i = 0; i < 3; i++) spellAfterAttack(g, h, rival, 20);
    }
    const cues = g.events.filter(e => e.type === 'mend');
    assert.equal(cues.length, 1, key);
    assert.deepEqual(cues[0].recipients, [{ id:h.id, x:30, z:40, heal:1 }], key);
  }
});

test('field pulses count each beat once across a save even without an enemy in range', () => {
  for (const [key, type, total] of [
    ['rowan', 'mend', 5], ['iska', 'groundstrike', 4], ['vesper', 'mend', 4],
    ['kesh', 'groundstrike', 5], ['turtle', 'groundstrike', 6],
  ]) {
    const g = arena(key);
    g.units = [...g.heroes];
    g.zombies = [];
    Object.assign(g.heroes[2], { x:55, z:40 });
    g.exec({ t:'cast', p:0, slot:2, x:30, z:40 });
    const cues = game => game.events.filter(e => e.type === type && e.slot === 2 && e.heroId === game.hero.id);
    for (let i = 0; i < 16; i++) updateSpells(g, g.hero, SIM_DT);
    assert.deepEqual(cues(g).map(e => [e.pulse, e.total]), [[1, total]], key);
    const copy = arena(key, JSON.parse(JSON.stringify(g.snapshot())));
    for (const match of [g, copy]) {
      match.events.length = 0;
      for (let i = 0; i < total * 30; i++) updateSpells(match, match.hero, SIM_DT);
      assert.deepEqual(cues(match).map(e => [e.pulse, e.total]),
        Array.from({ length:total - 1 }, (_, i) => [i + 2, total]), key);
    }
  }
});

test('an empowered attack announces its bonus on release and on actual damage including restored shots', () => {
  for (const [key, field, bonus] of [
    ['scott', 'faultT', 'fault_charge'], ['danny', 'ambushT', 'ambush'],
    ['corvin', 'quillT', 'sharp_quill'], ['kesh', 'heat', 'hot_blood'],
  ]) for (const trial of ['normal', 'charged', 'shielded']) {
    const g = arena(key), h = g.hero, target = g.heroes[2];
    target.x = 31;
    if (trial !== 'normal') spellState(h)[field] = 2;
    if (trial === 'shielded') target.shieldHp = 500;
    const hits = [];
    for (let i = 0; i < 30 && !g.events.some(e => e.type === 'herorelease'); i++) {
      updateHeroAttack(g, h, SIM_DT, 1, target, false, hits);
    }
    const release = g.events.find(e => e.type === 'herorelease');
    assert.equal(release?.empowered, trial === 'normal' ? undefined : bonus, key + ' ' + trial);
    let match = g;
    if (h.attackShots.length) {
      assert.ok(!('empowered' in h.attackShots[0]));
      match = arena(key, JSON.parse(JSON.stringify(g.snapshot())));
      tickHeroProjectiles(match, match.hero, .6);
    } else {
      for (const hit of hits) hit();
    }
    const impact = match.events.find(e => e.type === 'heroimpact');
    assert.equal(impact.serial, release.serial);
    assert.equal(impact.empowered, trial === 'charged' ? bonus : undefined, key + ' ' + trial);
  }
});

test('targeted spell shots identify the recipient and signal Dusk Fall and Final Toll resets', () => {
  for (const [key, slot] of [['corvin', 2], ['sven', 0], ['sniper', 2], ['axe', 2]]) {
    for (const low of [true, false]) {
      const g = arena(key), h = g.hero, target = g.heroes[2];
      target.x = 31;
      target.hp = target.maxHp = low ? 10 : 1000;
      g.exec({ t:'cast', p:0, slot, id:target.id, x:target.x, z:target.z });
      updateSpells(g, h, 3);
      const shot = g.events.find(e => e.type === 'shot' && e.heroId === h.id);
      assert.equal(shot?.targetId, target.id, key);
      const hit = g.events.find(e => e.type === 'spellhit' && e.targetId === target.id);
      assert.ok(hit, key);
      assert.equal(!!hit.refreshed, low && (key === 'corvin' || key === 'axe'), key);
    }
  }
});

test('Whiteout lands every 24 steps after the windup, even when rejoining between beats', () => {
  const g = arena('iska');
  g.exec({ t:'cast', p:0, slot:2, x:33, z:40 });
  const pulses = [];
  let match = g;
  for (let step = 1; step <= 107; step++) {
    match.events.length = 0;
    updateSpells(match, match.hero, SIM_DT);
    for (const event of match.events) {
      if (event.type === 'groundstrike' && event.abilityKey === 'whiteout') {
        pulses.push([event.pulse, step]);
      }
    }
    if (step === 52) match = arena('iska', JSON.parse(JSON.stringify(match.snapshot())));
  }
  assert.deepEqual(pulses, [[1, 11], [2, 35], [3, 59], [4, 83]]);
  assert.equal(match.hero.spells.effects.length, 0);
});

test('Iron Fleece signals only earned counters, capping at four, then lands at Torren’s feet', () => {
  for (const hits of [0, 2, 7]) {
    const g = arena('torren'), h = g.hero, foe = g.heroes[2];
    g.exec({ t:'cast', p:0, slot:1 });
    g._damageUnit(h, 2, null, foe, { spell:true });
    h.x = 31;
    for (let n = 0; n < hits; n++) g._damageUnit(h, 2, null, foe);
    const cap = Math.min(hits, 4);
    const charges = g.events.filter(e => e.type === 'fleececharge');
    assert.deepEqual(charges.map(e => e.counters), [1, 2, 3, 4].slice(0, cap));
    h.x = 32;
    updateSpells(g, h, 2.5);
    const slam = g.events.find(e => e.type === 'groundstrike');
    assert.equal(slam.counters, cap);
    for (const event of [...charges, slam]) {
      assert.deepEqual([event.heroId, event.heroKey, event.abilityKey, event.slot, event.x, event.z],
        [h.id, 'torren', 'iron_fleece', 1, event === slam ? 32 : 31, 40]);
    }
  }
});

test('Vesper and Kesh signal one new resource per landed basic until reaching capacity', () => {
  for (const [key, type] of [['vesper', 'thread'], ['kesh', 'heat']]) {
    const g = arena(key), [h, , target] = g.heroes, { trait } = h.def;
    for (let i = 0; i < trait.capacity + 2; i++) spellAfterAttack(g, h, target, 30);
    const cues = g.events.filter(e => e.type === type);
    assert.deepEqual(cues.map(e => e[type]), Array.from({ length:trait.capacity }, (_, i) => i + 1));
    for (const e of cues) {
      assert.deepEqual([e.heroId, e.heroKey, e.abilityKey, e.slot, e.x, e.z],
        [h.id, key, trait.key, 3, h.x, h.z]);
    }
  }
});
