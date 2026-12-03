// Swarm surges: bugs from every side that heap at the walls and climb them on
// each other, living and dead. The piles are sim state (snapshotted); the bug
// model is renderer art, built once here to prove it stands.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { SPILLWAY_ID, CAULDRON_ID, ZOMBIES, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { WALL_KITS, WAVE_TYPES, kitWaveList, waveTypeAt } from '../src/wall-kit.js';
import { swarmRules, pileHeight, deckHeight, swarmY, snapPiles } from '../src/swarm.js';

const S = WALL_KITS.bulkhead.swarm;
const gameOn = (id, seed = 5) => {
  const level = levelById(id);
  return new Game(new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests }), 'normal', 'scott', null, level.id, 'survival', { rngSeed: seed });
};
// A quiet hold: no hive musters, the hero parked at the Keep, walls kept whole
// so the pile (not a breach) is what gets the swarm in.
function quiet(g) {
  for (const n of g.nests) n.musterT = 1e9;
  g.update(1 / 30);
}
function hold(g) {
  for (const h of g.heroes) { h.hp = h.maxHp || 999; h.dead = false; }
  for (const b of g.buildings) if (b.alive) b.hp = b.maxHp;
  g.zombies = g.zombies.filter((z) => z.swarm || z.dead);
}
const sideOf = (g, x, z) => {
  const dx = x - g.hq.cx, dz = z - g.hq.cz;
  return Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'E' : 'W') : (dz > 0 ? 'S' : 'N');
};

// A plain wall tile (not a gate) with open, walkable ground on both sides
// along x: the bug stands outside (west) and lands inside (east).
function wallWithBothSides(g) {
  const N = g.map.size;
  const free = (x, z) => g.map.isWalkable(x, z) && !g.occ[z * N + x];
  for (const b of g.buildings) {
    if (!b.alive || b.kind !== 'wall' || g.gateIds.has(b.id)) continue;
    for (let z = 0; z < N; z++) for (let x = 1; x < N - 1; x++) {
      if (g.occ[z * N + x] !== b.id) continue;
      if (x + 0.5 >= g.hq.cx) continue;            // the west side of the hold
      if (free(x - 1, z) && free(x - 2, z) && free(x + 1, z) && free(x + 2, z)) return [x, z];
    }
  }
  return null;
}
function oneBugAt(g, x, z) {
  g._spawnSurround(0, { skitter: 1 });
  const zb = g._spawnZombie('skitter', x, z, true, true);
  zb.swarm = true; zb.pressK = null; zb.pressT = 0; zb.climb = null;
  return zb;
}

test('Surges are opt-in: the Spillway plans them, the Cauldron does not, any kit level can', () => {
  assert.ok(ZOMBIES.skitter && ZOMBIES.skitter.hp > 0);
  assert.ok(WAVE_TYPES.surge.surround && WAVE_TYPES.surge.mix.skitter === 1);
  const sp = gameOn(SPILLWAY_ID);
  assert.ok(kitWaveList(sp).includes('surge'));
  assert.ok(swarmRules(sp));
  assert.ok([1, 2, 3, 4, 5, 6].some((n) => waveTypeAt(sp, n).key === 'surge'));
  const ca = gameOn(CAULDRON_ID);
  assert.equal(swarmRules(ca), null);
  assert.deepEqual(kitWaveList(ca), WALL_KITS.bulkhead.waves);
  // Data-driven: the Cauldron with a surge in its plan runs them too.
  const lv = levelById(CAULDRON_ID), was = lv.kitWaves;
  try {
    lv.kitWaves = ['surge', 'mixed'];
    const g = gameOn(CAULDRON_ID);
    quiet(g);
    assert.ok(swarmRules(g) && g.swarmFlow);
    assert.ok(g._spawnSurround(40, { skitter: 1 }) >= 30);
  } finally { lv.kitWaves = was; }
});

test('A surge comes from every side: the ring spawns all round, and bugs press the walls on 3+ sides', () => {
  const g = gameOn(SPILLWAY_ID);
  quiet(g);
  const n = g._spawnSurround(120, { skitter: 1 });
  assert.ok(n >= 100, `spawned ${n}`);
  const spawnSides = new Set(g.zombies.filter((z) => z.swarm).map((z) => sideOf(g, z.x, z.z)));
  assert.equal(spawnSides.size, 4, `spawned on ${[...spawnSides]}`);
  const N = g.map.size, pressed = new Set();
  for (let i = 0; i < 30 * 12; i++) {
    hold(g); g.update(1 / 30);
    for (const z of g.zombies) if (z.swarm && z.pressK != null) pressed.add(sideOf(g, (z.pressK % N) + 0.5, ((z.pressK / N) | 0) + 0.5));
  }
  assert.ok(pressed.size >= 3, `walls pressed on ${[...pressed]}`);
});

test('A pile at deck height lets a bug over; a low pile never does', () => {
  for (const [dead, climbs] of [[1.0, false], [2.3, true]]) {
    const g = gameOn(SPILLWAY_ID);
    quiet(g);
    const spot = wallWithBothSides(g);
    assert.ok(spot, 'a plain wall tile with ground on both sides');
    const [wx, wz] = spot, N = g.map.size, k = wz * N + wx;
    g.piles.set(k, dead);
    const zb = oneBugAt(g, wx - 0.5, wz + 0.5);
    let went = false, pressedHere = false, peak = 0;
    for (let i = 0; i < 30 * 8 && !went; i++) {
      hold(g); g.piles.set(k, dead); zb.hp = 1e6;
      // Straight at the wall, as the field would: the pile is what we test.
      if (!zb.climb && !zb.dead) g._moveZombie(zb, 1, 0, zb.def.chase, 1 / 30, true);
      g.update(1 / 30);
      if (zb.pressK === k) pressedHere = true;
      peak = Math.max(peak, swarmY(g, zb));
      if (!zb.climb && zb.x > wx + 1) went = true;
    }
    assert.ok(pressedHere || went, 'the bug reached the wall');
    assert.equal(went, climbs, `pile ${dead}: over=${went}`);
    if (climbs) assert.ok(peak >= deckHeight(g), `climbed to ${peak}`);
    else assert.ok(pileHeight(g, k) < deckHeight(g));
  }
});

test('Living bugs pressing a wall raise its pile, and enough of them stack to the deck', () => {
  const g = gameOn(SPILLWAY_ID);
  quiet(g);
  const [wx, wz] = wallWithBothSides(g), N = g.map.size, k = wz * N + wx;
  const bugs = [];
  for (let i = 0; i < 18; i++) bugs.push(oneBugAt(g, wx - 0.5, wz + 0.2 + (i % 6) * 0.1));
  let peak = 0, over = 0;
  g.emit = ((emit) => (e) => { if (e.type === 'swarmOver') over++; return emit(e); })(g.emit.bind(g));
  for (let i = 0; i < 30 * 6; i++) {
    hold(g);
    for (const zb of bugs) if (!zb.climb && !zb.dead && zb.x < wx) g._moveZombie(zb, 1, 0, zb.def.chase, 1 / 30, true);
    g.update(1 / 30);
    peak = Math.max(peak, pileHeight(g, k));
  }
  assert.ok(peak >= deckHeight(g) * S.climbAt, `live pile peaked at ${peak}`);
  assert.ok(over > 0, 'some went over');
  assert.ok(peak <= S.maxPile);
});

test('Corpses at the foot add to the pile and rot away slowly; the piles stay bounded', () => {
  const g = gameOn(SPILLWAY_ID);
  quiet(g);
  const [wx, wz] = wallWithBothSides(g), N = g.map.size, k = wz * N + wx;
  const zb = oneBugAt(g, wx - 0.5, wz + 0.5);
  for (let i = 0; i < 30 && zb.pressK !== k; i++) { hold(g); g._moveZombie(zb, 1, 0, zb.def.chase, 1 / 30, true); g.update(1 / 30); }
  assert.equal(zb.pressK, k);
  g.damageZombie(zb, 999, zb.x, zb.z);
  const h0 = g.piles.get(k);
  assert.ok(Math.abs(h0 - S.corpse) < 1e-9, `one body adds ${h0}`);
  // A body that fell a stride off the wall still lands on it.
  const near = oneBugAt(g, wx - 0.6, wz + 0.5);
  g.damageZombie(near, 999, near.x, near.z);
  assert.ok(g.piles.get(k) > h0);
  const h1 = g.piles.get(k);
  for (let i = 0; i < 30 * 10; i++) { hold(g); g.update(1 / 30); }
  assert.ok(Math.abs(g.piles.get(k) - (h1 - S.decay * 10)) < 0.01, 'rots at the decay rate');
  // A kill zone heaps the dead up to the cap, no further.
  for (let i = 0; i < 60; i++) { const b = oneBugAt(g, wx - 0.5, wz + 0.5); b.pressK = k; b.pressT = g.time; g.damageZombie(b, 999, b.x, b.z); }
  assert.equal(g.piles.get(k), S.maxDead);
  // Never more than maxPiles piles.
  for (let i = 0; i < S.maxPiles + 40; i++) { const b = oneBugAt(g, 2, 2); b.pressK = 100000 + i; b.pressT = g.time; g.damageZombie(b, 999, 2, 2); }
  assert.ok(g.piles.size <= S.maxPiles);
});

test('Deterministic, and a save mid-surge (piles and climbs) restores to the same run', () => {
  const run = (g) => { quiet(g); g._spawnSurround(140, { skitter: 1 }); for (let i = 0; i < 30 * 14; i++) { hold(g); g.update(1 / 30); } };
  const a = gameOn(SPILLWAY_ID, 11);
  run(a);
  const snap = JSON.parse(JSON.stringify(a.snapshot()));
  assert.ok(snap.piles.length > 0, 'piles in the save');
  assert.ok(snap.zombies.some((z) => z[8].swarm), 'swarm bugs in the save');
  assert.ok(snap.zombies.some((z) => z[8].climb) || snap.zombies.some((z) => z[8].pressK != null), 'pressing or climbing in the save');
  const tail = (g) => { for (let i = 0; i < 30 * 6; i++) { hold(g); g.update(1 / 30); } return JSON.parse(JSON.stringify(g.snapshot())); };
  const after = tail(a);
  const b = gameOn(SPILLWAY_ID, 11);
  run(b);
  assert.deepEqual(JSON.parse(JSON.stringify(b.snapshot())), snap);
  const level = levelById(SPILLWAY_ID);
  const c = new Game(new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests }), 'normal', 'scott', snap, level.id, 'survival', { rngSeed: 11 });
  assert.deepEqual(snapPiles(c), snap.piles);
  assert.deepEqual(tail(c), after);
});

test('The skitter model builds: legs both sides, a climbing pose, and a corpse to heap', async () => {
  const { HordeArt, buildMoundGeometry, buildSkitterCorpseGeometry } = await import('../src/horde-art.js');
  const THREE = await import('three');
  const scene = new THREE.Scene();
  const art = new HordeArt(scene, 64, null);
  const p = art.sets.skitter;
  assert.ok(p, 'skitter parts');
  assert.ok(p.body.geometry.attributes.position.count > 200, 'a segmented body');
  assert.ok(p.otherWing && p.legs, 'right legs swing opposite the left');
  assert.ok(p.body.geometry.attributes.position.count < 6000, 'cheap enough to draw by the hundred');
  const mound = buildMoundGeometry();
  assert.ok(mound.attributes.position.count > 50);
  assert.ok(buildSkitterCorpseGeometry().attributes.position.count > 100);
});
