import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
function match(snapshot = null) {
  const game = new Game(new TerrainField(level.seed, level.theme, level), 'normal',
    ['sniper', 'draco', 'sniper', 'draco'], snapshot, level.id, 'campaign', { rngSeed: 123456 });
  if (!snapshot) {
    for (let p = 0; p < 4; p++) game.exec({ t: 'hhalt', k: 'stop', p });
    game.units = game.heroes.slice();
    for (const b of game.buildings) if (b.kind === 'tower') b.cooldown = 100;
  }
  return game;
}

function arrive(game, ...heroes) {
  for (let tick = 0; tick < 500 && heroes.some(h => h.orderKind); tick++) {
    game.update(SIM_DT);
    for (const h of heroes) assert.ok(game._safeTile(h.x, h.z), 'walk through a solid');
  }
  for (const h of heroes) {
    assert.equal(h.orderKind, null, 'order stuck at ' + h.x + ', ' + h.z);
    assert.equal(h.moving, false);
  }
}

function near(h, x, z) {
  assert.ok(Math.hypot(x - h.x, z - h.z) < .47, `expected ${x},${z} but stopped at ${h.x},${h.z}`);
}

test('both sides finish moves to shore, mountains, towers, and open tile boundaries', () => {
  // World-space clicks, including the exact seams where the near column
  // is solid from one approach and open from the other.
  for (const [x, z, landX, landZ] of [
    [20.5, 16.5, 20.5, 17.5], // shoreline
    [33.5, 31.5, 31.5, 29.5], // northern cliff
    [33.5, 48.5, 33.5, 45.5], // southern ford
    [24.5, 22.5, 26.5, 22.5], // forest
    [17, 37, 18.5, 37.5],     // friendly tower
    [10.5, 40.5, 13.5, 40.5], // friendly Keep
    [38, 34, 38, 34],          // path next to forest
    [0, 0, 14.5, 20.5],       // deep water on the minimap
  ]) {
    const g = match(), [west, , east] = g.heroes;
    g.zombies = [];
    g.exec({ t: 'horder', p: 0, k: 'move', x, z });
    g.exec({ t: 'horder', p: 2, k: 'move', x: g.map.size - x, z });
    arrive(g, west, east);
    near(west, landX, landZ);
    near(east, g.map.size - landX, landZ);
  }
});

test('Attack Move into water still acquires a guard or rival and finishes after the kill', () => {
  for (const rival of [false, true]) {
    const g = match(), h = g.hero;
    const south = g.conquest.sites[2];
    const foe = rival ? g.heroes[2] : g.zombies.find(z => z.id === south.guardIds[0]);
    g.zombies = rival ? [] : [foe];
    h.x = south.x - 3.5;
    h.z = south.z;
    foe.x = south.x;
    foe.z = south.z;
    foe.hp = 1;
    const command = { t: 'horder', p: 0, k: 'attack', x: 33.5, z: 48.5 };
    for (let i = 0; i < 60 && !foe.dead; i++) {
      g.exec(command);
      g.update(SIM_DT);
      if (!foe.dead) {
        assert.equal(h.moving, false);
        assert.deepEqual([h.orderX, h.orderZ], [command.x, command.z]);
      }
    }
    assert.ok(foe.dead, 'repeated orders must let the first shot land');
    assert.equal(h.attackSerial, 1);
    arrive(g, h);
    near(h, 33.5, 45.5);
  }
});

test('a blocked ground order keeps its original coordinates through reconnect', () => {
  const g = match();
  g.exec({ t: 'horder', p: 0, k: 'move', x: 33.5, z: 31.5 });
  for (let i = 0; i < 43; i++) g.update(SIM_DT);
  const copy = match(JSON.parse(JSON.stringify(g.snapshot())));
  assert.deepEqual([copy.hero.orderX, copy.hero.orderZ], [33.5, 31.5]);
  arrive(g, g.hero);
  arrive(copy, copy.hero);
  near(g.hero, 31.5, 29.5);
  assert.equal(copy.steps, g.steps);
  assert.equal(stateHash(copy), stateHash(g));
});

test('direct camp troop orders clear tower seams and deep minimap water', () => {
  for (const [x, z, landX, landZ] of [[64, 44, 64, 44], [0, 0, 14.5, 20.5]]) {
    const g = match();
    g.zombies = [];
    const troop = g._spawnUnit('soldier', 13.6, 35.4, null, 0);
    g.exec({ t: 'uorder', p: 0, k: 'move', x, z, ids: [troop.id] });
    assert.ok(troop.holdOrder);
    assert.ok(g._safeTile(troop.holdX, troop.holdZ));
    for (let i = 0; i < 560 && troop.holdOrder; i++) g.update(SIM_DT);
    assert.equal(troop.holdOrder, false);
    assert.ok(Math.hypot(troop.x - landX, troop.z - landZ) < 1.42);
    assert.equal(g.stanceFor(0), 'attack');
  }
});

test('Follow waits beside a captain at the shore and reforms on open ground', () => {
  const g = match(), h = g.hero;
  g.zombies = [];
  const troop = g._spawnUnit('soldier', 20.5, 21.5, null, 0);
  g.setStance('guard', 0);
  h.x = 20.5;
  h.z = 17.5;
  h.facing = 0;
  assert.equal(g._safeTile(h.x, h.z - 2.1), false);
  for (let i = 0; i < 80; i++) {
    g.update(SIM_DT);
    if (i > 40) assert.equal(troop.moving, false);
  }
  assert.ok(Math.hypot(troop.x - h.x, troop.z - h.z) <= 1.2);
  h.z = 26.5;
  for (let i = 0; i < 90; i++) g.update(SIM_DT);
  assert.equal(troop.moving, false);
  assert.ok(Math.hypot(troop.x - h.x, troop.z - (h.z - 2.1)) <= 1.2);
});
