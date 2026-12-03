// Per-level map regression: every campaign level and every Labyrinth trial,
// generated headlessly through the same code path the game uses. main.js
// builds `new GameMap(seed, theme, { size, nests })`; GameMap extends
// TerrainField and overrides nothing about tiles, sites, hives or rims, so
// `new TerrainField(...)` here is the map the sim walks on (and the test
// stays renderer-free — map.js imports three). The hero spawn comes from a
// real Game, the same _frontierSpawnPoints pick the player gets.
//
// Note on coverage: the three Labyrinth trials generate identical maps —
// `_buildLabyrinthLayout` is authored and ignores the seed, so the trials
// differ only in palette, boss and economy, and the three per-trial runs
// below are the same dungeon three times over. And of the six site forms in
// SITE_FORMS, the campaign levels use five (bastion, fort, outpost,
// crescent, keyhole); the 'star' form is exercised by no level — only a
// procedural galaxy planet can raise it.
//
// For each level:
//   1. no unreachable interior void — every walkable tile the hero cannot
//      reach from spawn must be scenery-sized (under the generator's own
//      POCKET_MIN of 6 tiles in TerrainField._connectPockets). The Labyrinth
//      is authored, so there nothing may be sealed at all.
//   2. a flood from the hero spawn reaches every founding site's ring (the
//      113 tiles within 6 of the flag) 100% walkable and reachable, and a
//      brood chamber / hive stands within 4 tiles of reached ground.
//   3. every gate the site form defines is a real exit — two checks, both
//      required: (a) its mouth is open, a straight march from the site
//      centre along the exact gate angle finds every tile walkable from
//      r = 6 to just past the rim (rGate + 2), so a wall stamped across the
//      gate is seen as a sealed gate; and (b) it joins the country — a walk
//      from the centre through that gate's sector reaches spawn-reachable
//      ground well past the rim (on a cliff-bound form that is the
//      switchback road, on open forms the ramp itself). Each site has 2–4
//      gates. The sector walk alone is not enough: with the wall this file
//      stamps across each mouth it passed 20 of 42 gates — every gate of the
//      open forms (bastion, fort, outpost), slipping round the end of the
//      wall through the wider sector — and caught only the cliff-bound
//      forms, where the wall also seals the switchback road. So the
//      straight ray is checked first; the mutation test at the bottom seals
//      every gate on every level and proves the pair goes red each time
//      (42/42 by the ray; the regression fails on the exits check or, where
//      the wall strands the country beyond, on a pocket), then green again
//      untouched.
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
import { LEVELS, LABYRINTH_LEVELS, TILE_INFO, TILE } from '../src/config.js';
import { SITE_FORMS, rimRadius, angDiff } from '../src/site-plan.js';

const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const RING_R = 6;              // founding-site ring: every tile within 6 of the flag (113 tiles)
const POCKET_MIN = 6;          // TerrainField._connectPockets bridges anything this size or bigger
const EXIT_MARGIN = 13;        // past the rim: a switchback lands on the valley floor ~12.6 tiles out
const NEST_REACH = 4;          // a chamber/hive counts as reached if walked ground comes this close
const RAY_START = 6;           // the straight ray begins where the site ring ends
const RAY_PAST_RIM = 2;        // ... and stops just inside the open rim band (2.2 wide)
const RAY_STEP = 0.25;         // sub-tile samples, so a one-tile wall cannot be stepped over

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

// The ring of tiles within RING_R of the flag. Sites can stand near the map
// edge, so tiles off the map are dropped rather than indexed — `reach[z*N+x]`
// with x == N would read the next row's first tile and call it reached.
function ringTiles(cx, cz, size) {
  const out = [];
  for (let dz = -RING_R; dz <= RING_R; dz++) {
    for (let dx = -RING_R; dx <= RING_R; dx++) {
      if (dx * dx + dz * dz > RING_R * RING_R) continue;
      const x = Math.round(cx) + dx, z = Math.round(cz) + dz;
      if (x < 0 || z < 0 || x >= size || z >= size) continue;
      out.push([x, z]);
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

// Local angle of a world point about the site, in the rim's frame.
function localAngle(site, x, z) {
  const a = Math.atan2(z + 0.5 - site.z, x + 0.5 - site.x) - site.rim.facing;
  return Math.atan2(Math.sin(a), Math.cos(a));
}

// Name of a tile id for diagnostics (TILE_INFO has no name field).
function tileName(t) {
  return Object.keys(TILE).find((k) => TILE[k] === t) || String(t);
}

// The straight ray: march from the site centre along the exact gate angle
// and return the first impassable tile between RAY_START and RAY_PAST_RIM
// past the rim, or null if the mouth is open. Sub-tile steps mean a wall
// even one tile thick is sampled several times and cannot be stepped over.
// The band ends at rGate + 2, inside the open rim band (2.2 wide) and before
// the switchback's first sideways turn (rGate + 3.8 on a cliff-bound form).
function gateMouthBlocked(map, site, gate) {
  const N = map.size, rim = site.rim;
  const a = rim.facing + gate;
  const rEnd = rimRadius(rim, gate) + RAY_PAST_RIM;
  for (let r = RAY_START; r <= rEnd; r += RAY_STEP) {
    const x = Math.floor(site.x + Math.cos(a) * r), z = Math.floor(site.z + Math.sin(a) * r);
    if (!map.inBounds(x, z)) return `walled across its mouth at r ${r.toFixed(1)} (tile ${x},${z} is off the map)`;
    const t = map.tiles[z * N + x];
    if (!TILE_INFO[t].walk) return `walled across its mouth at r ${r.toFixed(1)} (tile ${x},${z} is ${tileName(t)})`;
  }
  return null;
}

// The sector walk: from the site centre over walkable tiles, kept to the
// gate's open sector once clear of the centre, does the walk reach
// spawn-reachable ground well past the rim? On a cliff-bound form that is
// the switchback road; on open forms it is the ramp itself. Returns null
// when it joins the country, a reason when it does not.
function gateJoinsCountry(map, site, form, gate, reach) {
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
    if (d >= 6 && angDiff(localAngle(site, x, z), gate) > half) continue;
    if (d >= rGate + EXIT_MARGIN && reach[z * N + x]) return null;
    for (const [dx, dz] of DIR4) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
      const ni = nz * N + nx;
      if (seen[ni] || !TILE_INFO[map.tiles[ni]].walk) continue;
      seen[ni] = 1;
      queue.push([nx, nz]);
    }
  }
  return 'does not join spawn-reachable ground past the rim';
}

// Is `gate` (a local angle in the site form) a real exit? Both halves must
// hold: the mouth is open (straight ray) and it joins the country (sector
// walk). Returns null for a real exit, else the reason it is not.
function gateExit(map, site, form, gate, reach) {
  return gateMouthBlocked(map, site, gate) || gateJoinsCountry(map, site, form, gate, reach);
}

// Mutation for the proof below: stamp a solid, continuous mountain wall
// across one gate's mouth — every tile in the open rim band (just past the
// rim radius) within the gate's own share of its open sector becomes
// MOUNTAIN. The share is the sector split evenly among the gates sitting in
// it: the fort's two front gates share one neck (each gets half), and the
// outpost's open sector is the whole ring (each of its four gates gets a
// quarter turn) — so the wall is one gate's mouth, never the site's.
function sealGateMouth(map, site, form, gate) {
  const rim = site.rim;
  const sector = form.open.find(([c, hw]) => angDiff(gate, c) <= hw);
  const gatesInSector = form.gates.filter((g) => sector && angDiff(g, sector[0]) <= sector[1]).length || 1;
  const half = (sector ? sector[1] : 0.42) / gatesInSector;
  const rGate = rimRadius(rim, gate);
  const R = Math.ceil(rGate + RAY_PAST_RIM + 2);
  const sx = Math.round(site.x), sz = Math.round(site.z);
  let stamped = 0;
  for (let dz = -R; dz <= R; dz++) {
    for (let dx = -R; dx <= R; dx++) {
      const x = sx + dx, z = sz + dz;
      if (!map.inBounds(x, z)) continue;
      const px = x + 0.5 - site.x, pz = z + 0.5 - site.z;
      const d = Math.hypot(px, pz);
      if (d < rGate || d > rGate + RAY_PAST_RIM) continue;
      if (angDiff(localAngle(site, x, z), gate) > half) continue;
      map.tiles[map.idx(x, z)] = TILE.MOUNTAIN;
      stamped++;
    }
  }
  return stamped;
}

// `mutate`, if given, runs on the freshly built map before anything is
// measured — the mutation proof below uses it to seal one gate mouth.
function checkLevel(lv, mutate) {
  const label = `${lv.name} (level ${lv.id})`;
  const map = buildMap(lv);
  if (mutate) mutate(map);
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
    const ring = ringTiles(s.x, s.z, N);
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
      // Every gate must pass both halves: the straight ray (mouth open) and
      // the sector walk (joins reachable ground). A reason names the gate.
      const sealed = form.gates.map((g) => ({ g, why: gateExit(map, s, form, g, reach) })).filter((r) => r.why);
      assert.equal(sealed.length, 0,
        `${label}: site ${s.name} has ${form.gates.length - sealed.length} real exits where its form defines ${form.gates.length} gates — ` +
        sealed.map((r) => `gate at local angle ${r.g.toFixed(2)} ${r.why}`).join('; '));
      return `${form.gates.length}/${form.gates.length}`;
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

// --- Mutation proof: a walled gate mouth is a sealed gate --------------------
// For every gate on every campaign level, stamp a solid mountain wall across
// that gate's mouth on a fresh map and prove the regression sees it: the
// straight ray must report the mouth walled, and checkLevel must fail on that
// very gate. The sector walk is run on the same mutated map for the record,
// to show how many walls it alone would have let through. Then the level is
// rebuilt untouched and must pass again.
for (const lv of LEVELS) {
  test(`${lv.name}: every gate sealed by a wall is caught (mutation proof)`, (t) => {
    const form = SITE_FORMS[lv.theme.city];
    const label = `${lv.name} (level ${lv.id})`;
    const spawn = heroSpawn(lv);
    let gates = 0, rayCaught = 0, sectorAloneMissed = 0;
    const caughtBy = { exits: 0, pockets: 0, other: [] };
    const clean = buildMap(lv);
    for (let i = 0; i < clean.sites.length; i++) {
      for (const g of form.gates) {
        gates++;
        // (a) the ray on the mutated map, measured directly
        const mutated = buildMap(lv);
        const stamped = sealGateMouth(mutated, mutated.sites[i], form, g);
        assert.ok(stamped > 0, `${label}: site ${i} gate ${g.toFixed(2)} — the wall stamped no tiles`);
        assert.ok(mutated.isWalkable(spawn.x, spawn.z), `${label}: sealing site ${i} gate ${g.toFixed(2)} buried the hero spawn`);
        const { seen: reach } = flood(mutated, spawn.x, spawn.z);
        const mouth = gateMouthBlocked(mutated, mutated.sites[i], g);
        assert.ok(mouth && mouth.includes('mouth'), `${label}: site ${i} gate ${g.toFixed(2)}: the straight ray did not see the wall (${stamped} tiles stamped)`);
        rayCaught++;
        if (gateJoinsCountry(mutated, mutated.sites[i], form, g, reach) === null) sectorAloneMissed++;
        // (b) the regression as a whole fails. Normally on the exits check,
        // naming this gate; but sealing a cliff-top gate can also strand the
        // country beyond its switchback, and the void check fires first —
        // red is red, so record which invariant caught it.
        const siteName = clean.sites[i].name;
        assert.throws(() => checkLevel(lv, (m) => sealGateMouth(m, m.sites[i], form, g)),
          (err) => {
            if (!(err instanceof assert.AssertionError)) return false;
            if (err.message.includes(`gate at local angle ${g.toFixed(2)} walled across its mouth`)) caughtBy.exits++;
            else if (err.message.includes('unreachable pocket')) caughtBy.pockets++;
            else caughtBy.other.push(err.message);
            return true;
          },
          `${label}: sealing site ${siteName} gate ${g.toFixed(2)} did not fail the regression`);
      }
    }
    assert.equal(caughtBy.other.length, 0, `${label}: a sealed gate failed on an unexpected invariant — ${caughtBy.other.join(' | ')}`);
    t.diagnostic(`${label}: ${rayCaught}/${gates} walled gates caught by the straight ray; the sector walk alone would have passed ${sectorAloneMissed}/${gates}; ` +
      `checkLevel went red on the exits check ${caughtBy.exits}/${gates}, on a stranded pocket ${caughtBy.pockets}/${gates}`);
    // (c) untouched, the level is green again
    assert.doesNotThrow(() => checkLevel(lv), `${label}: the unmutated level no longer passes`);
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
  assert.equal(count, 23598, 'The Black Vale reachable tiles');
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
  const ring = ringTiles(start.x, start.z, dungeon.size);
  assert.ok(ring.length === 113 && ring.every(([x, z]) => dungeon.isWalkable(x, z) && dreach[z * dungeon.size + x]),
    'Howling Depth start site ring is 113/113 walkable and reached');
});
