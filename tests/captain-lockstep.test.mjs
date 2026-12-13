import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { castSpell, rollSpellAttack } from '../src/hero-spells.js';
import { updateHeroAttack } from '../src/hero-attacks.js';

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

test('Osric locks the same range bonus into a flying shot on both sides of a movement rounding error', () => {
  function release(x) {
    const game = field('alexander'), hero = game.heroes[3], target = game.hero;
    Object.assign(hero, { x, z:38.89349923640232 });
    Object.assign(target, { x:26.08, z:38.49995312313295 });
    for (let i=0; i<12 && !hero.cooldown; i++) updateHeroAttack(game,hero,1/30,1,target,true);
    assert.equal(hero.attackShots.length,1);
    return hero.attackShots[0];
  }
  const shot = release(22.688618905315586);
  assert.deepEqual(shot,release(22.688618905315582));
  assert.ok(release(22).damage > shot.damage);
  // Earlier Daily and siege recordings keep the unrounded distance.
  const h = { def:{ distanceDamage:.018 }, x:1, z:2 };
  const legacy = rollSpellAttack({},h,{x:3,z:4},50);
  assert.equal(legacy.damage,50*(1+Math.sqrt(8)*.018));
});

test('a step-in order compares walked distance on the grid without rounding the requested point', () => {
  const game = field('draco'), hero = game.heroes[1];
  Object.assign(hero, { x:40, z:40 });
  game.exec({ t:'cast', p:1, slot:0, x:52, z:40, stepIn:true });
  assert.ok(hero.spells.approach);
  const walk = hero.spells.approach;
  // Actual remaining distances after four steps toward the same seed.
  walk.left = 2.898000000000003;
  const hash = stateHash(game);
  walk.left = 2.8980000000000086;
  const copy = field('draco', saved(game));
  assert.equal(stateHash(copy), hash);
  assert.equal(copy.heroes[1].spells.approach.left, walk.left);
  for (const [key, delta] of [['left',1/64], ['x',1e-12], ['until',1], ['slot',1]]) {
    const order = copy.heroes[1].spells.approach;
    order[key] += delta;
    assert.notEqual(stateHash(copy), hash, key);
    Object.assign(order, walk);
  }
});
