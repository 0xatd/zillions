import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { firstMarch } from '../src/guided-start.js';

function opening() {
  const level = levelById(CONQUEST_ID);
  const game = new Game(new TerrainField(level.seed,level.theme,level), 'casual', ['sniper'], null, level.id);
  const [mid,north,south] = game.conquest.sites;
  const next = firstMarch(game);
  const order = post => game.exec({ t:'horder', p:0, k:'attack', x:post.x, z:post.z });
  return { game, hero:game.heroes[0], mid, north, south, next, order };
}

test('the first march follows a different order, guards, contest, capture and a second front', () => {
  const { game, hero, mid, north, south, next, order } = opening();
  assert.equal(next().target, 2);
  order(north);
  const before = stateHash(game);
  assert.equal(next().target, 1);
  assert.match(next().title,/North Ridge/);
  assert.equal(stateHash(game), before, 'reading the guide never changes an order');
  order(south);
  Object.assign(hero,{ x:south.x-8,z:south.z });
  assert.match(next().title,/guards/);
  south.guards = 0;
  assert.match(next().title,/Approaching/);
  hero.x = south.x;
  south.contested = true;
  assert.match(next().title,/Fight/);
  south.contested = false;
  Object.assign(south, { claimant:0, progress:2.3 });
  assert.match(next().title,/Hold South Ford · 3s/);
  Object.assign(south, { claimant:null, progress:0, owner:0 });
  assert.match(next().title,/South Ford won/);
  game.time += 5;
  assert.equal(next().target,mid.id);
  south.waveT = 19;
  assert.equal(next().target,mid.id,'waves do not replay capture celebrations');
  Object.assign(mid, { owner:0, guards:0 });
  assert.match(next().title,/Crossroads won/);
  game.time += 5;
  assert.equal(next().target,-2);
  assert.match(next().detail,/Select Siege/);
  mid.claimant = 1;
  assert.equal(next().target,mid.id);
  assert.match(next().title,/Protect/);
  Object.assign(mid,{owner:1,claimant:null});
  assert.match(next().title,/Retake Crossroads/);
});

test('recovery, Keep alarms and respawn plans override the usual march without issuing commands', () => {
  const { game, hero, south, next, order } = opening();
  order(south);
  hero.x = 31;
  hero.hp = hero.maxHp / 5;
  assert.equal(next().target,-1);
  const alarm = 'West Keep is under attack!';
  assert.equal(next(null,alarm).title,alarm);
  hero.dead = true;
  hero.reviveT = 6.5;
  const before = stateHash(game);
  assert.match(next().title,/return in 7s/);
  assert.match(next({id:1}).detail,/North Ridge queued/);
  assert.match(next({id:-2}).detail,/Siege queued/);
  assert.equal(next(null).target,2);
  assert.equal(stateHash(game),before);
  Object.assign(hero,{ dead:false, hp:hero.maxHp, raidSeat:2 });
  assert.equal(next().target,-2);
  assert.match(next().title,/enemy Keep/);
});
