// The street fight: a breach lets the swarm pour into the hold, the troops on
// the lost stretch fall back to the next line, and a shut ward gate seals a
// lost wing off from the Keep. Breaches are sim state, snapshotted.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { SPILLWAY_ID, CAULDRON_ID, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { setCastleGate } from '../src/castle-gates.js';
import { districts, districtAt, activeBreaches, wingGates, BREACH } from '../src/breach.js';
import { funnels } from '../src/swarm.js';

const make = (id, seed = 5, snap = null) => {
  const l = levelById(id);
  return new Game(new TerrainField(l.seed, l.theme, { size: l.size, nests: l.nests }), 'normal', 'scott', snap, l.id, 'survival', { rngSeed: seed });
};
function quiet(g) { for (const n of g.nests) n.musterT = 1e9; g.update(1 / 30); return g; }
function hold(g) {
  for (const h of g.heroes) { h.hp = h.maxHp || 999; h.dead = false; }
  for (const b of g.buildings) if (b.alive) b.hp = b.maxHp;
  g.zombies = g.zombies.filter((z) => z.swarm || z.dead);
}
const run = (g, s, each = null) => { for (let i = 0; i < Math.round(s * 30); i++) { hold(g); each?.(g); g.update(1 / 30); } };
// Keep test bugs alive: the towers are not what is under test.
const tough = (list) => () => { for (const z of list) if (!z.dead) z.hp = 1e4; };
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// A plain kit wall tile (not a door): its side toward the Keep opens into
// `into` ('core' or a ward id), its far side onto open ground outside.
const away = (g, b) => { const vx = b.x + 0.5 - g.hq.cx, vz = b.z + 0.5 - g.hq.cz; return Math.abs(vx) >= Math.abs(vz) ? [Math.sign(vx), 0] : [0, Math.sign(vz)]; };
function wallInto(g, into) {
  const N = g.map.size;
  return g.buildings.filter((b) => b.alive && b.kind === 'wall' && !g.gateIds.has(b.id) && g.plots.find((p) => p.id === b.plotId)?.role === 'rampart')
    .find((b) => {
      const [dx, dz] = away(g, b);
      const ix = b.x - dx, iz = b.z - dz, ox = b.x + dx, oz = b.z + dz;
      return districtAt(g, ix, iz) === into && districtAt(g, ox, oz) == null && g.map.isWalkable(ox, oz) && !g.occ[oz * N + ox]
        && g.map.isWalkable(ox + dx, oz + dz) && g.map.isWalkable(ox + 2 * dx, oz + 2 * dz);
    });
}
const outsideOf = (g, b) => { const [dx, dz] = away(g, b); return [b.x + 0.5 + dx * 2.5, b.z + 0.5 + dz * 2.5]; };
function bugs(g, n, x, z) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const zb = g._spawnZombie('skitter', x + ((i % 5) - 2) * 0.35, z + (((i / 5) | 0) % 5 - 2) * 0.35, true, true);
    if (!zb) continue;
    zb.swarm = true; zb.pressK = null; zb.pressT = 0; zb.climb = null; zb.ladderK = null; zb.fall = null;
    out.push(zb);
  }
  return out;
}
const ward = (g) => g.plots.find((p) => p.role === 'inner' && p.gate);
const troops = (g) => g.units.filter((u) => !u.hero && !u.dead);

test('Both kit holds have districts: a core round the Keep and a wing behind each ward gate', () => {
  for (const id of [SPILLWAY_ID, CAULDRON_ID]) {
    const g = quiet(make(id));
    const D = districts(g);
    assert.ok(D, 'the plan is closed');
    assert.equal(districtAt(g, g.hq.cx, g.hq.cz), 'core');
    for (const w of D.wards) assert.ok([...D.gates.values()].some((ws) => ws.includes(w)), `${w.name} seals a wing`);
  }
});

test('A breach pours the swarm into the hold, off the walls and onto the main field', () => {
  const g = quiet(make(SPILLWAY_ID));
  const w = wallInto(g, 'core');
  assert.ok(w, 'a wall into the core');
  const [ox, oz] = outsideOf(g, w);
  const swarm = bugs(g, 60, ox, oz);
  run(g, 4, tough(swarm));
  g._damageBuilding(w, 1e6, null);
  assert.equal(activeBreaches(g).length, 1);
  assert.equal(activeBreaches(g)[0].into, -1, 'into the core');
  let inside = 0;
  run(g, 14, () => { tough(swarm)(); inside = Math.max(inside, swarm.filter((z) => !z.dead && districtAt(g, z.x, z.z)).length); });
  const pouring = swarm.filter((z) => z.pour);
  assert.ok(pouring.length >= 40, `${pouring.length} pouring`);
  assert.ok(pouring.every((z) => funnels(g, z)), 'they take the main field');
  assert.ok(!swarm.some((z) => z.ladderK != null), 'off the ladders, and pouring bugs never latch');
  assert.ok(inside >= 10, `${inside} inside the hold`);   // one tile of gap: they queue through it
});

test('Troops on a lost wing fall back to its ward gate; a core breach sends them off that stretch', () => {
  const g = quiet(make(SPILLWAY_ID));
  for (let i = 0; i < 16; i++) g._spawnUnit(i % 2 ? 'ranger' : 'soldier', g.hq.cx + 3 + (i % 4), g.hq.cz - 3 - (i >> 2) * 0.5);
  run(g, 8);
  const W = ward(g);
  const inWing = (u) => districtAt(g, u.holdX, u.holdZ) === W.id;
  const before = troops(g).filter(inWing).length;
  assert.ok(before > 0, 'the wing was manned');
  g._damageBuilding(wallInto(g, W.id), 1e6, null);
  run(g, 1);
  assert.equal(troops(g).filter(inWing).length, 0, 'nobody holds the lost wing');
  const [gx, gz] = W.gate;
  const atWard = troops(g).filter((u) => districtAt(g, u.holdX, u.holdZ) === 'core' && Math.abs(u.holdZ - gz) <= 1.6 && Math.abs(u.holdX - gx) <= 20);
  assert.ok(atWard.length >= Math.min(before, 4), `${atWard.length} on the ward line (were ${before} in the wing)`);
  // A breach straight into the core: nobody keeps a post beside it.
  const h = quiet(make(SPILLWAY_ID));
  for (let i = 0; i < 16; i++) h._spawnUnit('soldier', h.hq.cx + 3 + (i % 4), h.hq.cz - 3 - (i >> 2) * 0.5);
  run(h, 8);
  const c = wallInto(h, 'core');
  h._damageBuilding(c, 1e6, null);
  run(h, 1);
  for (const u of troops(h)) assert.ok(Math.hypot(u.holdX - c.x - 0.5, u.holdZ - c.z - 0.5) > BREACH.fallRadius, 'off the lost stretch');
});

test('Shutting the ward gate seals a lost wing: the bugs inside it never reach the Keep\'s side', () => {
  const reached = (shut) => {
    const g = quiet(make(SPILLWAY_ID));
    const W = ward(g);
    g._damageBuilding(wallInto(g, W.id), 1e6, null);
    if (shut) for (const v of wingGates(g, W.id)) assert.ok(setCastleGate(g, 0, v.id, false), 'the ward gate shuts');
    // Bugs already loose in the lost wing, at its ward gate.
    const [gx, gz] = W.gate, N = g.map.size;
    const [sx, sz] = [[0, 2], [0, -2], [2, 0], [-2, 0]].map(([dx, dz]) => [gx + dx, gz + dz]).find(([x, z]) => districtAt(g, x, z) === W.id && !g.occ[z * N + x]);
    const swarm = bugs(g, 30, sx + 0.5, sz + 0.5);
    for (const z of swarm) z.pour = 1;
    let n = 0;
    run(g, 12, () => { tough(swarm)(); for (const z of swarm) if (!z.dead && !z.climb && !z.counted && districtAt(g, z.x, z.z) === 'core') { z.counted = 1; n++; } });
    return n;
  };
  const open = reached(false), shut = reached(true);
  assert.ok(open >= 5, `${open} got through an open ward`);
  assert.equal(shut, 0, 'none through a shut one');
});

test('Deterministic, and a save mid-breach restores to the same run', () => {
  const go = (g) => {
    quiet(g); g._spawnSurround(300, { skitter: 1 });
    run(g, 5);
    g._damageBuilding(wallInto(g, ward(g).id), 1e6, null);
    run(g, 5);
  };
  const a = make(SPILLWAY_ID, 13);
  go(a);
  const snap = JSON.parse(JSON.stringify(a.snapshot()));
  assert.ok(snap.breaches.length >= 1, 'breach in the save');
  assert.ok(snap.zombies.some((z) => z[8].pour), 'pouring bugs in the save');
  const tail = (g) => { run(g, 5); return JSON.parse(JSON.stringify(g.snapshot())); };
  const after = tail(a);
  const b = make(SPILLWAY_ID, 13);
  go(b);
  assert.deepEqual(JSON.parse(JSON.stringify(b.snapshot())), snap);
  assert.deepEqual(tail(make(SPILLWAY_ID, 13, snap)), after);
});
