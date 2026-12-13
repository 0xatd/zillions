import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { castSpell } from '../src/hero-spells.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
function field(key, snapshot = null) {
  return new Game(map, 'normal', ['john', 'rowan', 'sven', { k:key, computer:'normal' }],
    snapshot, level.id, 'campaign', { rngSeed:23011 });
}
function saved(game) {
  return JSON.parse(JSON.stringify(game.snapshot()));
}

test('a moving target can differ in the last bit without changing a computer field hash', () => {
  // Node and JavaScriptCore positions on the same order at the center post.
  const [x, other] = [40.42034769835632, 40.42034769835634];
  const game = field('draco'), hero = game.heroes[3];
  Object.assign(hero, { x:40, z:40 });
  assert.equal(castSpell(game, hero, 0, { x, z:40 }), true);
  const before = saved(game);
  const hash = stateHash(game);
  assert.deepEqual(saved(game), before);
  const restored = field('draco', before);
  const ward = restored.heroes[3].spells.effects[0];
  assert.equal(ward.x, x);
  ward.x = other;
  assert.equal(stateHash(restored), hash);
  assert.equal(ward.x, other);
  ward.x += 1 / 64;
  assert.notEqual(stateHash(restored), hash);
  ward.x = x;
  ward.t -= 1e-12;
  assert.notEqual(stateHash(restored), hash);
});

test('a computer wave compares its full path and retains its exact hit list', () => {
  const game = field('tynor'), hero = game.heroes[3];
  Object.assign(hero, { x:40, z:40 });
  assert.equal(castSpell(game, hero, 0, { x:43, z:44 }), true);
  const wave = hero.spells.effects[0];
  const hash = stateHash(game);
  for (const key of ['x','z','dx','dz','remaining']) {
    const actual = wave[key];
    assert.ok(Number.isFinite(actual), key);
    wave[key] = actual + 1e-13;
    assert.equal(stateHash(game), hash, key);
    wave[key] = actual + .001;
    assert.notEqual(stateHash(game), hash, key);
    wave[key] = actual;
  }
  wave.hit.push(game.hero.id);
  assert.notEqual(stateHash(game), hash);
});

test('brews inherit the caster position, but supplied human spell points stay exact', () => {
  const game = field('draco'), [hero, ally] = game.heroes;
  hero.x = 58.16853641923178;
  game.exec({ t:'cast', p:0, slot:0 });
  const brew = game.brews[0], initial = stateHash(game);
  brew.x = 58.168536419231785;
  assert.equal(stateHash(game), initial);
  assert.equal(brew.x, 58.168536419231785);
  brew.z += 1 / 64;
  assert.notEqual(stateHash(game), initial);

  Object.assign(ally, { x:40, z:40 });
  assert.equal(castSpell(game, ally, 0, { x:40.42034769835632, z:40 }), true);
  const aimed = stateHash(game);
  ally.spells.effects[0].x = 40.42034769835634;
  assert.notEqual(stateHash(game), aimed);
});
