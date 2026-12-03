// The flood and its ladders: a surge puts hundreds of bugs on the field, and
// at a wall they latch into living ladders, each bug on the one below. Kill a
// bug in the chain and everything above it falls. All sim state, snapshotted.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { SPILLWAY_ID, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { WALL_KITS, waveTypeAt } from '../src/wall-kit.js';
import { ladderOf, ladderIndex, ladderPose, swarmY, snapLadders, floodSteer } from '../src/swarm.js';

const S = WALL_KITS.bulkhead.swarm;
const gameOn = (seed = 5, snap = null) => {
  const level = levelById(SPILLWAY_ID);
  return new Game(new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests }), 'normal', 'scott', snap, level.id, 'survival', { rngSeed: seed });
};
function quiet(g) { for (const n of g.nests) n.musterT = 1e9; g.update(1 / 30); }
function hold(g) {
  for (const h of g.heroes) { h.hp = h.maxHp || 999; h.dead = false; }
  for (const b of g.buildings) if (b.alive) b.hp = b.maxHp;
  g.zombies = g.zombies.filter((z) => z.swarm || z.dead);
}
const live = (g) => g.zombies.filter((z) => z.swarm && !z.dead).length;
function plainWall(g) {
  const N = g.map.size;
  const free = (x, z) => g.map.isWalkable(x, z) && !g.occ[z * N + x];
  for (const b of g.buildings) {
    if (!b.alive || b.kind !== 'wall' || g.gateIds.has(b.id)) continue;
    for (let z = 0; z < N; z++) for (let x = 1; x < N - 1; x++) {
      if (g.occ[z * N + x] !== b.id || x + 0.5 >= g.hq.cx) continue;
      if (free(x - 1, z) && free(x - 2, z) && free(x + 1, z) && free(x + 2, z)) return [x, z];
    }
  }
  return null;
}
function bugAt(g, x, z) {
  const zb = g._spawnZombie('skitter', x, z, true, true);
  zb.swarm = true; zb.pressK = null; zb.pressT = 0; zb.climb = null; zb.ladderK = null; zb.fall = null;
  return zb;
}
// Drive bugs at the west face of tile (wx, wz) until its ladder is n long.
function buildLadder(g, wx, wz, bugs, n) {
  const k = wz * g.map.size + wx;
  for (let i = 0; i < 30 * 12 && (ladderOf(g, k)?.length || 0) < n; i++) {
    hold(g);
    for (const zb of bugs) if (!zb.climb && !zb.dead && zb.ladderK == null && zb.x < wx) g._moveZombie(zb, 1, 0, zb.def.chase, 1 / 30, true);
    g.update(1 / 30);
  }
  return ladderOf(g, k);
}

test('A surge is a flood: 500+ bugs on the field from one wave, bounded by the cap', () => {
  const g = gameOn();
  quiet(g);
  let w = 1;
  while (waveTypeAt(g, w)?.key !== 'surge') w++;
  g.waveNo = w;
  for (const n of g.nests) g._hiveMuster(n, 1);
  const n0 = live(g);
  assert.ok(n0 >= 500, `one surge fielded ${n0}`);
  // The wave's budget is spent: more musters add nothing this wave.
  for (const n of g.nests) g._hiveMuster(n, 1);
  assert.equal(live(g), n0);
  // Never more than the cap alive at once, however many waves stack up.
  for (let i = 0; i < 6; i++) { g.waveNo = w + 100 * (i + 1); for (const n of g.nests) g._hiveMuster(n, 1); }
  assert.ok(live(g) <= S.maxBugs, `capped at ${live(g)}`);
  // ... and the flood moves: it weaves, so no two bugs on one stream march in file.
  const [a, b] = g.zombies.filter((z) => z.swarm).slice(0, 2);
  assert.notDeepEqual(floodSteer(g, a, [1, 0]), floodSteer(g, b, [1, 0]));
  // A thousand bugs still step quickly enough to play.
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 30 * 3; i++) { hold(g); g.update(1 / 30); }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 90;
  assert.ok(ms < 25, `${ms.toFixed(1)} ms a tick`);
});

test('A living ladder forms on a plain wall face and collapses when a supporting bug dies', () => {
  const g = gameOn();
  quiet(g);
  const spot = plainWall(g);
  assert.ok(spot, 'a plain wall tile with ground on both sides');
  const [wx, wz] = spot, k = wz * g.map.size + wx;
  assert.ok(!g.gateIds.has(g.occ[k]), 'not a gate');
  const bugs = [];
  for (let i = 0; i < 12; i++) bugs.push(bugAt(g, wx - 0.6 - (i % 3) * 0.3, wz + 0.2 + (i % 5) * 0.15));
  const lad = buildLadder(g, wx, wz, bugs, 7);
  assert.ok(lad && lad.length >= 7, `ladder of ${lad?.length}`);
  // Each rung stands on the one below, against the outside of the face.
  const chain = lad.map((id) => g.zombies.find((z) => z.id === id));
  const ys = chain.map((zb) => swarmY(g, zb));
  for (let i = 1; i < ys.length; i++) assert.ok(ys[i] > ys[i - 1], `rung ${i} higher`);
  for (const zb of chain) assert.ok(ladderPose(g, zb).x < wx + 0.5, 'on the outer face');
  // Kill the second rung: it and everything above it come off the wall.
  const base = chain[0], support = chain[1], above = chain.slice(2);
  let fell = 0;
  g.emit = ((emit) => (e) => { if (e.type === 'ladderCollapse') fell += e.n; return emit(e); })(g.emit.bind(g));
  g.damageZombie(support, 999, support.x, support.z);
  hold(g); g.update(1 / 30);
  assert.ok(support.dead);
  assert.equal(fell, above.length);
  assert.equal(ladderIndex(g, base), 0, 'the bug below holds on');
  for (const zb of above) {
    assert.equal(zb.ladderK, null);
    assert.ok(zb.stunT > 0 && zb.fall, 'falls, stunned');
  }
  // They drop to the ground in a moment...
  const top = above[above.length - 1], hTop = swarmY(g, top);
  for (let i = 0; i < 30 * S.fallTime + 2; i++) { hold(g); g.update(1 / 30); }
  assert.ok(hTop > 0.5 && swarmY(g, top) < 0.05, `fell from ${hTop.toFixed(2)} to ${swarmY(g, top).toFixed(2)}`);
  // ...then pick themselves up and climb back on: the ladder rebuilds.
  const again = buildLadder(g, wx, wz, bugs, 4);
  assert.ok(again.length >= 4 && again.some((id) => above.some((z) => z.id === id)), 'the fallen climb back on');
});

test('A bug that climbs over from the top of a ladder leaves it and fights inside', () => {
  const g = gameOn();
  quiet(g);
  const [wx, wz] = plainWall(g), k = wz * g.map.size + wx;
  const bugs = [];
  for (let i = 0; i < 24; i++) bugs.push(bugAt(g, wx - 0.6 - (i % 3) * 0.3, wz + 0.2 + (i % 5) * 0.15));
  let over = null;
  g.emit = ((emit) => (e) => { if (e.type === 'swarmClimb' && !over) over = bugs.find((z) => z.id === e.id) || null; return emit(e); })(g.emit.bind(g));
  for (let i = 0; i < 30 * 30 && !over; i++) {
    hold(g);
    for (const zb of bugs) if (!zb.climb && !zb.dead && zb.ladderK == null && zb.x < wx) g._moveZombie(zb, 1, 0, zb.def.chase, 1 / 30, true);
    g.update(1 / 30);
  }
  assert.ok(over, 'a bug went over');
  assert.equal(over.ladderK, null, 'off the ladder as it climbs');
  for (let i = 0; i < 30 * 3 && over.climb; i++) { hold(g); g.update(1 / 30); }
  assert.equal(over.climb, null);
  assert.ok(over.x > wx + 0.5, 'inside the wall');
  assert.ok(!(ladderOf(g, k) || []).includes(over.id));
});

test('The flood and its ladders are deterministic, and a save mid-collapse restores to the same run', () => {
  let saw = null;
  const run = (g) => {
    quiet(g); g._spawnSurround(420, { skitter: 1 });
    for (let i = 0; i < 30 * 12; i++) {
      hold(g);
      // Thin a ladder now and then so falls are in flight.
      if (i % 45 === 44) for (const ids of g.ladders?.values() || []) if (ids.length > 3) { const zb = g.zombies.find((z) => z.id === ids[1]); g.damageZombie(zb, 999, zb.x, zb.z); break; }
      g.update(1 / 30);
    }
  };
  const a = gameOn(11);
  run(a);
  const snap = JSON.parse(JSON.stringify(a.snapshot()));
  assert.ok(snap.ladders.length > 0, 'ladders in the save');
  assert.ok(snap.zombies.some((z) => z[8].ladderK != null), 'latched bugs in the save');
  saw = snap.zombies.some((z) => z[8].fall);
  assert.ok(saw, 'a fall in flight in the save');
  const tail = (g) => { for (let i = 0; i < 30 * 5; i++) { hold(g); g.update(1 / 30); } return JSON.parse(JSON.stringify(g.snapshot())); };
  const after = tail(a);
  const b = gameOn(11);
  run(b);
  assert.deepEqual(JSON.parse(JSON.stringify(b.snapshot())), snap);
  const c = gameOn(11, snap);
  assert.deepEqual(snapLadders(c), snap.ladders);
  assert.deepEqual(tail(c), after);
});
