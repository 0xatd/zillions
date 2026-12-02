// The Cauldron — the survival hold. The plan, the prebuilt opening, and the
// lobby/reward rules that let a custom survival map exist outside the campaign.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CAULDRON_ID, levelById } from '../src/config.js';
import { CITY_PLANS, generatePlots, rampartReach } from '../src/plots.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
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

test('The plan: four corner gates, a ward turned half a ring from them, towers on every lobe', () => {
  const map = buildMap();
  const { s: site, idx } = centralSite(map);
  assert.ok(rampartReach(map, site, { levelId: level.id }) > 0);
  const plots = generatePlots(map, site, { levelId: level.id, siteIdx: idx, mode: 'survival' });
  const walls = plots.filter((p) => p.kind === 'wall');
  const rampart = walls.filter((p) => p.role === 'rampart');
  const ward = walls.filter((p) => p.role === 'inner');
  assert.equal(rampart.filter((p) => p.gate).length, 4, 'four outer gates');
  assert.equal(ward.filter((p) => p.gate).length, 2, 'two ward gates');
  // Outer gates sit on the diagonals of the plan frame, ward gates on the axes:
  // the angle from any outer gate to the nearest ward gate is a quarter turn.
  const cx = plots.find((p) => p.kind === 'hq').cx, cz = plots.find((p) => p.kind === 'hq').cz;
  const angleOf = (g) => Math.atan2(g[1] + 0.5 - cz, g[0] + 0.5 - cx);
  const wardAngles = ward.filter((p) => p.gate).map((p) => angleOf(p.gate));
  for (const g of rampart.filter((p) => p.gate)) {
    const a = angleOf(g.gate);
    const nearest = Math.min(...wardAngles.map((w) => Math.abs(Math.atan2(Math.sin(w - a), Math.cos(w - a)))));
    assert.ok(nearest > 0.6 && nearest < 1.0, `outer gate at ${a.toFixed(2)} is a quarter turn (${nearest.toFixed(2)}) from the nearest ward gate`);
  }
  const towers = plots.filter((p) => p.kind === 'tower');
  assert.equal(towers.filter((p) => p.bastion).length, 4, 'a bastion tower on every lobe');
  assert.equal(towers.filter((p) => p.innerGate).length, 4, 'two towers outside each ward gate');
  // The town lives inside the ward; the farms are out in the yard.
  const R = CITY_PLANS.cauldron.inner.radius;
  const inside = (p) => Math.hypot(p.cx - cx, p.cz - cz) < R;
  assert.ok(plots.filter((p) => p.kind === 'house' && inside(p)).length >= 6, 'houses behind the inner wall');
  assert.ok(plots.filter((p) => p.kind === 'mill' && inside(p)).length >= 2, 'mills behind the inner wall');
  assert.ok(plots.filter((p) => p.kind === 'farm' && !inside(p) && Math.hypot(p.cx - cx, p.cz - cz) < 20).length >= 2, 'farms in the yard');
  // Every hive can march to the Keep: the gates are open and the lanes connect.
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
  assert.equal(g3.buildings.length, g.buildings.length, 'the same walls stand');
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
