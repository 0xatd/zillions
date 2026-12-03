// The Spillway — the wall kit's terrain hold — and the kit's terrain pieces:
// angled and curved runs, end caps, T and cross junctions, the cliff
// parapet, stepped runs, and the bridge and causeway gates.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { SPILLWAY_ID, CAULDRON_ID, KIT_HOLD_IDS, isKitHold, levelById, TILE } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { CITY_PLANS } from '../src/plots.js';
import { SPILLWAY, spillwayWalls } from '../src/spillway.js';
import { rampartLayer, rampartStep } from '../src/rampart.js';
import { setCastleGate, ownedGate, reinforceDoor } from '../src/castle-gates.js';
import { WALL_KITS, levelKit, wallJoin, wallPiece, gatePiece } from '../src/wall-kit.js';
import { customMapCatalog } from '../src/custom-map-catalog.js';
import { publicRoomMapAllowed, roomSetupFromRow } from '../src/lobby-reliability.js';
import { lobbySeatLimit } from '../src/lobby-computers.js';
import { MATCH_REPORT_VERSION, validateMatchReport } from '../src/match-rewards.js';

const { bulkheadContext, buildBulkheadTile } = await import('../src/rampart-art.js');

const level = levelById(SPILLWAY_ID);
const buildMap = () => new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
const liveGame = (seed = 5, heroes = 'scott') => new Game(buildMap(), 'normal', heroes, null, level.id, 'survival', { rngSeed: seed });
const walls = (g) => g.plots.filter((p) => p.kind === 'wall');
const byName = (g, name) => walls(g).find((p) => p.name === name);

// Flood from the Keep over walkable ground, every wall tile solid except
// gate arches, and every other plot solid: what a hive reaches from here it
// can march along, and only through a gate.
function floodFromKeep(g) {
  const N = g.map.size, blocked = new Set();
  for (const p of g.plots) {
    if (p.kind === 'wall') {
      const arch = new Set((p.arch || []).map(([x, z]) => z * N + x));
      for (const [x, z] of p.tiles) if (!arch.has(z * N + x)) blocked.add(z * N + x);
    } else if (p.size && p.kind !== 'hq') {
      for (let dz = 0; dz < p.size; dz++) for (let dx = 0; dx < p.size; dx++) blocked.add((p.z + dz) * N + p.x + dx);
    }
  }
  const hq = g.plots.find((p) => p.kind === 'hq');
  const seen = new Uint8Array(N * N), q = [hq.z * N + hq.x];
  seen[q[0]] = 1;
  while (q.length) {
    const k = q.pop(), x = k % N, z = (k / N) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz, n = nz * N + nx;
      if (nx < 0 || nz < 0 || nx >= N || nz >= N || seen[n] || blocked.has(n) || !g.map.isWalkable(nx, nz)) continue;
      seen[n] = 1; q.push(n);
    }
  }
  return seen;
}

test('The Spillway is a survival-only kit hold after the Cauldron, on its own plan and seed', () => {
  assert.equal(SPILLWAY_ID, CAULDRON_ID + 1);
  assert.deepEqual(KIT_HOLD_IDS, [CAULDRON_ID, SPILLWAY_ID]);
  assert.ok(isKitHold(SPILLWAY_ID) && isKitHold(CAULDRON_ID) && !isKitHold(1));
  assert.equal(level.name, 'The Spillway');
  assert.equal(level.theme.city, 'spillway');
  assert.notEqual(level.seed, levelById(CAULDRON_ID).seed);
  assert.ok(level.kitHold && level.survivalOnly && !level.localOnly);
  assert.equal(levelKit(level, 'survival').key, 'bulkhead');
  assert.ok(!levelKit(level, 'survival').frame, 'the full kit, not the frame');
  assert.ok(CITY_PLANS.spillway.authored, 'the plan is authored, not traced');
  const entry = customMapCatalog().find((m) => m.level === SPILLWAY_ID);
  assert.ok(entry && entry.mode === 'survival' && entry.supportsHosting);
  assert.equal(lobbySeatLimit(SPILLWAY_ID, 'survival'), 4);
  assert.equal(publicRoomMapAllowed(SPILLWAY_ID, 'survival', true), true);
  assert.equal(publicRoomMapAllowed(SPILLWAY_ID, 'campaign', true), false);
  assert.equal(publicRoomMapAllowed(SPILLWAY_ID, 'survival', false), false);
  assert.equal(roomSetupFromRow({ metadata: { level: SPILLWAY_ID, mode: 'survival' } }).level, SPILLWAY_ID);
  const report = (over) => ({
    version: MATCH_REPORT_VERSION, mode: 'survival', levelId: SPILLWAY_ID, difficulty: 'normal', won: false,
    durationSeconds: 600, threatLevel: 7, kills: 200, coins: 100, nests: 0, nodes: 0, built: 10, lost: 0,
    bestHeld: 0, heroDeaths: 0, bossKillT: null, hqTier: 1, standingBuildings: 10, pack: [], hero: 'scott', ...over,
  });
  const ok = validateMatchReport(report({}), { campaignCleared: 0, lootTable: null });
  assert.notEqual(ok.error, 'level_locked');
  assert.notEqual(ok.error, 'invalid_level');
  assert.equal(validateMatchReport(report({ mode: 'campaign' }), { campaignCleared: 0, lootTable: null }).error, 'invalid_level');
});

test('The land: a river across the whole map, a cliff under the parapet, a slope down to the water', () => {
  const map = buildMap(), N = map.size, { ox, oz } = map.spillway;
  // Every column crosses the river: water or a ford in the river rows.
  for (let x = 0; x < N; x++) {
    let wet = 0;
    for (let z = oz + SPILLWAY.river[0] - 4; z <= oz + SPILLWAY.river[1] + 4; z++) if (map.tiles[z * N + x] === TILE.WATER) wet++;
    const ford = SPILLWAY.fords.some((f) => Math.abs(x - ox - f) <= 1)
      || [SPILLWAY.bridgeX, SPILLWAY.causewayX].some((c) => Math.abs(x - ox - c) <= 1);
    assert.ok(ford || wet >= 5, `column ${x} crosses the river`);
  }
  // The cliff: rock right under the parapet, the ridge top above the bay.
  for (let dx = -SPILLWAY.cliffHalf; dx <= SPILLWAY.cliffHalf; dx++) {
    for (const dz of SPILLWAY.cliffZ) assert.equal(map.tiles[(oz + dz) * N + ox + dx], TILE.MOUNTAIN);
  }
  assert.ok(map.heightAt(ox, oz - 9) - map.heightAt(ox, oz - 13) > 1.8, 'the cliff stands a full terrace');
  // The slope: the ground falls steadily from the ward wall to the bank.
  let last = Infinity;
  for (let dz = SPILLWAY.slope[0]; dz <= SPILLWAY.bank; dz++) {
    const h = map.heightAt(ox - 19, oz + dz);
    assert.ok(h <= last + 1e-6, 'downhill all the way');
    last = h;
  }
  assert.ok(map.heightAt(ox - 19, oz + SPILLWAY.slope[0]) - last > 1.8, 'a real slope');
  // The bridge is a span the renderer lays and figures ride over.
  assert.ok(map.bridges.some((b) => b.spillway));
  assert.ok(map.deckY(ox + SPILLWAY.bridgeX + 0.5, oz + 19.5) > -Infinity);
});

test('Deterministic: same seed, same land, same hold, same run', () => {
  const a = buildMap(), b = buildMap();
  assert.deepEqual(a.tiles, b.tiles);
  assert.deepEqual(a.ledgeH, b.ledgeH);
  assert.deepEqual(a.nestSpots, b.nestSpots);
  const ga = liveGame(17);
  const plots0 = JSON.stringify(ga.plots);
  // One run, then the other: unit ids come from a counter reset per game.
  for (let i = 0; i < 30 * 70; i++) ga.update(1 / 30);
  const sa = ga.snapshot();
  const gb = liveGame(17);
  assert.equal(JSON.stringify(gb.plots), plots0);
  for (let i = 0; i < 30 * 70; i++) gb.update(1 / 30);
  assert.ok(ga.zombies.length > 0, 'the first surge is in');
  assert.deepEqual(gb.snapshot(), sa);
  const gc = new Game(buildMap(), 'normal', 'scott', JSON.parse(JSON.stringify(ga.snapshot())), level.id, 'survival', { rngSeed: 17 });
  assert.deepEqual(gc.plots.map((p) => [p.id, p.tier, !!p.gateOpen]), ga.plots.map((p) => [p.id, p.tier, !!p.gateOpen]));
});

test('The hold opens standing: the walls, ward and bastions up, outer doors shut', () => {
  const g = liveGame();
  assert.equal(g.phase, 'live');
  const tiles = walls(g).reduce((n, p) => n + p.tiles.length, 0);
  assert.equal(g.buildings.filter((b) => b.kind === 'wall' && b.alive).length, tiles);
  const outer = walls(g).filter((p) => p.gate && p.role === 'rampart');
  assert.deepEqual(outer.map((p) => p.name).sort(), ['Bridge Gate', 'Causeway Gate', 'East Gate', 'West Gate']);
  assert.ok(outer.every((p) => ownedGate(g, p) && p.gateOpen === false));
  assert.equal(byName(g, 'Ward Gate').gateOpen, true);
  assert.equal(g.plots.filter((p) => p.kind === 'tower' && p.bastion && p.tier >= 1).length, 4);
  assert.equal(g.gold, level.economy.startGold);
});

test('Every hive has a real route to the Keep, and only through a gate', () => {
  const g = liveGame(9);
  assert.equal(g.nests.length, 4);
  const seen = floodFromKeep(g), N = g.map.size;
  const { oz } = g.map.spillway;
  let north = 0, south = 0;
  for (const n of g.nests) {
    assert.ok(Number.isFinite(g.flow.distAt(n.x | 0, n.z | 0)), `hive ${n.id} has a horde route`);
    let reach = false;
    for (let dz = -3; dz <= 3 && !reach; dz++) for (let dx = -3; dx <= 3; dx++) if (seen[((n.z | 0) + dz) * N + (n.x | 0) + dx]) { reach = true; break; }
    assert.ok(reach, `hive ${n.id} reaches the Keep through a gate`);
    if (n.z < oz) north++; else south++;
  }
  assert.ok(north >= 1 && south >= 1, 'hives both sides of the river');
  // With every gate arch solid too, nothing outside reaches the Keep: the
  // cliff, the river and the walls close the hold.
  const shut = g.plots.filter((p) => p.kind === 'wall').map((p) => ({ ...p, arch: [] }));
  const closed = floodFromKeep({ ...g, plots: [...g.plots.filter((p) => p.kind !== 'wall'), ...shut], map: g.map });
  for (const n of g.nests) assert.equal(closed[(n.z | 0) * N + (n.x | 0)], 0, `hive ${n.id} is outside the hold`);
});

test('Bridge and causeway gates: shut blocks everyone, open clears the crossing, the horde funnels through', () => {
  const g = liveGame(11);
  const N = g.map.size;
  const bridge = byName(g, 'Bridge Gate'), causeway = byName(g, 'Causeway Gate');
  assert.equal(gatePiece(bridge), 'bridgeGate');
  assert.equal(gatePiece(causeway), 'causewayGate');
  for (const gate of [bridge, causeway]) {
    const arch = gate.arch.map(([x, z]) => z * N + x);
    assert.equal(arch.length, 3);
    // The crossing runs straight out from the arch over the river.
    for (const [x, z] of gate.arch) assert.ok(g.map.isWalkable(x, z + 1) && g.map.isWalkable(x, z + 4), 'a crossing under the arch');
    assert.ok(arch.every((k) => g.occ[k] !== 0), 'shut: the crossing is closed');
    assert.equal(setCastleGate(g, 0, gate.id, true), true);
    assert.ok(arch.every((k) => g.occ[k] === 0), 'open: the crossing is clear');
    assert.equal(reinforceDoor(g, 0, gate.id) !== false, true);
    assert.equal(setCastleGate(g, 0, gate.id, false), true);
    assert.ok(arch.every((k) => g.occ[k] !== 0), 'and shut again');
  }
  // Open only the bridge: every hive south of the river pours over it.
  const outer = walls(g).filter((p) => p.gate && p.role === 'rampart');
  const trace = () => {
    g.update(1 / 30);
    return g.nests.filter((n) => n.z > g.map.spillway.oz).map((n) => {
      let x = n.x | 0, z = n.z | 0;
      const through = new Set();
      for (let i = 0; i < 900; i++) {
        for (const p of outer) if (p.arch.some(([ax, az]) => ax === x && az === z)) through.add(p.name);
        const d = g.flow.dirAt(x, z);
        if (!d) break;
        x = Math.round(x + d[0]) | 0; z = Math.round(z + d[1]) | 0;
      }
      return [...through];
    });
  };
  // All shut: the river leaves the southern hives nowhere to go but a
  // crossing, so each column presses on a shut crossing door (and must chew
  // it: the arch is solid, checked above).
  const shutT = trace();
  for (const t of shutT) assert.ok(t.length === 1 && ['Bridge Gate', 'Causeway Gate'].includes(t[0]), 'a shut crossing door holds the column');
  assert.ok(shutT.some((t) => t[0] === 'Causeway Gate'), 'with both shut, some go for the causeway');
  setCastleGate(g, 0, bridge.id, true);
  const open = trace();
  assert.ok(open.length >= 1);
  for (const t of open) assert.deepEqual(t, ['Bridge Gate'], 'the southern hives take the open bridge');
});

test('Ramps on every new piece climb to their own deck and never fence a walker in', () => {
  const g = liveGame(6);
  const L = rampartLayer(g), N = L.N;
  const segs = g.plots.find((p) => p.kind === 'hq').rampart.segments;
  assert.ok(segs.length >= 5);
  const pieceOf = new Map();
  for (const p of walls(g)) for (const [x, z] of p.tiles) pieceOf.set(z * N + x, p.piece || p.crossing || p.role);
  const covered = new Set();
  for (const r of L.ramps) {
    covered.add(pieceOf.get(r.deckK));
    for (const k of [r.r1K, r.r2K]) assert.ok(g.map.isWalkable(k % N, (k / N) | 0) && g.occ[k] === 0, 'ramp tiles are open ground');
  }
  for (const want of ['cliffEdge', 'stepped', 'bridge', 'causeway', 'inner']) assert.ok(covered.has(want), `a ramp onto a ${want} run`);
  // Standing ramps lead only to their foot; with the deck wall down the ramp
  // is plain ground and lets a walker go any way.
  for (const r of L.ramps) {
    const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => r.r1K + dz * N + dx)
      .find((k) => k !== r.r2K && k !== r.deckK && g.occ[k] === 0 && g.map.isWalkable(k % N, (k / N) | 0));
    if (side == null) continue;
    assert.equal(rampartStep(g, L, r.r1K, side), false);
  }
  const r = L.ramps.find((q) => pieceOf.get(q.deckK) === 'stepped');
  const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => r.r1K + dz * N + dx)
    .find((k) => k !== r.r2K && k !== r.deckK && g.occ[k] === 0 && g.map.isWalkable(k % N, (k / N) | 0));
  g._destroyBuilding(g.buildings.find((b) => b.alive && b.kind === 'wall' && b.z * N + b.x === r.deckK), true);
  assert.equal(rampartStep(g, L, r.r1K, side), true, 'a ramp on a downed stepped run is open ground');
  // Diagonal (angled) and curved steps carry no ramp: they degrade to plain
  // wall rather than a ramp that could pin a walker in a stair notch.
  const has = (x, z) => pieceOf.has(z * N + x);
  for (const q of L.ramps) assert.notEqual(wallJoin(has, q.deckK % N, (q.deckK / N) | 0), 'angled');
});

test('wallJoin and wallPiece read any wall shape: ends, runs, corners, diagonals, T and cross', () => {
  const set = (tiles) => { const s = new Set(tiles.map(([x, z]) => `${x},${z}`)); return (x, z) => s.has(`${x},${z}`); };
  const line = set([[0, 0], [1, 0], [2, 0]]);
  assert.equal(wallJoin(line, 0, 0), 'end');
  assert.equal(wallJoin(line, 1, 0), 'run');
  const ell = set([[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]]);
  assert.equal(wallJoin(ell, 2, 0), 'corner');
  const stair = set([[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]]);
  assert.deepEqual([[1, 0], [1, 1], [2, 1], [2, 2]].map(([x, z]) => wallJoin(stair, x, z)), ['angled', 'angled', 'angled', 'angled']);
  const tee = set([[0, 0], [1, 0], [2, 0], [1, 1]]);
  assert.equal(wallJoin(tee, 1, 0), 'tee');
  const cross = set([[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]);
  assert.equal(wallJoin(cross, 1, 1), 'cross');
  assert.equal(wallPiece(line, 0, 0), 'endCap');
  assert.equal(wallPiece(line, 1, 0, { piece: 'cliffEdge' }), 'cliffEdge');
  assert.equal(wallPiece(stair, 1, 1, { piece: 'cliffEdge' }), 'angled', 'a join outranks the run tag');
  for (const key of ['angled', 'endCap', 'tee', 'cross', 'cliffEdge', 'stepped', 'bridgeGate', 'causewayGate']) {
    assert.ok(WALL_KITS.bulkhead.pieces[key], `the kit carries ${key}`);
  }
  // The Spillway's own plan uses every one of them.
  const g = liveGame(2), N = g.map.size;
  const ctx = bulkheadContext(g, (x, z) => g.map.groundY(x, z));
  const used = new Set(ctx.piece.values());
  for (const want of ['endCap', 'tee', 'cross', 'angled', 'cliffEdge']) assert.ok(used.has(want), `the hold uses ${want}`);
  const raw = spillwayWalls();
  assert.ok(raw.some((w) => w.piece === 'stepped') && raw.some((w) => w.crossing === 'bridge') && raw.some((w) => w.crossing === 'causeway'));
  assert.ok(N > 0);
});

// A synthetic plan on another level: a Greenfall hold with one gate turned
// into a bridge gate and one wall cut so it ends, a T spur and a stair run
// added. The sim treats them as walls and doors; the art builds every piece.
test('The new pieces work on another level: a synthetic plan on Greenfall', () => {
  const l = levelById(1);
  const map = new TerrainField(l.seed, l.theme, { size: l.size, nests: l.nests });
  const g = new Game(map, 'normal', 'scott', null, 1, 'survival', { rngSeed: 4 });
  if (g.phase === 'found') g.foundCity(0, 0);
  const N = g.map.size;
  const gate = walls(g).find((p) => p.gate && p.role === 'rampart');
  gate.crossing = 'bridge';
  assert.equal(gatePiece(gate), 'bridgeGate');
  for (const p of walls(g)) g._construct(p, true);
  assert.equal(ownedGate(g, gate), true, 'a kit survival map: player doors');
  const arch = gate.arch.map(([x, z]) => z * N + x);
  assert.equal(setCastleGate(g, 0, gate.id, true), true);
  assert.ok(arch.every((k) => g.occ[k] === 0), 'the bridge gate opens on Greenfall');
  assert.equal(setCastleGate(g, 0, gate.id, false), true);
  assert.ok(arch.every((k) => g.occ[k] !== 0), 'and shuts');
  const ctx = bulkheadContext(g, (x, z) => g.map.groundY(x, z));
  // Synthetic pieces on top of Greenfall's own walls: drop them in the
  // context's wall set where the ground is clear and rebuild the joins.
  const hq = g.plots.find((p) => p.kind === 'hq');
  const bx = Math.round(hq.cx) + 30, bz = Math.round(hq.cz) + 30;
  const synth = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [2, 1], [2, 2], [2, -1], [5, 0], [5, 1], [6, 1], [6, 2], [7, 2]]
    .map(([dx, dz]) => (bz + dz) * N + bx + dx);
  for (const k of synth) ctx.wall.add(k), ctx.deck.add(k);
  for (const k of synth) {
    const x = k % N, z = (k / N) | 0;
    ctx.piece.set(k, wallPiece(ctx.has, x, z, { piece: 'stepped' }));
  }
  const got = new Set(synth.map((k) => ctx.piece.get(k)));
  for (const want of ['endCap', 'cross', 'angled']) assert.ok(got.has(want), `synthetic ${want}`);
  let meshes = 0;
  const finite = (obj) => obj.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    const a = o.geometry.getAttribute('position').array;
    for (let i = 0; i < a.length; i++) assert.ok(Number.isFinite(a[i]), 'finite geometry');
  });
  for (const k of synth) finite(buildBulkheadTile({ x: k % N, z: (k / N) | 0 }, ctx));
  for (const [x, z] of gate.arch) finite(buildBulkheadTile({ x, z }, ctx));
  assert.ok(meshes > synth.length);
});

test('The Spillway art builds every tile: crossings, ends, hubs, diagonals and footings', () => {
  const g = liveGame(3);
  const ctx = bulkheadContext(g, (x, z) => g.map.groundY(x, z));
  let n = 0;
  for (const k of ctx.wall) {
    const tile = buildBulkheadTile({ x: k % ctx.N, z: (k / ctx.N) | 0 }, ctx);
    tile.traverse((o) => { if (o.isMesh) { n++; for (const v of o.geometry.getAttribute('position').array) assert.ok(Number.isFinite(v)); } });
  }
  assert.ok(n > ctx.wall.size);
  // The bridge gate tile carries its piers; a shut door shows its curtain.
  const bridge = byName(g, 'Bridge Gate');
  const t = buildBulkheadTile({ x: bridge.gate[0], z: bridge.gate[1] }, ctx);
  assert.ok(t.userData.anim && t.userData.gateOpen === false);
  setCastleGate(g, 0, bridge.id, true);
  assert.equal(buildBulkheadTile({ x: bridge.gate[0], z: bridge.gate[1] }, ctx).userData.gateOpen, true);
});
