import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
function match(key = 'sniper', seed = 123456, snapshot = null) {
  return new Game(new TerrainField(level.seed, level.theme, level), 'normal',
    [key, 'draco', key, 'draco'], snapshot, level.id, 'campaign', { rngSeed: seed });
}

function mirrored(g, west, east) {
  assert.ok(Math.abs(west.x + east.x - g.map.size) < 1e-8, 'x at tick ' + g.steps);
  assert.ok(Math.abs(west.z - east.z) < 1e-8, 'z at tick ' + g.steps);
}

test('Conquest courts, roads, guards and both bases reflect around the same line', () => {
  const g = match(), { size, tiles, elev } = g.map;
  for (let z = 0; z < size; z++) for (let x = 0; x < size / 2; x++) {
    const left = g.map.idx(x, z), right = g.map.idx(size - x - 1, z);
    assert.equal(tiles[left], tiles[right]);
    assert.equal(elev[left], elev[right]);
  }
  for (const site of g.conquest.sites) {
    assert.equal(site.x, size / 2);
    for (const id of site.guardIds) assert.equal(g.zombies.find(z => z.id === id).x, site.x);
  }
  for (const plot of g.plots.filter(p => p.ownerSeat < 2)) {
    const other = g.plots.find(p => p.ownerSeat === plot.ownerSeat + 2 && p.kind === plot.kind);
    assert.equal(plot.cx + other.cx, size);
    assert.equal(plot.cz, other.cz);
  }
});

test('unopposed captains take the same route and reach each ring on the same tick', () => {
  for (let lane = 0; lane < 3; lane++) {
    const g = match(), post = g.conquest.sites[lane];
    g.zombies = [];
    g.units = g.heroes.slice();
    const arrived = [null, null, null, null];
    for (let p = 0; p < 4; p++) g.exec({ t: 'horder', k: 'move', x: post.x, z: post.z, p });
    while (g.steps < 220 && arrived.includes(null)) {
      g.update(SIM_DT);
      for (const [p, hero] of g.heroes.entries()) {
        if (p < 2) mirrored(g, hero, g.heroes[p + 2]);
        if (Math.hypot(hero.x - post.x, hero.z - post.z) <= post.radius) arrived[p] ??= g.steps;
      }
    }
    assert.ok(arrived.every(Boolean), post.name);
    assert.deepEqual(arrived.slice(0, 2), arrived.slice(2));
  }
});

test('camp troops take mirrored tower routes, meet and exchange fire on equal terms', () => {
  const g = match();
  g.zombies = [];
  const troops = g.units.filter(u => !u.hero).sort((a, b) => a.ownerSeat - b.ownerSeat);
  assert.equal(troops.length, 4);
  for (let step = 0; step < 230; step++) {
    for (const p of [0, 1]) {
      mirrored(g, troops[p], troops[p + 2]);
      assert.equal(troops[p].hp, troops[p + 2].hp);
      assert.equal(troops[p].cooldown, troops[p + 2].cooldown);
    }
    g.update(SIM_DT);
  }
  assert.ok(troops.every(u => u.hp > 0 && u.hp < u.maxHp));
  for (const u of troops) { u.hp = 1; u.cooldown = 0; }
  g.update(SIM_DT);
  assert.ok(troops.every(u => u.dead), 'lethal shots can trade');
});

test('mirrored captains stop together and trade lethal melee and ranged attacks in either unit order', () => {
  for (const key of ['sven', 'sniper']) for (const reverse of [false, true]) {
    const g = match(key), post = g.conquest.sites[0];
    g.zombies = [];
    g.units = g.heroes.slice();
    if (reverse) g.units.reverse();
    const [west, , east] = g.heroes;
    for (const p of [0, 2]) {
      g.heroes[p].hp = 1;
      g.exec({ t: 'horder', k: 'attack', p, x: post.x, z: post.z });
    }
    while (!west.dead && g.steps < 220) {
      g.update(SIM_DT);
      mirrored(g, west, east);
      assert.equal(!!west.attack, !!east.attack);
      assert.equal(west.attackSerial, east.attackSerial);
      assert.equal(west.dead, east.dead);
    }
    assert.deepEqual([west.heroKills, east.heroKills], [1, 1]);
    assert.deepEqual([west.heroDeaths, east.heroDeaths], [1, 1]);
    assert.deepEqual([west.xp, east.xp], [0, 0]);
    assert.deepEqual(g.events.filter(e => e.type === 'heroElimination').map(e => e.xp), [0, 0]);
  }
});

test('a direct hero pursuit stops at the same time for both seats', () => {
  const g = match(), [west, , east] = g.heroes;
  g.zombies = [];
  g.units = g.heroes.slice();
  west.x = 33.5;
  east.x = 46.5;
  for (const p of [0, 2]) {
    const target = p ? west : east;
    g.exec({ t: 'horder', k: 'attack', p, id: target.id, x: target.x, z: target.z });
  }
  while (!west.attackSerial && g.steps < 60) {
    g.update(SIM_DT);
    mirrored(g, west, east);
    assert.equal(west.attackSerial, east.attackSerial);
  }
  assert.equal(west.attackSerial, 1);
});

test('surviving participants keep kill and assist XP, a summoned finisher credits its commander', () => {
  for (const summon of [false, true]) {
    const g = match('sven');
    g.units = g.heroes.slice();
    g.zombies = [];
    const [west, ally, east] = g.heroes;
    for (let p = 0; p < 4; p++) g.exec({ t: 'hhalt', k: 'stop', p });
    Object.assign(east, { x: 40.5, z: 40.5, hp: 4 });
    g._damageUnit(east, 1, null, ally);
    if (summon) {
      const clone = g._spawnUnit('tiger_clone', east.x - 1, east.z, null, 0);
      clone.temp = true;
      clone.cooldown = 0;
    } else {
      west.x = east.x - 1;
      west.z = east.z;
      g.exec({ t: 'horder', k: 'attack', p: 0, id: east.id, x: east.x, z: east.z });
    }
    while (!east.dead && g.steps < 30) g.update(SIM_DT);
    const xp = summon ? 0 : 24;
    assert.deepEqual([west.heroKills, west.xp, ally.heroAssists, ally.xp], [1, xp, 1, 12]);
    assert.deepEqual(g.events.find(e => e.type === 'heroElimination'), {
      type: 'heroElimination', player: 0, victim: 2, assists: [1], xp, assistXp: [12],
    });
  }
});

test('a North guard awaiting a target does not drift down a siege route', () => {
  const g = match(), post = g.conquest.sites[1];
  const guard = g.zombies.find(z => z.id === post.guardIds[0]);
  g.zombies = [guard];
  guard.retarget = 1;
  g.hero.x = post.x - 7;
  g.hero.z = post.z;
  g.exec({ t: 'hhalt', k: 'stop', p: 0 });
  const start = [guard.x, guard.z];
  for (let tick = 0; tick < 20; tick++) g.update(SIM_DT);
  assert.ok(!guard.targetU);
  assert.deepEqual([guard.x, guard.z], start);
  for (let tick = 0; tick < 15; tick++) g.update(SIM_DT);
  assert.equal(guard.targetU.id, g.hero.id);
  assert.ok(guard.x < start[0]);
});

test('neutral guards use the nearest threat and break exact ties reproducibly across seeds', () => {
  const choices = [0, 0];
  for (let seed = 1; seed <= 16; seed++) {
    const g = match('sven', seed);
    const brute = g.zombies.find(z => z.type === 'brute');
    for (const p of [0, 2]) {
      g.heroes[p].x = brute.x + (p ? 4 : -4);
      g.heroes[p].z = brute.z;
      g.exec({ t: 'hhalt', k: 'stop', p });
    }
    const saved = JSON.parse(JSON.stringify(g.snapshot()));
    const peer = match('sven', seed, saved);
    g.update(SIM_DT);
    peer.update(SIM_DT);
    assert.equal(stateHash(peer), stateHash(g));
    const p = g.heroes.indexOf(brute.targetU);
    assert.ok(p === 0 || p === 2);
    choices[p >> 1]++;
    const closer = match('sven', seed, saved);
    const other = closer.heroes[p === 0 ? 2 : 0];
    other.x += Math.sign(brute.x - other.x) * .01;
    closer.update(SIM_DT);
    assert.equal(closer.zombies.find(z => z.id === brute.id).targetU.id, other.id);
  }
  assert.ok(choices.every(count => count > 0), 'neither side always draws guards');
});
