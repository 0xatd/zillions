// Per-level map regression: every campaign level and every Labyrinth trial,
// generated headlessly through the same code path the game uses. main.js
// builds `new GameMap(seed, theme, { size, nests })`; GameMap extends
// TerrainField and overrides nothing about tiles, sites, hives or rims, so
// `new TerrainField(...)` here is the map the sim walks on (and the test
// stays renderer-free — map.js imports three). The hero spawn comes from a
// real Game, the same _frontierSpawnPoints pick the player gets.
//
// For each level:
//   1. no unreachable interior void — every walkable tile the hero cannot
//      reach from spawn must be scenery-sized (under the generator's own
//      POCKET_MIN of 6 tiles in TerrainField._connectPockets). The Labyrinth
//      is authored, so there nothing may be sealed at all.
//   2. a flood from the hero spawn reaches every founding site's ring (the
//      113 tiles within 6 of the flag) 100% walkable and reachable, and a
//      brood chamber / hive stands within 4 tiles of reached ground.
//   3. every gate the site form defines is a real exit — a walk from the
//      site centre through that gate's sector joins the spawn-reachable
//      country — and each site has 2–4 of them.
//   4. site names are unique on the map.
//
// One summary line per level is printed as the suite runs. Floods are
// 4-connected: that is what the horde's flow field effectively gets (its
// diagonal step needs both orthogonal neighbours walkable) and it reproduces
// the QA reference measurements pinned at the bottom of this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { LEVELS, LABYRINTH_LEVELS, TILE_INFO } from '../src/config.js';
import { SITE_FORMS, rimRadius, angDiff } from '../src/site-plan.js';

const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const RING_R = 6;              // founding-site ring: every tile within 6 of the flag (113 tiles)
const POCKET_MIN = 6;          // TerrainField._connectPockets bridges anything this size or bigger
const EXIT_MARGIN = 13;        // past the rim: a switchback lands on the valley floor ~12.6 tiles out
const NEST_REACH = 4;          // a chamber/hive counts as reached if walked ground comes this close

const buildMap = (lv) => new TerrainField(lv.seed, lv.theme, { size: lv.size, nests: lv.nests });
const isLabyrinth = (lv) => !!lv.labyrinth;

// The tile the first hero stands on when the level opens — Game's own spawn
// pick (_frontierSpawnPoints, anchored on the Labyrinth's start sanctuary).
// Game mutates the map it is given, so it gets its own copy.
function heroSpawn(lv) {
  const game = new Game(buildMap(lv), 'normal', 'scott', null, lv.id, isLabyrinth(lv) ? 'labyrinth' : 'campaign');
  const h = game.heroes[0];
  return { x: Math.floor(h.x), z: Math.floor(h.z) };
}

// 4-connected flood of walkable ground. Returns { seen, count }.
function flood(map, sx, sz) {
  const N = map.size;
  const seen = new Uint8Array(N * N);
  if (!map.isWalkable(sx, sz)) return { seen, count: 0 };
  const queue = new Int32Array(N * N);
  let head = 0, tail = 0;
  queue[tail++] = sz * N + sx;
  seen[sz * N + sx] = 1;
  while (head < tail) {
    const k = queue[head++], x = k % N, z = (k / N) | 0;
    for (const [dx, dz] of DIR4) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
      const ni = nz * N + nx;
      if (seen[ni] || !TILE_INFO[map.tiles[ni]].walk) continue;
      seen[ni] = 1;
      queue[tail++] = ni;
    }
  }
  return { seen, count: tail };
}

// Every walkable component the flood never reached, measured.
function unreachablePockets(map, seen) {
  const N = map.size;
  const claimed = new Uint8Array(N * N);
  const pockets = [];
  const queue = new Int32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    if (claimed[i] || seen[i] || !TILE_INFO[map.tiles[i]].walk) continue;
    let head = 0, tail = 0;
    queue[tail++] = i;
    claimed[i] = 1;
    while (head < tail) {
      const k = queue[head++], x = k % N, z = (k / N) | 0;
      for (const [dx, dz] of DIR4) {
        const nx = x + dx, nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const ni = nz * N + nx;
        if (claimed[ni] || seen[ni] || !TILE_INFO[map.tiles[ni]].walk) continue;
        claimed[ni] = 1;
        queue[tail++] = ni;
      }
    }
    pockets.push({ size: tail, x: i % N, z: (i / N) | 0 });
  }
  return pockets;
}

function ringTiles(cx, cz) {
  const out = [];
  for (let dz = -RING_R; dz <= RING_R; dz++) {
    for (let dx = -RING_R; dx <= RING_R; dx++) {
      if (dx * dx + dz * dz <= RING_R * RING_R) out.push([Math.round(cx) + dx, Math.round(cz) + dz]);
    }
  }
  return out;
}

// Nearest reached ground to a point (Euclidean, in tiles), or Infinity.
function nearestReached(map, seen, x, z) {
  let best = Infinity;
  for (let dz = -NEST_REACH; dz <= NEST_REACH; dz++) {
    for (let dx = -NEST_REACH; dx <= NEST_REACH; dx++) {
      const nx = x + dx, nz = z + dz;
      if (!map.inBounds(nx, nz) || !seen[nz * map.size + nx]) continue;
      best = Math.min(best, Math.hypot(dx, dz));
    }
  }
  return best;
}

// Is `gate` (a local angle in the site form) a real exit? Walk from the site
// centre over walkable tiles, kept to the gate's open sector once clear of
// the centre, and see whether the walk reaches spawn-reachable ground well
// past the rim. On a cliff-bound form that is the switchback road; on open
// forms it is the ramp itself.
function gateIsExit(map, site, form, gate, reach) {
  const N = map.size, rim = site.rim;
  const sector = form.open.find(([c, hw]) => angDiff(gate, c) <= hw);
  const half = Math.max(sector ? sector[1] : 0.42, 0.42) + 0.15;  // the switchback's sideways legs sit ~15° off the gate line
  const rGate = rimRadius(rim, gate);
  const sx = Math.round(site.x), sz = Math.round(site.z);
  const seen = new Uint8Array(N * N);
  const queue = [[sx, sz]];
  seen[sz * N + sx] = 1;
  while (queue.length) {
    const [x, z] = queue.pop();
    const px = x + 0.5 - site.x, pz = z + 0.5 - site.z;
    const d = Math.hypot(px, pz);
    if (d >= 6) {
      const a = Math.atan2(pz, px) - rim.facing;
      const t = Math.atan2(Math.sin(a), Math.cos(a));
      if (angDiff(t, gate) > half) continue;
    }
    if (d >= rGate + EXIT_MARGIN && reach[z * N + x]) return true;
    for (const [dx, dz] of DIR4) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
      const ni = nz * N + nx;
      if (seen[ni] || !TILE_INFO[map.tiles[ni]].walk) continue;
      seen[ni] = 1;
      queue.push([nx, nz]);
    }
  }
  return false;
}

function checkLevel(lv) {
  const label = `${lv.name} (level ${lv.id})`;
  const map = buildMap(lv);
  const N = map.size;

  // --- spawn: the game's own pick, on walkable ground --------------------
  const spawn = heroSpawn(lv);
  assert.ok(map.isWalkable(spawn.x, spawn.z), `${label}: the hero spawns on impassable ground at ${spawn.x},${spawn.z}`);
  const { seen: reach, count: reached } = flood(map, spawn.x, spawn.z);
  let walkable = 0;
  for (let i = 0; i < N * N; i++) if (TILE_INFO[map.tiles[i]].walk) walkable++;

  // --- 1. no unreachable interior void ------------------------------------
  const pockets = unreachablePockets(map, reach);
  const biggest = pockets.reduce((m, p) => Math.max(m, p.size), 0);
  if (isLabyrinth(lv)) {
    assert.equal(reached, walkable,
      `${label}: ${walkable - reached} walkable tiles are sealed off from the start — an authored dungeon must be whole`);
  } else {
    const voids = pockets.filter((p) => p.size >= POCKET_MIN);
    assert.deepEqual(voids, [],
      `${label}: ${voids.length} unreachable pocket(s) of ${POCKET_MIN}+ tiles (the frontier connector bridges everything that size) — e.g. ${voids.slice(0, 3).map((p) => `${p.size} tiles at ${p.x},${p.z}`).join(', ')}`);
  }

  // --- 4. site names unique (checked before they are printed) -------------
  const names = map.sites.map((s) => s.name);
  assert.ok(names.every((n) => typeof n === 'string' && n.length > 0), `${label}: a founding site has no name`);
  assert.equal(new Set(names).size, names.length, `${label}: founding site names repeat — ${names.join(', ')}`);

  // --- 2. founding-site rings: 100% walkable and reached -----------------
  const siteLines = [];
  map.sites.forEach((s, i) => {
    const ring = ringTiles(s.x, s.z);
    let walk = 0, hit = 0;
    const blocked = [], marooned = [];
    for (const [x, z] of ring) {
      if (!map.isWalkable(x, z)) blocked.push(`${x},${z}`); else walk++;
      if (reach[z * N + x]) hit++; else marooned.push(`${x},${z}`);
    }
    assert.equal(blocked.length, 0,
      `${label}: site ${s.name} (${Math.round(s.x)},${Math.round(s.z)}) has ${blocked.length} impassable tiles in its ring — ${blocked.slice(0, 6).join(' ')}`);
    assert.equal(marooned.length, 0,
      `${label}: site ${s.name} (${Math.round(s.x)},${Math.round(s.z)}) has ${marooned.length} ring tiles the hero cannot walk to from spawn — ${marooned.slice(0, 6).join(' ')}`);
    siteLines.push(`${s.name}@${Math.round(s.x)},${Math.round(s.z)} ${hit}/${ring.length}`);
  });

  // --- 2b. every brood chamber / hive within 4 tiles of reached ground ----
  const nests = map.nestSpots.map(([x, z]) => ({ x, z, d: nearestReached(map, reach, x, z) }));
  const lost = nests.filter((n) => n.d > NEST_REACH);
  assert.equal(lost.length, 0,
    `${label}: ${lost.length} of ${nests.length} ${isLabyrinth(lv) ? 'brood chambers' : 'hives'} stand more than ${NEST_REACH} tiles from any ground the hero can reach — ${lost.map((n) => `${n.x},${n.z}`).join(' ')}`);

  // --- 3. every gate the site form defines is a real exit, 2–4 per site ---
  let exitsLine = '';
  if (!isLabyrinth(lv)) {
    const form = SITE_FORMS[lv.theme.city];
    assert.ok(form, `${label}: theme.city "${lv.theme.city}" names no site form`);
    assert.ok(form.gates.length >= 2 && form.gates.length <= 4,
      `${label}: the ${lv.theme.city} form defines ${form.gates.length} gates — a site needs 2–4 exits`);
    const perSite = map.sites.map((s, i) => {
      assert.ok(s.rim && s.rim.key === lv.theme.city, `${label}: site ${s.name} raised no landform for its ${lv.theme.city} plan`);
      const open = form.gates.filter((g) => gateIsExit(map, s, form, g, reach));
      assert.equal(open.length, form.gates.length,
        `${label}: site ${s.name} has ${open.length} real exits where its form defines ${form.gates.length} gates — sealed at local angle(s) ${form.gates.filter((g) => !open.includes(g)).map((g) => g.toFixed(2)).join(', ')}`);
      return `${open.length}/${form.gates.length}`;
    });
    exitsLine = ` exits ${perSite.join(',')}`;
  }

  return `${label} ${N}x${N}: spawn ${spawn.x},${spawn.z} · reached ${reached}/${walkable}` +
    ` · pockets ${pockets.length} (max ${biggest}) · sites ${siteLines.join(' | ')}${exitsLine}` +
    ` · ${isLabyrinth(lv) ? 'chambers' : 'hives'} ${nests.length}/${nests.length} within ${NEST_REACH} · names unique`;
}

for (const lv of [...LEVELS, ...LABYRINTH_LEVELS]) {
  const kind = isLabyrinth(lv) ? 'Labyrinth trial' : 'level';
  test(`${lv.name}: ${kind} ${lv.id} map regression (voids, site rings, hive reach, exits, names)`, () => {
    const line = checkLevel(lv);
    console.log(line);
  });
}

// --- QA reference measurements ---------------------------------------------
// The numbers the QA pass took off these two maps. Everything above is an
// invariant; this pins the baseline so any change to terrain generation on
// either map is seen and re-QA'd, not slipped in. If the generator changes on
// purpose, update these to the new measurement in the same commit.
test('QA reference: The Black Vale and the Howling Depth measure as QA recorded them', () => {
  const vale = LEVELS.find((l) => l.name === 'The Black Vale');
  assert.ok(vale, 'The Black Vale is a campaign level');
  const map = buildMap(vale);
  const spawn = heroSpawn(vale);
  const { seen: reach, count } = flood(map, spawn.x, spawn.z);
  assert.equal(count, 23554, 'The Black Vale reachable tiles');
  assert.deepEqual(map.sites.map((s) => [Math.round(s.x), Math.round(s.z)]),
    [[120, 116], [60, 152], [68, 40]], 'The Black Vale founding sites');

  const howl = LABYRINTH_LEVELS.find((l) => l.name.includes('Howling Depth'));
  assert.ok(howl, 'Trial of the Howling Depth is a Labyrinth trial');
  const dungeon = buildMap(howl);
  const walkable = [...dungeon.tiles].filter((t) => TILE_INFO[t].walk).length;
  assert.equal(walkable, 4562, 'Howling Depth walkable tiles');
  const howlSpawn = heroSpawn(howl);
  const { seen: dreach, count: dreached } = flood(dungeon, howlSpawn.x, howlSpawn.z);
  assert.equal(dreached, 4562, 'Howling Depth walkable tiles reachable from the hero start');
  assert.equal(dungeon.nestSpots.length, 6, 'Howling Depth brood chambers');
  const start = dungeon.sites[0];
  assert.equal(start.name, 'High Shelf', 'Howling Depth start site');
  const ring = ringTiles(start.x, start.z);
  assert.ok(ring.length === 113 && ring.every(([x, z]) => dungeon.isWalkable(x, z) && dreach[z * dungeon.size + x]),
    'Howling Depth start site ring is 113/113 walkable and reached');
});
