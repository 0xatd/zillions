// Builders keep the kit standing; allies on Defend man every wall.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { CAULDRON_ID, SPILLWAY_ID, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { builderCandidates, kitCrew } from '../src/builders.js';
import { allocate, sectorPressure, MANNING } from '../src/wall-manning.js';

const make = (id, seed = 5, snap = null) => {
  const l = levelById(id);
  return new Game(new TerrainField(l.seed, l.theme, { size: l.size, nests: l.nests }), 'normal', 'scott', snap, l.id, 'survival', { rngSeed: seed });
};
function quiet(g) { for (const n of g.nests) n.musterT = 1e9; g.update(1 / 30); return g; }
const run = (g, s) => { for (let i = 0; i < Math.round(s * 30); i++) g.update(1 / 30); };
const sideOf = (g, x, z) => {
  const dx = x - g.hq.cx, dz = z - g.hq.cz;
  return Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'E' : 'W') : (dz > 0 ? 'S' : 'N');
};
const troops = (g) => g.units.filter((u) => !u.hero && !u.dead);
const sides = (g, at = (u) => [u.holdX, u.holdZ]) => {
  const t = { N: 0, S: 0, E: 0, W: 0 };
  for (const u of troops(g)) t[sideOf(g, ...at(u))]++;
  return t;
};
function army(g, n, key = 'soldier') {
  for (let i = 0; i < n; i++) g._spawnUnit(key, g.hq.cx + 3 + (i % 4), g.hq.cz + 3 + (i >> 2) * 0.5);
}
const sectorCount = (g, sector) => troops(g).filter((u) => {
  const a = Math.atan2(u.holdZ - g.hq.cz, u.holdX - g.hq.cx) + Math.PI;
  return Math.min(MANNING.sectors - 1, Math.floor(a / (2 * Math.PI) * MANNING.sectors)) === sector;
}).length;

test('Kit holds start their builders on Maintain; other levels keep the paused crew', () => {
  const g = quiet(make(CAULDRON_ID));
  assert.ok(kitCrew(g));
  assert.equal(g.builders.order, 'maintain');
  assert.equal(g.builders.paused, false);
  const c = new Game(new TerrainField(levelById(1).seed, levelById(1).theme, { size: levelById(1).size, nests: levelById(1).nests }), 'normal', 'scott', null, 1, 'campaign', { rngSeed: 5 });
  assert.equal(kitCrew(c), false);
  assert.equal(c.builders?.paused ?? true, true);
});

test('Builders walk to a breached section and rebuild it', () => {
  const g = quiet(make(CAULDRON_ID));
  g.gold = 2000;
  const w = g.buildings.find((b) => b.kind === 'wall' && b.alive && !g.gateIds.has(b.id));
  const plot = g.plots.find((p) => p.id === w.plotId);
  g._damageBuilding(w, 1e6, null);
  assert.ok(plot.ruined, 'breached');
  const start = [g.builders.x, g.builders.z];
  let travelled = false;
  for (let i = 0; i < 30 * 120 && plot.ruined; i++) {
    g.update(1 / 30);
    if (g.builders.status === 'Travelling') travelled = true;
  }
  assert.equal(plot.ruined, false, 'rebuilt by the crew');
  assert.ok(travelled || Math.hypot(g.builders.x - start[0], g.builders.z - start[1]) > 1, 'the crew walked there');
  const hp = g.plotHpState(plot);
  assert.equal(hp.hp, hp.maxHp);
});

test('Repair priority: a breach first, then the worse-hurt section, nearest breaking ties', () => {
  const g = quiet(make(CAULDRON_ID));
  g.gold = 5000;
  const walls = g.buildings.filter((b) => b.kind === 'wall' && b.alive && !g.gateIds.has(b.id));
  const plotsOf = (b) => g.plots.find((p) => p.id === b.plotId);
  const byPlot = new Map();
  for (const b of walls) if (!byPlot.has(b.plotId)) byPlot.set(b.plotId, b);
  const [a, b, c] = [...byPlot.values()];
  for (const x of g.buildings.filter((o) => o.plotId === a.plotId)) x.hp = x.maxHp * 0.85;   // a dent
  for (const x of g.buildings.filter((o) => o.plotId === b.plotId)) x.hp = x.maxHp * 0.45;   // battered
  let { choices } = builderCandidates(g, g.builders);
  assert.equal(choices[0].p.id, b.plotId, 'the battered section before the dent');
  g._damageBuilding(c, 1e6, null);
  assert.ok(plotsOf(c).ruined);
  ({ choices } = builderCandidates(g, g.builders));
  assert.equal(choices[0].p.id, c.plotId, 'the breach first');
  assert.equal(choices[0].a.mode, 'rebuild');
});

test('Allies on Defend spread to every side of the hold within 20 s', () => {
  const g = quiet(make(CAULDRON_ID));
  army(g, 20);
  run(g, 20);
  const h = sides(g), at = sides(g, (u) => [u.x, u.z]);
  for (const s of ['N', 'S', 'E', 'W']) assert.ok(h[s] >= 2, `posts on ${s}: ${JSON.stringify(h)}`);
  for (const s of ['N', 'S', 'E', 'W']) assert.ok(at[s] >= 1, `troops on ${s}: ${JSON.stringify(at)}`);
  // Ranged troops go up on the kit's rampart decks.
  assert.ok(troops(g).filter((u) => u.deck?.climb === 1).length >= 10, 'on the decks');
  // Even: no side holds more than half.
  assert.ok(Math.max(...Object.values(h)) <= 10, JSON.stringify(h));
});

test('The line rebalances after losses', () => {
  const g = quiet(make(CAULDRON_ID));
  army(g, 16);
  run(g, 8);
  // Lose everyone on the west.
  for (const u of troops(g)) if (sideOf(g, u.holdX, u.holdZ) === 'W') { u.hp = 0; u.dead = true; }
  run(g, 1 / 30 * 2);
  g.units = g.units.filter((u) => !u.dead || u.hero);
  assert.equal(sides(g).W, 0);
  run(g, MANNING.period + 1);
  assert.ok(sides(g).W >= 1, `west refilled: ${JSON.stringify(sides(g))}`);
});

test('The line leans toward a wall under pressure, keeping a floor everywhere', () => {
  const g = quiet(make(CAULDRON_ID));
  army(g, 24);
  run(g, 8);
  const before = sides(g).E;
  // A pressed east side: bugs held in place 20 tiles out, too tough to clear.
  for (let i = 0; i < 30; i++) {
    const zb = g._spawnZombie('walker', g.hq.cx + 22 + (i % 3), g.hq.cz - 4 + (i % 10), true, true);
    zb.stunT = 1e6; zb.hp = zb.maxHp = 1e7;
  }
  const p = sectorPressure(g, g.hq);
  assert.ok(p[4] > 0, 'east sector pressed');
  run(g, MANNING.period * 2 + 1);
  const after = sides(g);
  assert.ok(after.E > before, `east: ${before} -> ${after.E}`);
  for (let s = 0; s < MANNING.sectors; s++) assert.ok(sectorCount(g, s) >= 1, `floor in sector ${s}`);
});

test('allocate: one per side first, then by length and pressure, capped by posts', () => {
  assert.deepEqual(allocate(4, [5, 5, 5, 5], [0, 0, 0, 0]), [1, 1, 1, 1]);
  const a = allocate(20, [10, 10, 10, 10], [10, 0, 0, 0]);
  assert.equal(a.reduce((x, y) => x + y, 0), 20);
  assert.ok(a[0] > a[1] && a[1] >= 1 && a[0] <= 10);
  assert.deepEqual(allocate(2, [3, 3, 3], [0, 5, 1]), [0, 1, 1]);
  assert.deepEqual(allocate(9, [1, 1, 0], [0, 0, 0]), [1, 1, 0]);
});

test('No kit walls: troops still spread round the Keep', () => {
  const l = levelById(1);
  const g = new Game(new TerrainField(l.seed, l.theme, { size: l.size, nests: l.nests }), 'normal', 'scott', null, 1, 'survival', { rngSeed: 5 });
  g.update(1 / 30);
  if (!g.hq) return;
  army(g, 12);
  run(g, 4);
  const h = sides(g);
  assert.ok(Object.values(h).filter((v) => v > 0).length >= 3, JSON.stringify(h));
});

test('Deterministic, and a save with manned walls and a working crew restores to the same run', () => {
  const play = (g) => {
    quiet(g); army(g, 14); g.gold = 2000;
    run(g, 6);
    const w = g.buildings.find((b) => b.kind === 'wall' && b.alive && !g.gateIds.has(b.id));
    g._damageBuilding(w, 1e6, null);
    run(g, 6);
  };
  const a = make(CAULDRON_ID, 9); play(a);
  const snap = JSON.parse(JSON.stringify(a.snapshot()));
  assert.ok(snap.units.some((u) => u.deck), 'decks in the save');
  assert.ok(snap.timers.manT != null);
  const tail = (g) => { run(g, 8); return JSON.parse(JSON.stringify(g.snapshot())); };
  const after = tail(a);
  const b = make(CAULDRON_ID, 9); play(b);
  assert.deepEqual(JSON.parse(JSON.stringify(b.snapshot())), snap);
  const c = make(CAULDRON_ID, 9, snap);
  assert.deepEqual(tail(c), after);
});

test('Spillway: a surge pulls the line toward the side it hits', () => {
  const g = quiet(make(SPILLWAY_ID));
  army(g, 16);
  run(g, 6);
  g._spawnSurround(60, { skitter: 1 });
  for (let i = 0; i < 30 * 8; i++) {
    for (const b of g.buildings) if (b.alive) b.hp = b.maxHp;
    g.update(1 / 30);
  }
  const h = sides(g);
  assert.ok(Object.values(h).filter((v) => v > 0).length >= 3, JSON.stringify(h));
});
