import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { fogVisionSources, setFogViewer } from '../src/fog-of-war.js';
import { resolveSpellAim } from '../src/field-aim.js';
import { heroAbility } from '../src/hero-abilities.js';
import { spellState } from '../src/hero-spells.js';
import { commandLaneComputer } from '../src/lane-computer.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
const party = ['sniper', 'draco', 'tiger', 'turtle'];
function match(snap = null) {
  return new Game(map, 'normal', party, snap, level.id, 'campaign', { rngSeed: 1108 });
}

function duel() {
  const g = match();
  g.zombies = [];
  for (const [p, h] of g.heroes.entries()) {
    if (p % 2 === 0) Object.assign(h, { x: 34 + 2.25 * p, z: 40.5 });
    g.exec({ t: 'hhalt', p, k: 'stop' });
  }
  return g;
}

// Give the ally and a second, initially unreachable enemy better screen
// positions than the intended target. Use real spells, teams and vision.
function aimCase(key = 'sven') {
  const g = new Game(map, 'normal', [key, ...party.slice(1)], null, level.id, 'campaign', { rngSeed: 1108 });
  setFogViewer(g, 0);
  const [hero, ally, rival, other] = g.heroes;
  for (const [p, x] of [34, 39, 39.5, 42].entries()) Object.assign(g.heroes[p], { x, z: 40.5 });
  g.units = g.heroes.slice();
  g.zombies = [];
  const px = new Map([[hero, 60], [ally, 1], [rival, 11], [other, 2]]);
  const walls = new Set(), point = { x: 37, z: 40.5 };
  const aim = (slot = 0, touch = false) => resolveSpellAim(g, hero, heroAbility(hero.def, slot), fogVisionSources(g), {
    project: unit => ({ distance: px.get(unit), world: unit }),
    covered: unit => walls.has(unit),
    ground: () => point,
    touch,
  });
  return { g, hero, rival, other, walls, px, point, aim };
}

test('aim chooses the closest legal opponent, ignoring ally, range, cover, stealth and defeated units', () => {
  const { g, hero, rival, other, walls, px, aim } = aimCase();
  assert.deepEqual(aim().input, { id: rival.id });
  other.x = 40;
  assert.equal(aim().target, other);
  walls.add(other);
  assert.equal(aim().target, rival);
  rival.weaveT = 1;
  hero.focusId = rival.id;
  assert.deepEqual(aim(), { input: null, target: null }, 'do not fall back to an existing priority');
  rival.weaveT = 0;
  px.set(rival, 29);
  assert.equal(aim().target, null);
  assert.equal(aim(0, true).target, rival);
  rival.dead = true;
  assert.equal(aim(0, true).target, null);
  const guard = { id: 908, hp: 60, x: 37, z: 40.5 };
  g.zombies.push(guard);
  px.set(guard, 1);
  assert.equal(aim().target, guard);
  walls.add(guard);
  assert.equal(aim().target, null);
});

test('long-range shots need actual allied sight and ordinary ground casts do not snap', () => {
  const { g, rival, other, point, aim } = aimCase('sniper');
  other.dead = true;
  rival.x = 57;
  g.heroes[1].x = 23;
  assert.equal(aim(2).target, null);
  g.heroes[1].x = 43;
  assert.equal(aim(2).target, rival);
  assert.deepEqual(aim().input, point);
  assert.deepEqual(aim().target, point);
});

test('Nightshed precision aim and preview agree, with fallback to ground when the rival is behind cover', () => {
  const { rival, other, point, walls, aim } = aimCase('nightshed');
  other.dead = true;
  const snap = { x: rival.x, z: rival.z };
  assert.deepEqual(aim(1), { input: snap, target: snap });
  walls.add(rival);
  assert.deepEqual(aim(1), { input: point, target: point });
});

test('Focus on a rival holds immediately after a move, an attack-move, a raid or direct movement', () => {
  for (const order of [
    { t: 'horder', k: 'move', x: 26, z: 40.5 },
    { t: 'horder', k: 'attack', x: 26, z: 40.5 },
    { t: 'horder', k: 'attack', rival: 2 },
    { t: 'hdir', x: -1, z: 0 },
  ]) {
    const g = duel(), [hero, , rival] = g.heroes;
    g.exec({ ...order, p: 0 });
    g.update(SIM_DT);
    const origin = [hero.x, hero.z];
    g.exec({ t: 'focus', p: 0, id: rival.id });
    assert.equal(hero.orderKind, 'hold', JSON.stringify(order));
    assert.equal(hero.moving, false);
    assert.equal(hero.focusId, rival.id);
    assert.deepEqual([hero.orderX, hero.orderZ, hero.orderId, hero.raidSeat], [null, null, null, null]);
    for (let i = 0; i < 60; i++) g.update(SIM_DT);
    assert.deepEqual([hero.x, hero.z], origin);
    assert.ok(hero.attackSerial >= 2 && rival.hp < rival.maxHp);
    assert.equal(hero.focusId, rival.id);
    // A fresh direction still wins over the explicit priority.
    g.exec({ t: 'hdir', p: 0, x: -1, z: 0 });
    g.update(SIM_DT);
    assert.ok(hero.x < origin[0] && hero.focusId == null);
  }
});

test('an invalid or stale Focus cannot stop a march, and a guest focus survives restore', () => {
  const g = duel(), [rival, , hero, ally] = g.heroes;
  g.exec({ t: 'horder', k: 'move', p: 2, x: 46, z: 40.5 });
  for (const id of [ally.id, 123456789, null]) {
    g.exec(guestCommand({ t: 'focus', id }, 2, 4, g));
    assert.equal(hero.orderKind, 'move');
  }
  const start = hero.x;
  g.update(SIM_DT);
  assert.ok(hero.x > start);
  g.exec(guestCommand({ t: 'focus', id: rival.id }, 2, 4, g));
  assert.equal(hero.orderKind, 'hold');
  const copy = match(g.snapshot());
  for (let tick = 0; tick < 60; tick++) {
    g.update(SIM_DT);
    copy.update(SIM_DT);
  }
  assert.equal(stateHash(copy), stateHash(g));
  assert.equal(copy.heroes[2].focusId, rival.id);
  assert.ok(rival.hp < rival.maxHp);
});

test('automatic Brutal target priority does not reset its own attack-move', () => {
  const g = match();
  g.computerSeats[2] = 'brutal';
  const [rival, , bot] = g.heroes;
  Object.assign(bot, { x: 46, z: 40.5 });
  Object.assign(rival, { x: 44, z: 40.5 });
  spellState(bot).mana = 0;
  const { x, z } = g.conquest.sites[0];
  g.exec({ t: 'horder', p: 2, k: 'attack', x, z });
  commandLaneComputer(g, 2);
  assert.equal(bot.focusId, rival.id);
  assert.deepEqual([bot.orderKind, bot.orderX, bot.orderZ], ['attack', x, z]);
});
