import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { firstMarch } from '../src/guided-start.js';

function opening(key = 'sniper') {
  const level = levelById(CONQUEST_ID);
  const game = new Game(new TerrainField(level.seed,level.theme,level), 'casual', [key], null, level.id);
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
  assert.equal(next().target,mid.id, 'meet the incoming wave before ordering Siege');
  order(mid);
  Object.assign(hero, { x:mid.x, z:mid.z, orderX:null, orderZ:null });
  mid.waveT = 5.4;
  assert.match(next().title,/next wave in 6s/);
  for (const z of [40,41]) game._spawnUnit('soldier',55,z,null,2);
  assert.equal(next().target,mid.id, 'rival troops cannot satisfy the escort');
  for (const z of [40,41]) game._spawnUnit('soldier',55,z,null,0);
  assert.equal(next().invite,-2);
  game.exec({ t:'callKeep', p:0, attack:true });
  assert.match(next().detail,/Ally called/);
  Object.assign(game.heroes[1], { x:mid.x, z:mid.z });
  assert.match(next().detail,/Select Siege/);
  hero.raidSeat = 2;
  game.time += 13;
  assert.equal(next().invite,undefined,'one ally call per raid');
  hero.raidSeat = null;
  hero.dead = true;
  assert.equal(next().target,mid.id,'a revival should not suggest a solo Siege');
  hero.dead = false;
  Object.assign(hero, { x:south.x, z:south.z });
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
  assert.doesNotMatch(next({id:-1}).detail,/Siege/);
  assert.equal(next(null).target,2);
  assert.equal(stateHash(game),before);
  Object.assign(hero,{ dead:false, hp:hero.maxHp, raidSeat:2 });
  assert.equal(next().target,-2);
  assert.match(next().title,/enemy Keep/);
  game.exec({ t:'callKeep', p:0, attack:true });
  next();
  game.time += 13;
  assert.match(next().detail,/Siege bar to 0%/);
});

test('fight hints use the actual first spell, range and cooldown without asking Nix to hide', () => {
  for (const [key,phrase] of [['sniper',/Aim Thorn Rain/], ['sven',/Use Thunderclap/],
    ['turtle',/Cast Last Stand/], ['aaron',/Cast Astral Sentinel/], ['danny',/automatically/]]) {
    const { hero, south, next, order } = opening(key);
    order(south);
    Object.assign(hero, { x:south.x, z:south.z });
    assert.match(next().detail, phrase, key);
    hero.abilCd = 3;
    assert.match(next().detail,/automatically/, key);
  }
});

test('a hidden Nix only gets the Nightthorn hint when the spell is unlocked and ready', () => {
  const { hero, south, next } = opening('danny');
  Object.assign(hero, { x:south.x, z:south.z, weaveT:3 });
  south.guards = 0;
  assert.match(next().detail, /stealth ends/);
  hero.level = 2;
  assert.match(next().detail, /Nightthorn/);
  hero.abilityCds[1] = 5;
  assert.match(next().detail, /stealth ends/);
});

test('the suggested tile follows its spell key across reordered display positions and slots', () => {
  const { hero, south, next } = opening();
  const [signature,other,...rest] = hero.def.abilities;
  hero.def = { ...hero.def, abilities:[other,signature,...rest], abilitySlots:[0,2,1,3] };
  Object.assign(hero, { x:south.x, z:south.z, abilCd:5 });
  assert.equal(next().spell,signature.key);
  hero.abilityCds[1] = 4;
  assert.equal(next().spell,undefined);
});
