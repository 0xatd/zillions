import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { spellAfterAttack, spellOnAttackTaken, updateSpells } from '../src/hero-spells.js';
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

test('Thorn Rain opens exactly once on the 30 Hz field clock', () => {
  const g = arena('sniper');
  g.exec({ t:'cast', p:0, slot:0, x:33, z:40 });
  let count = 0;
  for (let frame = 1; frame <= 45; frame++) {
    updateSpells(g, g.hero, 1/30);
    count += strikes(g, 'shrapnel').length;
    g.events = [];
  }
  assert.equal(count, 1);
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
