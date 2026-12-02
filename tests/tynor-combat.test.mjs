import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { CASTLE_FLAGSHIP_ID, HEROES, SIM_DT, TILE, enableLocalCastleTrial, levelById, weaponFor } from '../src/config.js';
import { stateHash } from '../src/lockstep-hash.js';
import { TerrainField } from '../src/terrain.js';
import { spellOpponents, updateSpells } from '../src/hero-spells.js';
import { unitBuffMod } from '../src/combat-buffs.js';
import { tickOccupation } from '../src/castle-occupation.js';

const arena = () => {
  const size = 48;
  const inBounds = (x, z) => x >= 0 && z >= 0 && x < size && z < size;
  return {
    size, seed: 81818, sites: [], nestSpots: [], nodeSpots: [],
    tiles: new Uint8Array(size * size).fill(TILE.GRASS),
    idx: (x, z) => z * size + x, inBounds, isBuildable: inBounds, isWalkable: inBounds,
  };
};
function fresh(snap = null, party = 'tynor') {
  const game = new Game(arena(), 'normal', party, snap, 1, 'campaign', { rngSeed: 43 });
  if (!snap) {
    game.zombies = [];
    game.nests = [];
    for (const hero of game.heroes) { hero.x = 20; hero.z = 20; }
  }
  return game;
}
function enemy(game, x, z) {
  const unit = game._spawnZombie('walker', x, z, true);
  unit.hp = unit.maxHp = 1000;
  return unit;
}
function tick(game) {
  game.time += SIM_DT;
  game._updateUnits(SIM_DT);
  game._updateHero(SIM_DT);
}
function until(game, check) {
  for (let frame = 0; frame < 90 && !check(); frame++) tick(game);
  assert.ok(check());
}
function holdFire(game, p = 0) { game.exec({ t: 'hhalt', p, k: 'stop' }); }
function cast(game, slot, x, z, p = 0) { game.exec({ t: 'cast', slot, x, z, p }); }
function attack(game, target, p = 0) {
  game.exec({ t: 'horder', k: 'attack', id: target.id, x: target.x, z: target.z, p });
}

test('Tynor commits a readable shot, then places a caster-owned mark at impact', () => {
  const game = fresh();
  const hero = game.heroes[0];
  const target = enemy(game, 26, 20);

  assert.equal(hero.def, HEROES.tynor);
  assert.equal(weaponFor('tynor').dmg, hero.def.dmg);
  attack(game, target);
  tick(game);
  assert.ok(hero.attack.duration >= 0.22);
  until(game, () => hero.attackShots.length > 0);
  assert.equal(target.hp, target.maxHp);
  assert.equal(hero.spells.fractures?.[target.id], undefined);
  assert.ok(game.events.find(event => event.type === 'herorelease' && event.heroKey === 'tynor').duration >= .23);
  holdFire(game);
  until(game, () => target.hp < target.maxHp);
  assert.ok(hero.spells.fractures[target.id] > game.time);
  assert.equal(game.events.filter(event => event.type === 'fracturemark').length, 1);
});

test('one Faultline consumes only the caster’s fractures, with replay and restore parity', () => {
  const game = fresh(null, ['tynor', 'tynor']);
  const [first, second] = game.heroes;
  const marked = enemy(game, 25.5, 20);
  const unmarked = enemy(game, 28, 20);
  const outside = enemy(game, 25.5, 22);
  holdFire(game, 1);
  attack(game, marked, 0);
  until(game, () => !!first.spells?.fractures?.[marked.id]);
  holdFire(game);
  assert.equal(second.spells?.fractures?.[marked.id], undefined);
  const markedBefore = marked.hp;
  cast(game, 0, 30, 20, 1);
  until(game, () => unmarked.hp < unmarked.maxHp);
  assert.equal(markedBefore - marked.hp, 40);
  assert.ok(first.spells.fractures[marked.id] > game.time);

  const prior = marked.hp;
  cast(game, 0, 30, 20);
  for (let i = 0; i < 3; i++) tick(game);
  const restored = fresh(game.snapshot());
  for (let i = 0; i < 35; i++) {
    tick(game);
    tick(restored);
    assert.equal(stateHash(restored), stateHash(game));
  }
  assert.equal(prior - marked.hp, 105);
  assert.equal(first.spells.fractures[marked.id], undefined);
  assert.equal(outside.hp, outside.maxHp);
  assert.equal(game.events.filter(event => event.type === 'fractureburst').length, 1);
});

test('Phase Brake warns before stopping enemies and Compression Well slows traffic', () => {
  const game = fresh();
  const target = enemy(game, 27, 20);
  holdFire(game);
  cast(game, 1, 27, 20);
  assert.equal(game.events.find(event => event.type === 'fractureset').duration, 0.55);
  for (let i = 0; i < 9; i++) tick(game);
  assert.equal(target.hp, target.maxHp);
  until(game, () => target.hp < target.maxHp);
  assert.ok(target.stunT > 0);
  cast(game, 2, 27, 20);
  until(game, () => target.slowMul === 0.54);
  assert.ok(target.slowT > 0);
});

test('changing range before Faultline strengthens a pulse-rifle fracture', () => {
  const game = fresh();
  const hero = game.heroes[0];
  const target = enemy(game, 26, 20);
  attack(game, target);
  until(game, () => !!hero.spells?.fractures?.[target.id]);
  holdFire(game);
  assert.equal(hero.spells.fractureBands[target.id], 1);

  hero.x = 23;
  const before = target.hp;
  cast(game, 0, 30, 20);
  until(game, () => target.hp < before);
  assert.equal(before - target.hp, 140);
  assert.equal(hero.spells.fractureBands[target.id], undefined);
  assert.equal(game.events.find(event => event.type === 'fractureburst').crossedBand, true);
});

test('Nightshed banks nearby essence and spends it on a rupture without changing Tynor', () => {
  const game = fresh(null, ['nightshed', 'tynor']);
  const [serpent, marine] = game.heroes;
  const distant = enemy(game, 37, 20);
  game.damageZombie(distant, 2000);
  assert.equal(serpent.spells?.essence, undefined);
  for (let i = 0; i < 8; i++) game.damageZombie(enemy(game, 24, 20), 2000);
  assert.equal(serpent.spells.essence, 6);
  assert.equal(marine.spells?.essence, undefined);
  assert.equal(game.events.filter(event => event.type === 'nightshedEssence').length, 6);
  const restored = fresh(game.snapshot(), ['nightshed', 'tynor']);
  assert.equal(restored.heroes[0].spells.essence, 6);
  cast(game, 0, 26, 20);
  cast(restored, 0, 26, 20);
  assert.equal(serpent.spells.essence, 3);
  assert.equal(serpent.spells.effects[0].damage, 67);
  assert.equal(stateHash(game), stateHash(restored));
});


test('Nightshed spells hit hostile Iron Rain commanders and PvE enemies while excluding allies', () => {
  enableLocalCastleTrial();
  const level = levelById(CASTLE_FLAGSHIP_ID);
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: 0 });
  const game = new Game(map, 'normal', ['nightshed', 'draco', 'tynor'], null, level.id, 'battle-or-ally');
  game.zombies = [];
  for (const [seat, reference] of ['P01', 'played-SW', 'P14'].entries()) {
    const index = map.sites.findIndex(site => site.referenceId === reference);
    const site = map.sites[index];
    Object.assign(game.heroes[seat], { x: site.x, z: site.z + 4 });
    game.exec({ t: 'found', s: index, p: seat });
    tickOccupation(game, 15);
    assert.ok(game.hqFor(seat));
  }
  game.exec({ t: 'diplomacy', action: 'offer', p: 0, to: 2 });
  game.exec({ t: 'diplomacy', action: 'offer', p: 2, to: 0 });
  const [caster, rival, ally] = game.heroes;
  game.zombies = [];
  Object.assign(caster, { x: 22, z: 24 });
  Object.assign(rival, { x: 28, z: 24, hp: 1000, maxHp: 1000 });
  Object.assign(ally, { x: 28, z: 24, hp: 1000, maxHp: 1000 });
  const zombie = enemy(game, 28, 24);
  assert.ok(spellOpponents(game, caster).includes(rival));
  assert.ok(spellOpponents(game, caster).includes(zombie));
  assert.ok(!spellOpponents(game, caster).includes(ally));

  cast(game, 0, 28, 24);
  updateSpells(game, caster, .4);
  const afterQ = rival.hp;
  assert.ok(afterQ < 1000 && zombie.hp < 1000);
  cast(game, 1, 28, 24);
  updateSpells(game, caster, .54);
  assert.equal(rival.hp, afterQ);
  updateSpells(game, caster, .03);
  assert.ok(rival.hp < afterQ && unitBuffMod(rival, 'stun') > 0);
  const afterW = rival.hp;
  cast(game, 2, 28, 24);
  updateSpells(game, caster, 1);
  assert.ok(rival.hp < afterW && unitBuffMod(rival, 'speed') < 0);
  assert.equal(ally.hp, 1000);
  assert.ok(game.events.some(event => event.type === 'spellhit' && event.abilityKey === 'compression_well'));
});
