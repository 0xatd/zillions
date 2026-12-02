import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../src/game.js';
import { HEROES, SIM_DT, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { abilityCooldown, setAbilityCooldown } from '../src/hero-abilities.js';
import { spellState, updateSpells } from '../src/hero-spells.js';
import { tickHeroProjectiles, updateHeroAttack } from '../src/hero-attacks.js';
import { stateHash } from '../src/lockstep-hash.js';

function makeGame(snapshot = null) {
  const level = levelById(4);
  return new Game(new TerrainField(level.seed, level.theme, level), 'normal', 'draco',
    snapshot, level.id, 'campaign', { rngSeed: 109 });
}

function clearGround(game, distance) {
  const hero = game.heroes[0];
  for (let turn = 0; turn < 12; turn++) {
    const angle = 2 * Math.PI * turn / 12;
    const x = hero.x + Math.cos(angle) * distance;
    const z = hero.z + Math.sin(angle) * distance;
    if (game._safeTile(x, z)) return { x, z };
  }
  assert.fail('test hero needs a visible clear deployment point');
}

test('Draco launches a readable signature projectile and commits damage on contact', () => {
  const game = makeGame();
  const hero = game.heroes[0];
  assert.equal(hero.def, HEROES.draco);
  const enemy = game._spawnZombie('brute', hero.x + 6, hero.z, true);
  const hp = enemy.hp;
  hero.target = enemy;
  updateHeroAttack(game, hero, SIM_DT, 1);
  assert.equal(hero.attack.duration, 0.23);
  updateHeroAttack(game, hero, 0.24, 1);
  const release = game.events.find(event => event.type === 'herorelease');
  assert.equal(release.color, 0x89eadb);
  assert.equal(release.duration, 6 / 23);
  assert.equal(enemy.hp, hp);
  tickHeroProjectiles(game, hero, 0.30);
  assert.ok(enemy.hp < hp);
});

test('Relief Column requires clear visible ground, saves its drop, and expires as autonomous troops', () => {
  const game = makeGame();
  const hero = game.heroes[0];
  const point = clearGround(game, 4);
  const startMana = spellState(hero).mana;
  game.castAbility(0, 1, { x: -1, z: point.z });
  assert.equal(spellState(hero).mana, startMana);
  assert.equal(abilityCooldown(hero, 1), 0);
  game.castAbility(0, 1, point);
  assert.equal(spellState(hero).mana, startMana - 95);
  const snapshot = game.snapshot();

  const run = sim => {
    const caster = sim.heroes[0];
    updateSpells(sim, caster, 0.6);
    const squad = sim.units.filter(unit => unit.temp && unit.key === 'ranger');
    assert.equal(squad.length, 2);
    assert.equal(squad[0].squadId, squad[1].squadId);
    assert.ok(squad.every(unit => unit.expireT === 25 && unit.ownerHeroId === caster.id));
    assert.ok(squad.every(unit => Math.hypot(unit.x - point.x, unit.z - point.z) < 1.2));
    return squad.map(({ id, x, z }) => [id, x, z]);
  };
  const deployed = run(game);
  const restored = makeGame(snapshot);
  assert.deepEqual(run(restored), deployed);
  assert.equal(stateHash(restored), stateHash(game));
  const original = restored.units.filter(unit => unit.temp);
  setAbilityCooldown(restored.heroes[0], 1, 0);
  restored.castAbility(0, 1, point);
  updateSpells(restored, restored.heroes[0], 0.6);
  assert.ok(original.every(unit => unit.dead));
  assert.equal(restored.units.filter(unit => unit.temp && !unit.dead).length, 2);
  restored._updateUnits(25.01);
  assert.ok(restored.units.every(unit => !unit.temp || unit.dead));
});

test('Relay Field sustains a front and movement interrupts Relay Step', () => {
  const game = makeGame();
  const hero = game.heroes[0];
  const point = clearGround(game, 4);
  const injured = game._spawnUnit('soldier', point.x, point.z);
  injured.hp -= 30;
  const hp = injured.hp;
  const enemy = game._spawnZombie('runner', point.x, point.z, true);
  game.castAbility(0, 0, point);
  updateSpells(game, hero, 1);
  assert.equal(injured.hp, hp + 9);
  assert.equal(enemy.slowMul, 0.72);

  const start = [hero.x, hero.z];
  game.castAbility(0, 2, point);
  game.exec({ t: 'hdir', x: 1, z: 0, p: 0 });
  updateSpells(game, hero, 0.7);
  assert.deepEqual([hero.x, hero.z], start);
  game.exec({ t: 'hdir', x: 0, z: 0, p: 0 });
  setAbilityCooldown(hero, 2, 0);
  game.castAbility(0, 2, point);
  updateSpells(game, hero, 0.7);
  assert.deepEqual([hero.x, hero.z], [point.x, point.z]);
});

test('Relief Column holds the threatened drop through a regular muster and pushes together on order', () => {
  const game = makeGame();
  game.foundCity(0, 0);
  game.zombies.length = 0;
  const point = clearGround(game, 13);
  assert.ok(Math.hypot(point.x - game.hq.cx, point.z - game.hq.cz) > 8);
  const camp = game.plots.find(plot => plot.kind === 'camp_militia');
  game.exec({ t: 'raise', id: camp.id, p: 0 });
  game.exec({ t: 'cast', p: 0, slot: 1, ...point });
  for (let tick = 0; tick < 25; tick++) game.update(SIM_DT);
  const relief = game.units.filter(unit => unit.temp);
  assert.equal(relief.length, 2);
  const enemy = game._spawnZombie('walker', point.x, point.z, true);
  for (let tick = 0; tick < 150; tick++) game.update(SIM_DT);
  assert.ok(game.events.some(event => event.type === 'muster' && event.kind === 'camp_militia'));
  assert.ok(game.events.some(event => event.type === 'shot' && relief.some(unit => unit.id === event.fromId)));
  assert.ok(enemy.dead || enemy.hp < enemy.maxHp);
  assert.ok(relief.every(unit => Math.hypot(unit.x - point.x, unit.z - point.z) < 2));

  game.zombies.length = 0;
  for (const unit of relief) { unit.target = null; unit.targetNest = null; }
  game.exec({ t: 'stance', p: 0, s: 'attack' });
  for (let tick = 0; tick < 20; tick++) game.update(SIM_DT);
  const nearest = game.nests.filter(nest => nest.alive && !nest.offMap)
    .sort((a, b) => Math.hypot(a.x - point.x, a.z - point.z) - Math.hypot(b.x - point.x, b.z - point.z))[0];
  assert.ok(relief.every(unit => unit.targetGi === nearest.gi && unit.moving));
  game.exec({ t: 'stance', p: 0, s: 'defend' });
  assert.ok(relief.every(unit => unit.targetGi < 0
    && Math.hypot(unit.holdX - game.hq.cx, unit.holdZ - game.hq.cz) < 7));
});

test('Relay Step completes under nonlethal fire but a stun breaks the channel', () => {
  const game = makeGame();
  game.foundCity(0, 0);
  const hero = game.heroes[0];
  const point = clearGround(game, 5);
  const origin = [hero.x, hero.z];
  const attacker = game._spawnZombie('runner', hero.x, hero.z, true);

  game.exec({ t: 'cast', p: 0, slot: 2, ...point });
  game._damageUnit(hero, 16, attacker);
  hero.stunT = 1;
  updateSpells(game, hero, 0.7);
  assert.deepEqual([hero.x, hero.z], origin);
  assert.ok(abilityCooldown(hero, 2) > 0);
  hero.stunT = 0;
  setAbilityCooldown(hero, 2, 0);

  game.exec({ t: 'cast', p: 0, slot: 2, ...point });
  const health = hero.hp;
  game._damageUnit(hero, 16, attacker);
  updateSpells(game, hero, 0.7);
  assert.ok(hero.hp < health);
  assert.deepEqual([hero.x, hero.z], [point.x, point.z]);
});
