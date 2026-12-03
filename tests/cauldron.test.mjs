// The Cauldron — the survival hold. The plan, the prebuilt opening, and the
// lobby/reward rules that let a custom survival map exist outside the campaign.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CAULDRON_ID, levelById } from '../src/config.js';
import { CITY_PLANS, generatePlots, rampartReach } from '../src/plots.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { rampartLayer, rampartStep, deckSegment, rampartY, RAMPART_RANGE } from '../src/rampart.js';
import { setCastleGate, ownedGate, reinforceDoor } from '../src/castle-gates.js';
import { WALL_KITS, WAVE_TYPES, levelKit, waveTypeAt, waveElapsed } from '../src/wall-kit.js';
import { CUSTOM_LEVELS, LEVELS } from '../src/config.js';
import { levelById as lv } from '../src/config.js';
import { customMapCatalog } from '../src/custom-map-catalog.js';
import { publicRoomMapAllowed, roomSetupFromRow } from '../src/lobby-reliability.js';
import { lobbySeatLimit } from '../src/lobby-computers.js';
import { MATCH_REPORT_VERSION, validateMatchReport } from '../src/match-rewards.js';

const level = levelById(CAULDRON_ID);
const MAP_SIZE = level.size;

function buildMap() {
  return new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
}

// The site nearest the middle of the map: the hold stands there.
function centralSite(map) {
  return map.sites.map((s, idx) => ({ s, idx, d: Math.hypot(s.x - MAP_SIZE / 2, s.z - MAP_SIZE / 2) }))
    .sort((a, b) => a.d - b.d)[0];
}

// Walk from the Keep outward over walkable ground, treating every wall tile
// that is not a gate or its arch as solid, and every other building plot as
// solid too. Whatever a nest can reach from there, a surge can march along.
function floodFromKeep(map, plots) {
  const N = map.size;
  const hq = plots.find((p) => p.kind === 'hq');
  const blocked = new Set();
  for (const p of plots) {
    if (p.kind === 'wall') {
      const arch = new Set((p.arch || (p.gate ? [p.gate] : [])).map(([ax, az]) => `${ax},${az}`));
      for (const [x, z] of p.tiles) if (!arch.has(`${x},${z}`)) blocked.add(z * N + x);
    } else if (p.size && p.kind !== 'hq') {
      for (let dz = 0; dz < p.size; dz++) for (let dx = 0; dx < p.size; dx++) blocked.add((p.z + dz) * N + p.x + dx);
    }
  }
  const seen = new Uint8Array(N * N);
  seen[hq.z * N + hq.x] = 1;
  const q = [[hq.x, hq.z]];
  while (q.length) {
    const [x, z] = q.pop();
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
      const k = nz * N + nx;
      if (seen[k] || blocked.has(k) || !map.isWalkable(nx, nz)) continue;
      seen[k] = 1;
      q.push([nx, nz]);
    }
  }
  return seen;
}

function near(seen, x, z) {
  const N = MAP_SIZE;
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const ax = x + dx, az = z + dz;
    if (ax >= 0 && az >= 0 && ax < N && az < N && seen[az * N + ax]) return true;
  }
  return false;
}

test('The Cauldron is a survival-only custom level on the Cauldron plan, outside the campaign ladder', () => {
  assert.equal(level.name, 'The Cauldron');
  assert.equal(level.theme.city, 'cauldron');
  assert.equal(level.nests, 4);
  assert.equal(level.cauldron, true);
  assert.equal(level.survivalOnly, true);
  assert.equal(level.localOnly, false);
  assert.ok(CITY_PLANS.cauldron, 'the plan exists');
  // The plan picker never hands out the survival hold to a city that did not
  // ask for it by name.
  for (let seed = 0; seed < 24; seed++) {
    const m = new TerrainField(seed, { ...levelById(1).theme, city: undefined }, { size: 64, nests: 1 });
    const plots = generatePlots(m, m.sites[0], { levelId: 1, siteIdx: 0, mode: 'campaign' });
    assert.notEqual(plots.find((p) => p.kind === 'hq').plan.key, 'cauldron', `seed ${seed}`);
  }
});

test('The plan: a square hold, a gate on every side, a ward that opens east and west', () => {
  const map = buildMap();
  const { s: site, idx } = centralSite(map);
  assert.ok(rampartReach(map, site, { levelId: level.id }) > 0);
  const plots = generatePlots(map, site, { levelId: level.id, siteIdx: idx, mode: 'survival' });
  const walls = plots.filter((p) => p.kind === 'wall');
  const rampart = walls.filter((p) => p.role === 'rampart');
  const ward = walls.filter((p) => p.role === 'inner');
  assert.equal(rampart.filter((p) => p.gate).length, 4, 'four outer gates');
  assert.equal(ward.filter((p) => p.gate).length, 2, 'two ward gates');
  const hq = plots.find((p) => p.kind === 'hq');
  const angleOf = (g) => Math.atan2(g[1] + 0.5 - hq.cz, g[0] + 0.5 - hq.cx);
  // Outer gates on the four compass axes; ward gates east and west only.
  const axis = (a) => Math.min(...[0, Math.PI / 2, Math.PI, -Math.PI / 2, -Math.PI].map((t) => Math.abs(a - t)));
  for (const g of rampart.filter((p) => p.gate)) assert.ok(axis(angleOf(g.gate)) < 0.1, 'outer gate on an axis');
  for (const g of ward.filter((p) => p.gate)) assert.ok(Math.abs(Math.sin(angleOf(g.gate))) < 0.1, 'ward gate east or west');
  const towers = plots.filter((p) => p.kind === 'tower');
  assert.equal(towers.filter((p) => p.bastion).length, 4, 'a bastion tower in every cut corner');
  assert.equal(towers.filter((p) => p.innerGate).length, 4, 'two towers outside each ward gate');
  const R = CITY_PLANS.cauldron.inner.radius;
  const inside = (p) => Math.max(Math.abs(p.cx - hq.cx), Math.abs(p.cz - hq.cz)) < R;
  assert.ok(plots.filter((p) => p.kind === 'house' && inside(p)).length >= 6, 'houses behind the inner wall');
  assert.ok(plots.filter((p) => p.kind === 'mill' && inside(p)).length >= 2, 'mills behind the inner wall');
  assert.ok(plots.filter((p) => p.kind === 'farm' && !inside(p)).length >= 2, 'farms in the yard');
  const seen = floodFromKeep(map, plots);
  for (const [nx, nz] of map.nestSpots) assert.ok(near(seen, nx, nz), `nest at ${nx},${nz} reaches the Keep`);
});

test('The hold opens standing, the purse is the opening gold, and the first surge waits', () => {
  const map = buildMap();
  const g = new Game(map, 'normal', 'scott', null, level.id, 'survival', { rngSeed: 7 });
  assert.equal(g.mode, 'survival');
  assert.equal(g.phase, 'live');
  assert.ok(g.hq && g.hq.alive, 'the Keep is up');
  const wallTiles = g.plots.filter((p) => p.kind === 'wall').reduce((n, p) => n + p.tiles.length, 0);
  const wallBuildings = g.buildings.filter((b) => b.kind === 'wall' && b.alive).length;
  assert.equal(wallBuildings, wallTiles, 'both rings stand whole');
  const builtTowers = g.plots.filter((p) => p.kind === 'tower' && p.tier >= 1);
  assert.equal(builtTowers.length, 8, 'the bastion and ward towers are up');
  assert.ok(builtTowers.every((p) => p.bastion || p.innerGate));
  const gateTowers = g.plots.filter((p) => p.kind === 'tower' && p.tier === 0);
  assert.equal(gateTowers.length, 12, 'the twelve gate towers are stakes to raise');
  assert.ok(g.plots.some((p) => p.kind === 'camp_militia' && p.tier >= 1), 'a militia camp stands');
  assert.equal(g.stats.built, 0, 'nothing counts as player-built');
  assert.equal(g.gold, level.economy.startGold, 'the purse is the tuned opening gold');
  assert.equal(g.stance, 'defend');
  assert.ok(g.nests.every((n, i) => n.musterT >= 45 + i * 10), 'no hive musters before the players are inside');
  // The Keep is the same one the plan drew.
  const { s: site } = centralSite(map);
  assert.ok(Math.hypot(g.hq.cx - site.x, g.hq.cz - site.z) < 3);
});

test('Four heroes share the hold; the run is deterministic and survives a snapshot round trip', () => {
  const map = buildMap();
  const heroes = ['scott', 'alexander', 'danny', 'turtle'];
  const g = new Game(map, 'normal', heroes, null, level.id, 'survival', { rngSeed: 11 });
  assert.equal(g.heroes.length, heroes.length);
  assert.ok(g.heroes.every((h) => !h.dead));
  const dt = 1 / 30;
  for (let i = 0; i < 30 * 90; i++) g.update(dt);
  assert.ok(g.zombies.length > 0, 'the first surge has arrived');
  assert.equal(g.over, false, 'the hold stands after ninety seconds');
  const g2 = new Game(buildMap(), 'normal', heroes, null, level.id, 'survival', { rngSeed: 11 });
  for (let i = 0; i < 30 * 90; i++) g2.update(dt);
  assert.deepEqual(g2.snapshot(), g.snapshot(), 'same seed, same run');
  const g3 = new Game(map, 'normal', heroes[0], JSON.parse(JSON.stringify(g.snapshot())), level.id, 'survival', { rngSeed: 11 });
  assert.equal(g3.plots.length, g.plots.length);
  assert.equal(g3.buildings.length, g.buildings.length);
  assert.equal(g3.zombies.length, g.zombies.length);
  // Tower target memory is not part of a snapshot (true of every level), so
  // the two runs drift in detail once the walls are fighting. What must hold
  // is the shape of the hold and the state of the Keep.
  for (let i = 0; i < 30 * 20; i++) { g.update(dt); g3.update(dt); }
  assert.equal(g3.over, g.over);
  // Wall-chewer waves make that drift visible in the wall count; the hold's
  // shape (plots, tiers, door state) is what a restore must carry exactly.
  assert.deepEqual(g3.plots.map((p) => [p.id, p.tier, !!p.gateOpen]), g.plots.map((p) => [p.id, p.tier, !!p.gateOpen]));
  assert.ok(g3.zombies.length > 0 && g3.heroes.every((h) => Number.isFinite(h.hp)), 'the restored hold keeps fighting');
});

test('Lobby, catalog and reward rules admit the Cauldron as a survival map only', () => {
  const entry = customMapCatalog().find((m) => m.level === CAULDRON_ID);
  assert.ok(entry, 'listed in the catalog');
  assert.equal(entry.mode, 'survival');
  assert.equal(entry.supportsHosting, true);
  assert.equal(lobbySeatLimit(CAULDRON_ID, 'survival'), 4);
  assert.equal(publicRoomMapAllowed(CAULDRON_ID, 'survival', true), true);
  assert.equal(publicRoomMapAllowed(CAULDRON_ID, 'campaign', true), false, 'never a campaign room');
  assert.equal(publicRoomMapAllowed(CAULDRON_ID, 'survival', false), false, 'only as a custom room');
  assert.equal(roomSetupFromRow({ metadata: { level: CAULDRON_ID, mode: 'survival' } }).level, CAULDRON_ID);
  const report = (over) => ({
    version: MATCH_REPORT_VERSION, mode: 'survival', levelId: CAULDRON_ID, difficulty: 'normal', won: false,
    durationSeconds: 600, threatLevel: 7, kills: 200, coins: 100, nests: 0, nodes: 0, built: 10, lost: 0,
    bestHeld: 0, heroDeaths: 0, bossKillT: null, hqTier: 1, standingBuildings: 10, pack: [], hero: 'scott', ...over,
  });
  const fresh = validateMatchReport(report({}), { campaignCleared: 0, lootTable: null });
  assert.notEqual(fresh.error, 'level_locked', 'a new account may report the Cauldron');
  assert.notEqual(fresh.error, 'invalid_level');
  const campaign = validateMatchReport(report({ mode: 'campaign' }), { campaignCleared: 0, lootTable: null });
  assert.equal(campaign.error, 'invalid_level', 'no campaign report on the survival hold');
});

// ---- the rampart walk --------------------------------------------------------

// Breadth-first over the climber step rule from one tile; returns the path
// (tile keys) to a goal tile, or null.
function climbPath(g, from, to) {
  const L = rampartLayer(g), N = L.N;
  const prev = new Map([[from, -1]]), q = [from];
  for (let i = 0; i < q.length; i++) {
    const c = q[i];
    if (c === to) break;
    for (const d of [1, -1, N, -N]) {
      const n = c + d;
      if (prev.has(n) || !rampartStep(g, L, c, n)) continue;
      prev.set(n, c); q.push(n);
    }
  }
  if (!prev.has(to)) return null;
  const path = [];
  for (let k = to; k !== -1; k = prev.get(k)) path.unshift(k);
  return path;
}

function liveGame(seed = 5, heroes = 'scott') {
  return new Game(buildMap(), 'normal', heroes, null, level.id, 'survival', { rngSeed: seed });
}

test('Every wall section is its own walk with a ramp; ramps join the courtyard to the deck', () => {
  const g = liveGame();
  const L = rampartLayer(g);
  assert.ok(L, 'the Cauldron has a rampart walk');
  const segs = g.plots.find((p) => p.kind === 'hq').rampart.segments;
  assert.equal(segs.length, 6, 'four outer sections and two ward sections');
  const keep = (Math.round(g.hq.cz) + 4) * L.N + Math.round(g.hq.cx);
  for (const s of segs) {
    assert.ok(s.ramps.length >= 1, `section ${s.id} has a ramp`);
    for (const [x, z, dx, dz] of s.ramps) {
      const foot = (z - 2 * dz) * L.N + (x - 2 * dx), deck = z * L.N + x;
      assert.equal(L.seg[deck], s.id);
      assert.ok(climbPath(g, foot, deck), 'the ramp climbs onto its own section');
    }
    // And from the courtyard by the Keep a climber reaches every section.
    const [x, z] = s.tiles[s.tiles.length >> 1];
    if (s.ramps.length && g.map.isWalkable(Math.round(g.hq.cx), Math.round(g.hq.cz) + 4)) {
      assert.ok(climbPath(g, keep, z * L.N + x), `section ${s.id} reachable from the Keep`);
    }
  }
});

test('No rampart path crosses a gate: section to section runs through the courtyard', () => {
  const g = liveGame();
  const L = rampartLayer(g), N = L.N;
  const segs = g.plots.find((p) => p.kind === 'hq').rampart.segments;
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const a = segs[i].tiles[0], b = segs[j].tiles[0];
    const path = climbPath(g, a[1] * N + a[0], b[1] * N + b[0]);
    assert.ok(path, `section ${i} to ${j} has a route`);
    // The route has to come down: some step of it is ground (no section).
    assert.ok(path.some((k) => L.seg[k] < 0), `section ${i} to ${j} goes down to the ground`);
    // And the deck never steps directly from one section onto another.
    for (let s = 1; s < path.length; s++) {
      const p0 = L.seg[path[s - 1]], p1 = L.seg[path[s]];
      assert.ok(!(p0 >= 0 && p1 >= 0 && p0 !== p1), 'no deck step across a gate');
    }
  }
  // Gate tiles themselves are never deck.
  for (const p of g.plots.filter((q) => q.kind === 'wall' && q.arch)) {
    for (const [x, z] of p.arch) assert.equal(L.seg[z * N + x], -1);
  }
});

test('Bugs never path onto the walk; a hero climbs it, stands high and reaches further', () => {
  const g = liveGame(9);
  const L = rampartLayer(g), N = L.N;
  // The horde flow treats every standing deck tile as wall.
  g._recomputeFlow?.();
  const deckTiles = g.plots.find((p) => p.kind === 'hq').rampart.segments.flatMap((s) => s.tiles);
  for (const [x, z] of deckTiles) assert.notEqual(g.occ[z * N + x], 0, 'deck sits on a solid wall tile');
  for (let i = 0; i < 30 * 30; i++) g.update(1 / 30);
  for (const zb of g.zombies) assert.ok(deckSegment(g, zb) < 0, 'no bug on the walk');
  // Order the hero up a ramp onto the deck.
  const h = g.heroes[0];
  const [x, z, dx, dz] = g.plots.find((p) => p.kind === 'hq').rampart.segments[0].ramps[0];
  const ground = h.weapon || h.def;
  const before = g.heroRange(h);
  h.x = x + 0.5 - 3 * dx; h.z = z + 0.5 - 3 * dz;
  for (let i = 0; i < 30 * 6 && deckSegment(g, h) < 0; i++) g._moveActor(h, dx, dz, 4, 1 / 30, x + 0.5, z + 0.5);
  assert.equal(deckSegment(g, h), 0, 'the hero is up on the walk');
  assert.ok(rampartY(g, h) > 2, 'and stands at deck height');
  assert.ok(Math.abs(g.heroRange(h) - before - RAMPART_RANGE) < 1e-9, 'height adds reach');
  void ground;
  // Walking straight off the wall face is not allowed; it is a drop.
  const sx = h.x, sz = h.z;
  for (let i = 0; i < 60; i++) g._moveActor(h, -dz || dx, -dx || dz, 4, 1 / 30);
  assert.ok(deckSegment(g, h) === 0 || rampartY(g, h) > 0, 'still on the walk or its ramp');
  void sx; void sz;
});

test('Blast doors: shut blocks everyone, open lets everyone through, state survives a snapshot', () => {
  const g = liveGame(3);
  const outer = g.plots.filter((p) => p.kind === 'wall' && p.gate && p.role === 'rampart');
  const ward = g.plots.filter((p) => p.kind === 'wall' && p.gate && p.role === 'inner');
  assert.ok(outer.every((p) => ownedGate(g, p) && p.gateOpen === false), 'outer gates start shut');
  assert.ok(ward.every((p) => p.gateOpen === true), 'ward gates start open');
  const N = g.map.size, gate = outer[0];
  const archK = gate.arch.map(([x, z]) => z * N + x);
  assert.ok(archK.every((k) => g.occ[k] !== 0 && !g.gateIds.has(g.occ[k])), 'shut: the arch is solid to all');
  assert.equal(setCastleGate(g, 0, gate.id, true), true);
  assert.ok(archK.every((k) => g.occ[k] === 0), 'open: the arch is clear for all');
  const snap = JSON.parse(JSON.stringify(g.snapshot()));
  const g2 = new Game(buildMap(), 'normal', 'scott', snap, level.id, 'survival', { rngSeed: 3 });
  assert.equal(g2.plots.find((p) => p.id === gate.id).gateOpen, true, 'open survives restore');
  assert.ok(archK.every((k) => g2.occ[k] === 0));
  assert.equal(setCastleGate(g2, 0, gate.id, false), true);
  assert.ok(archK.every((k) => g2.occ[k] !== 0), 'and shuts again');
  // Same seed, same run with the walk in play.
  const a = liveGame(21);
  for (let i = 0; i < 30 * 60; i++) a.update(1 / 30);
  const sa = a.snapshot();
  const b = liveGame(21);
  for (let i = 0; i < 30 * 60; i++) b.update(1 / 30);
  assert.deepEqual(b.snapshot(), sa, 'same seed, same run');
});

test('Levels that do not name a kit get its frame, with their own gate rules', () => {
  const stock = lv(2);
  const frame = levelKit(stock, 'campaign');
  assert.ok(frame?.frame && frame.rampart, 'the campaign gets the kit walls and walk');
  assert.equal(frame.doors, null);
  assert.equal(frame.survival, null);
  assert.equal(levelKit(stock, 'survival').frame, true, 'survival on a stock level keeps its own economy and waves');
  assert.equal(levelKit({ ...stock, wallKit: false }, 'campaign'), null, 'wallKit: false opts out');
  const m = new TerrainField(stock.seed, stock.theme, { size: stock.size, nests: stock.nests });
  const g = new Game(m, 'normal', 'scott', null, 2, 'survival', { rngSeed: 2 });
  assert.ok(g.plots.filter((p) => p.kind === 'wall' && p.gate).every((p) => !ownedGate(g, p)), 'no player doors');
  assert.ok(!g.waveClock() || !g.waveClock().typed, 'no typed waves');
  assert.ok(g.economy.income > 0 || g.incomeRate >= 0, 'passive economy untouched');
});

test('Every catalog map and level plans a working kit: walk, ramps and a horde route to the Keep', () => {
  const entries = customMapCatalog({ includeLocal: true });
  assert.ok(entries.length >= LEVELS.length);
  for (const e of entries) {
    const l = lv(e.level);
    if (l.wallKit === false) continue;
    assert.ok(levelKit(l, e.mode), `${e.name} (${e.mode}) gets the kit`);
  }
  for (const l of LEVELS) {
    const m = new TerrainField(l.seed, l.theme, { size: l.size, nests: l.nests });
    const g = new Game(m, 'normal', 'scott', null, l.id, 'campaign', { rngSeed: 7 });
    if (g.phase === 'found') g.foundCity(0, 0);
    for (const p of g.plots) if (p.kind === 'wall') g._construct(p, true);
    for (let i = 0; i < 30 * 3; i++) g.update(1 / 30);
    const L = rampartLayer(g);
    assert.ok(L, `${l.name}: a rampart walk`);
    const N = g.map.size;
    for (const r of L.ramps) {
      assert.ok(g.map.isWalkable(r.r1K % N, (r.r1K / N) | 0) && g.map.isWalkable(r.r2K % N, (r.r2K / N) | 0), `${l.name}: ramp tiles are ground`);
    }
    for (const n of g.nests.filter((n) => n.alive && !n.offMap)) {
      assert.ok(Number.isFinite(g.flow.distAt(n.x | 0, n.z | 0)), `${l.name}: hive ${n.id} reaches the Keep`);
    }
  }
});

test('A ramp with no wall under its deck is plain ground: it never fences a walker in', () => {
  const g = liveGame(6);
  const L = rampartLayer(g), N = L.N;
  const r = L.ramps[0];
  const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => r.r1K + dz * N + dx)
    .find((k) => k !== r.r2K && k !== r.deckK && g.occ[k] === 0 && g.map.isWalkable(k % N, (k / N) | 0));
  assert.ok(side != null);
  assert.equal(rampartStep(g, L, r.r1K, side), false, 'a standing ramp only leads to its foot');
  const wall = g.buildings.find((b) => b.alive && b.kind === 'wall' && b.z * N + b.x === r.deckK);
  g._destroyBuilding(wall, true);
  assert.equal(rampartStep(g, L, r.r1K, side), true, 'with the wall down the ramp is open ground');
  assert.equal(rampartStep(g, L, side, r.r1K), true);
});

// ---- the wall kit, the kill economy, waves, breaches -----------------------

test('The wall kit is level data: more than one level uses it, scoped by mode', () => {
  const users = [...LEVELS, ...CUSTOM_LEVELS].filter((l) => l.wallKit);
  assert.ok(users.length >= 2, `kit levels: ${users.map((l) => l.name).join(', ')}`);
  for (const l of users) assert.ok(WALL_KITS[l.wallKit], `${l.name} names a real kit`);
  assert.equal(levelKit(level, 'survival').key, 'bulkhead');
  const second = users.find((l) => l.id !== CAULDRON_ID);
  for (const mode of second.wallKitModes || ['survival']) {
    const m = new TerrainField(second.seed, second.theme, { size: second.size, nests: second.nests });
    const g = new Game(m, 'normal', 'scott', null, second.id, mode, { rngSeed: 4 });
    if (g.phase === 'found') { // found the city on the first site, as a player would
      const site = g.map.sites[0];
      g.heroes[0].x = site.x; g.heroes[0].z = site.z + 2;
      g.foundCity(0, 0);
      for (const p of g.plots) if (p.kind === 'wall') g._construct(p, true);
    }
    const L = rampartLayer(g);
    assert.ok(L, `${second.name} (${mode}) gets a rampart walk`);
    const segs = g.plots.find((p) => p.kind === 'hq').rampart.segments;
    assert.ok(segs.length >= 2 && segs.every((s) => s.ramps.length >= 1), 'every section has a ramp');
    assert.ok(g.plots.filter((p) => p.kind === 'wall' && p.gate).every((p) => ownedGate(g, p)), 'every gate is a door');
  }
  if (second.wallKitModes) {
    const m = new TerrainField(second.seed, second.theme, { size: second.size, nests: second.nests });
    const off = ['campaign', 'survival', 'endless'].find((mode) => !second.wallKitModes.includes(mode));
    const g = new Game(m, 'normal', 'scott', null, second.id, off, { rngSeed: 4 });
    assert.ok(levelKit(second, off).frame, `${second.name} takes only the kit frame in ${off}`);
    assert.ok(g.plots.filter((p) => p.kind === 'wall' && p.gate).every((p) => !ownedGate(g, p)), 'and keeps its own gates');
  }
});

test('Kill-only gold: no passive income on the kit survival map, kills pay more', () => {
  const g = liveGame(6);
  assert.equal(g.economy.income, 0);
  // Ninety idle seconds before anything dies: the purse never grows.
  const start = g.gold;
  for (let i = 0; i < 30 * 40; i++) g.update(1 / 30);
  assert.ok(g.gold <= start, 'no passive income');
  // A kill drops a coin worth the kit's multiple of a normal kill.
  const n = g.coins.length;
  const zb = g._spawnZombie('walker', g.hq.cx + 22, g.hq.cz, true, true);
  g.damageZombie(zb, 1e6, zb.x, zb.z, null, null, true);
  for (let i = 0; i < 3; i++) g.update(1 / 30);
  const dropped = g.coins.slice(n).reduce((v, c) => v + c.v, 0);
  assert.ok(dropped >= Math.round(1 * WALL_KITS.bulkhead.survival.killGold), `a kill pays (${dropped})`);
});

test('Spending on the walls: raise a stake, reinforce a door, rebuild a breach', () => {
  const g = liveGame(8);
  g.gold = 1000;
  // A blast door upgrade costs gold and raises every arch tile's HP.
  const gate = g.plots.find((p) => p.kind === 'wall' && p.gate && p.role === 'rampart');
  const arch = () => g.buildings.filter((b) => b.plotId === gate.id && b.gate);
  const hp0 = arch()[0].maxHp, gold0 = g.gold;
  assert.equal(reinforceDoor(g, 0, gate.id), true);
  assert.equal(gate.doorTier, 1);
  assert.equal(g.gold, gold0 - WALL_KITS.bulkhead.doors.tiers[1].cost);
  assert.ok(arch()[0].maxHp > hp0 * 1.7);
  // Door tier is in the snapshot.
  const g2 = new Game(buildMap(), 'normal', 'scott', JSON.parse(JSON.stringify(g.snapshot())), level.id, 'survival', { rngSeed: 8 });
  assert.equal(g2.plots.find((p) => p.id === gate.id).doorTier, 1);
  assert.equal(g2.buildings.find((b) => b.plotId === gate.id && b.gate).maxHp, arch()[0].maxHp);
  // No gold, no upgrade.
  g.gold = 0;
  assert.equal(reinforceDoor(g, 0, gate.id), false);
  // A tier-0 gate tower stake is raised through the normal build command.
  g.gold = 1000;
  const stake = g.plots.find((p) => p.kind === 'tower' && p.tier === 0);
  const before = g.gold;
  g.heroes[0].x = stake.cx; g.heroes[0].z = stake.cz + 1.5;
  g.exec({ t: 'raise', p: 0, id: stake.id });
  for (let i = 0; i < 30 * 30 && stake.tier === 0; i++) g.update(1 / 30);
  assert.ok(stake.tier >= 1 || stake.work, 'the stake is going up');
  assert.ok(g.gold < before, 'and it cost gold');
});

test('A breach: rubble cuts the walk, a hero on it drops, a rebuild restores it', () => {
  const g = liveGame(12);
  const L = rampartLayer(g), N = L.N;
  const seg = g.plots.find((p) => p.kind === 'hq').rampart.segments[0];
  const [x, z] = seg.tiles[seg.tiles.length >> 1];
  const h = g.heroes[0];
  h.x = x + 0.5; h.z = z + 0.5;
  assert.equal(deckSegment(g, h), seg.id);
  const b = g.buildings.find((o) => o.kind === 'wall' && o.x === x && o.z === z);
  g._destroyBuilding(b, true);
  const plot = g.plots.find((p) => p.id === b.plotId);
  assert.equal(plot.ruined, true, 'the section is a ruin');
  assert.equal(g.occ[z * N + x], 0, 'rubble is open ground for the horde');
  assert.equal(deckSegment(g, h), -1, 'the hero is no longer on the walk');
  assert.equal(rampartY(g, h), 0, 'and has dropped to the yard');
  // The walk is cut: the two halves of the section no longer join on the deck.
  const a0 = seg.tiles[0], a1 = seg.tiles[seg.tiles.length - 1];
  const path = climbPath(g, a0[1] * N + a0[0], a1[1] * N + a1[0]);
  assert.ok(!path || path.some((k) => L.seg[k] < 0 || deckSegment(g, { x: k % N + 0.5, z: ((k / N) | 0) + 0.5 }) < 0), 'no deck route through the rubble');
  // Snapshot carries the ruin.
  const g2 = new Game(buildMap(), 'normal', 'scott', JSON.parse(JSON.stringify(g.snapshot())), level.id, 'survival', { rngSeed: 12 });
  assert.equal(g2.plots.find((p) => p.id === plot.id).ruined, true);
  // Rebuild for gold restores the tile and the deck over it.
  g.gold = 2000;
  h.x = plot.cx; h.z = plot.cz;
  const goldBefore = g.gold;
  g.exec({ t: 'raise', p: 0, id: plot.id });
  for (let i = 0; i < 30 * 60 && plot.ruined; i++) g.update(1 / 30);
  assert.equal(plot.ruined, false, 'the rebuild finishes');
  assert.ok(g.gold < goldBefore, 'and costs gold');
  assert.notEqual(g.occ[z * N + x], 0, 'the wall stands again');
  h.x = x + 0.5; h.z = z + 0.5;
  assert.equal(deckSegment(g, h), seg.id, 'and the walk runs over it');
});

test('Blast doors take hits and break; a broken door is an open breach', () => {
  const g = liveGame(14);
  const gate = g.plots.find((p) => p.kind === 'wall' && p.gate && p.role === 'rampart');
  const N = g.map.size;
  const arch = g.buildings.filter((b) => b.plotId === gate.id && b.gate);
  assert.ok(arch.every((b) => g.occ[b.z * N + b.x] === b.id), 'shut door blocks');
  for (const b of arch) g._destroyBuilding(b, true);
  assert.ok(arch.every((b) => g.occ[b.z * N + b.x] === 0), 'broken door lets everyone through');
  assert.equal(gate.ruined, true);
});

test('Kit waves are shared windows: one number and type for every hive, a clock to the next, a boss each fifth', () => {
  const period = WALL_KITS.bulkhead.wavePeriod;
  const g = liveGame(16);
  const c0 = g.waveClock();
  assert.ok(c0.typed);
  assert.equal(c0.number, 1);
  assert.equal(c0.current, 0);
  assert.ok(Math.abs(c0.seconds - (period - waveElapsed(g) % period)) < 1e-6);
  assert.ok(Object.values(WAVE_TYPES).includes(c0.type));
  for (let i = 0; i < 30; i++) g.update(1 / 30);
  assert.ok(Math.abs(g.waveClock().seconds - (c0.seconds - 1)) < 0.05, 'it ticks with the sim');
  // Record every hive muster through two full windows.
  const run = (game) => {
    const seen = [];
    const muster = game._hiveMuster.bind(game);
    game._hiveMuster = (nest, mult, first, roster) => { seen.push({ nest: nest.id, wave: game.waveNo, t: +game.time.toFixed(3) }); return muster(nest, mult, first, roster); };
    while (game.time < 3 * period + 1 && !game.over) game.update(1 / 30);
    return seen;
  };
  const seen = run(g);
  assert.equal(g.waveNo, 3, 'three windows, three waves');
  for (const w of [1, 2]) {
    const inWave = seen.filter((m) => m.wave === w);
    assert.ok(new Set(inWave.map((m) => m.nest)).size >= 2, `several hives muster in wave ${w}`);
    assert.ok(inWave.every((m) => Math.floor(waveElapsed({ time: m.t, foundedAt: g.foundedAt }) / period + 1e-9) === w), 'a muster carries the window it falls in');
  }
  assert.ok(Math.max(...seen.map((m) => m.wave)) <= 3, 'musters never run the number away');
  const c = g.waveClock();
  assert.equal(c.current, 3);
  assert.equal(c.number, 4);
  assert.equal(c.currentType, waveTypeAt(g, 3));
  assert.equal(c.type, waveTypeAt(g, 4));
  assert.ok(Math.abs(c.seconds - (period - waveElapsed(g) % period)) < 1e-6);
  // Same seed, same musters and waves.
  assert.deepEqual(run(liveGame(16)), seen);
  // Every kit wave type is in the cycle.
  const types = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => waveTypeAt(g, n).key);
  for (const k of ['swarm', 'spitter', 'chewer']) assert.ok(types.includes(k), `${k} waves come`);
  // The wave state survives a snapshot.
  const g2 = new Game(buildMap(), 'normal', 'scott', JSON.parse(JSON.stringify(g.snapshot())), level.id, 'survival', { rngSeed: 16 });
  assert.equal(g2.waveNo, g.waveNo);
  assert.deepEqual(g2.waveClock(), g.waveClock());
  // Waves 4 and 5: a boss walks on the fifth shared wave, not the fourth.
  const bosses = [];
  const boss = g._spawnBoss.bind(g);
  g._spawnBoss = (...a) => { bosses.push(g.waveNo); return boss(...a); };
  g.boss = null; g.time = (g.foundedAt ?? 0) + 4 * period + 0.01; g._updateKitWaves();
  assert.equal(g.waveNo, 4); assert.deepEqual(bosses, []);
  assert.ok(g.waveClock().boss, 'the clock warns that the boss wave is next');
  g.boss = null; g.time = (g.foundedAt ?? 0) + 5 * period + 0.01; g._updateKitWaves();
  assert.equal(g.waveNo, 5); assert.deepEqual(bosses, [5]);
  // A non-kit level has an untyped clock.
  const stock = lv(1);
  const m = new TerrainField(stock.seed, stock.theme, { size: stock.size, nests: stock.nests });
  const s = new Game(m, 'normal', 'scott', null, 1, 'campaign', { rngSeed: 2 });
  assert.ok(!s.waveClock() || !s.waveClock().typed);
});

test('An open door funnels the horde; with every door shut it goes at the wall', () => {
  const g = liveGame(11);
  const N = g.map.size;
  const outer = g.plots.filter((p) => p.kind === 'wall' && p.gate && p.role === 'rampart');
  const onArch = (p, x, z) => p.arch.some(([ax, az]) => ax === x && az === z);
  // Follow the horde field down from every hive; note the first solid tile
  // met and any outer door passed through.
  const trace = () => {
    g.update(1 / 30);
    return g.nests.map((n) => {
      let x = n.x | 0, z = n.z | 0, first = null;
      const through = new Set();
      for (let i = 0; i < 800; i++) {
        const o = g.occ[z * N + x];
        if (o && first == null) first = g.buildings.find((b) => b.id === o) || null;
        for (const p of outer) if (onArch(p, x, z)) through.add(p.id);
        const d = g.flow.dirAt(x, z);
        if (!d) break;
        x = Math.round(x + d[0]) | 0; z = Math.round(z + d[1]) | 0;
      }
      return { through: [...through], first };
    });
  };
  assert.ok(outer.every((p) => p.gateOpen === false));
  const shut = trace();
  for (const t of shut) {
    assert.deepEqual(t.through, [], 'no way through a shut door');
    assert.ok(t.first && (t.first.kind === 'wall'), 'every column runs into the wall or a door');
  }
  const south = outer.slice().sort((a, b) => b.gate[1] - a.gate[1])[0];
  assert.equal(setCastleGate(g, 0, south.id, true), true);
  const open = trace();
  for (const t of open) assert.deepEqual(t.through, [south.id], 'every hive pours through the one open door');
  // Shut it again and the field goes back to the wall.
  assert.equal(setCastleGate(g, 0, south.id, false), true);
  assert.deepEqual(trace().map((t) => t.through), shut.map((t) => t.through));
});
