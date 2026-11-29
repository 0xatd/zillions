// Prop placement rules: the renderer-free predicates every scatter pass
// applies after its seeded draws (src/prop-placement.js). Checked against
// real generated terrain so the rules catch the Barrow Hills defects —
// shards on the switchback kerb, crowns leaning into a cliff face, boulders
// straddling a terrace step — while leaving flat country untouched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TerrainField } from '../src/terrain.js';
import { LEVELS, LABYRINTH_LEVELS, TILE, TILE_INFO } from '../src/config.js';
import { SITE_FORMS, rimRadius, rimOpen } from '../src/site-plan.js';
import { groundClear, overCut, nearRoad, onRampart, propClear, seatY, keepClear, RAMPART_OFFSET } from '../src/prop-placement.js';

const build = (lv) => new TerrainField(lv.seed, lv.theme, { size: lv.size, nests: lv.nests });
const barrow = LEVELS.find((l) => l.name === 'Barrow Hills');
const vale = LEVELS.find((l) => l.name === 'The Black Vale');

test('groundClear: one level under the whole footprint, not just under the centre', () => {
  const map = build(barrow);
  const N = map.size;
  // A walkable tile right against a terrace cliff: its centre is on the
  // shelf, but the footprint reaches the drop.
  let edge = null, open = null;
  for (let z = 2; z < N - 2 && !(edge && open); z++) {
    for (let x = 2; x < N - 2 && !(edge && open); x++) {
      if (!map.isWalkable(x, z)) continue;
      const h = map.heightAt(x, z);
      const cliffN = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => map.ledgeW[map.idx(x + dx, z + dz)] >= 0.999 && map.heightAt(x + dx, z + dz) - h > 1);
      const flat8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].every(([dx, dz]) => map.isWalkable(x + dx, z + dz) && Math.abs(map.heightAt(x + dx, z + dz) - h) < 0.1);
      if (!edge && cliffN) edge = [x, z];
      if (!open && flat8) open = [x, z];
    }
  }
  assert.ok(edge && open, 'Barrow Hills has both a cliff edge and an open terrace');
  assert.equal(groundClear(map, open[0] + 0.5, open[1] + 0.5, 0.4), true, 'open terrace is clear');
  // Walk from the edge tile's centre toward the cliff: at the tile line the
  // ring samples the drop and the point stops being clear.
  let sawClear = false, sawBlocked = false;
  for (let f = 0.5; f <= 1.5; f += 0.05) {
    const clear = groundClear(map, edge[0] + 0.5, edge[1] + f, 0.35);
    if (clear) sawClear = true; else sawBlocked = true;
  }
  assert.ok(sawBlocked, 'a footprint straddling the terrace drop is rejected');
  assert.ok(sawClear, 'the shelf further from the edge is still clear');
  assert.equal(groundClear(map, -5, -5, 0.3), false, 'outside the map is never clear');
});

test('overCut: chamfered corners keep props off the dropped piece', () => {
  const N = 4;
  const ch = new Float32Array(N * N * 4);
  ch.cut = new Int8Array(N * N).fill(-1);
  ch.cutS = new Float32Array(N * N);
  ch.clipOn = new Uint8Array(N * N);
  ch.clip = new Float32Array(N * N * 4);
  ch.clipSign = new Float32Array(N * N);
  const map = { size: N, inBounds: (x, z) => x >= 0 && z >= 0 && x < N && z < N, _tileCH: ch };
  // Walkable half cut at corner 0 (+x bit clear, +z bit clear): the notch is
  // the triangle (0,0)-(0.5,0)-(0,0.5) of tile (1,1).
  const i = 1 * N + 1;
  ch.cut[i] = 0; ch.cutS[i] = 0.5;
  assert.equal(overCut(map, 1.2, 1.2), true, 'inside the notch');
  assert.equal(overCut(map, 1.45, 1.05), true, 'just inside the notch edge');
  assert.equal(overCut(map, 1.8, 1.8), false, 'the kept three quarters');
  assert.equal(overCut(map, 1.45, 1.45, 0.5), true, 'a margin reaches back into the notch');
  assert.equal(overCut(map, 2.5, 2.5), false, 'an uncut tile');
  // Rock full cut at corner 3 (+x, +z): the half beyond the diagonal from
  // (2,2) is the drop — the side away from the cut corner.
  ch.cutS[i] = 1;
  assert.equal(overCut(map, 1.2, 1.2), true, 'far from the +x/+z corner is the dropped half');
  assert.equal(overCut(map, 1.9, 1.9), false, 'beside the cut corner is the block');
  // A chord-clipped rock: chord from (1,0) to (0,0.5) in tile units, sign +1
  // puts the origin side low.
  ch.cut[i] = 1; ch.cutS[i] = 1; ch.clipOn[i] = 1; ch.clipSign[i] = 1;
  ch.clip[i * 4] = 1; ch.clip[i * 4 + 1] = 0; ch.clip[i * 4 + 2] = 0; ch.clip[i * 4 + 3] = 0.5;
  assert.equal(overCut(map, 1.1, 1.1), true, 'inside the chord: the drop');
  assert.equal(overCut(map, 1.9, 1.9), false, 'outside the chord: the block');
  assert.equal(overCut({ ...map, _tileCH: null }, 1.1, 1.1), false, 'no chamfers on a flat map');
});

test('nearRoad and onRampart: the kerb and the wall line are prop-free', () => {
  const map = build(barrow);
  const N = map.size;
  assert.ok(map.swRoad, 'Barrow Hills grades a switchback road');
  let road = null;
  for (let i = 0; i < N * N && !road; i++) if (map.swRoad[i]) road = [i % N, (i / N) | 0];
  assert.ok(road, 'a swRoad tile exists');
  assert.equal(nearRoad(map, road[0] + 0.5, road[1] + 0.5, 0.6), true, 'on the bed');
  assert.equal(nearRoad(map, road[0] + 0.5, road[1] + 1.3, 0.6), true, 'on the kerb');
  const site = map.sites[0];
  assert.equal(nearRoad(map, 0.5, 0.5, 0.6), false, 'the map corner is far from the road');

  const rim = site.rim;
  assert.ok(rim && rim.key === barrow.theme.city, 'site 0 raised its landform');
  const form = SITE_FORMS[barrow.theme.city];
  const [gate] = form.open[0];
  const a = rim.facing + gate, rBand = rimRadius(rim, gate) + RAMPART_OFFSET;
  const wx = site.x + Math.cos(a) * rBand, wz = site.z + Math.sin(a) * rBand;
  assert.equal(onRampart(map, wx, wz), true, 'a point on the wall line in the gate sector');
  assert.equal(onRampart(map, wx, wz, 0.1), true, '…and with a tight margin');
  assert.equal(onRampart(map, site.x, site.z), false, 'the site centre is not the wall');
  const rFar = rimRadius(rim, gate) + RAMPART_OFFSET + 4;
  assert.equal(onRampart(map, site.x + Math.cos(a) * rFar, site.z + Math.sin(a) * rFar), false, 'well outside the ring is clear');
  // A closed (cliff) sector carries no wall, so the same radius there is free.
  let closed = null;
  for (let t = 0; t < Math.PI * 2 && closed === null; t += 0.05) if (!rimOpen(rim, t)) closed = t;
  assert.ok(closed !== null, 'the crescent form has cliffed sectors');
  const rc = rimRadius(rim, closed) + RAMPART_OFFSET;
  assert.equal(onRampart(map, site.x + Math.cos(rim.facing + closed) * rc, site.z + Math.sin(rim.facing + closed) * rc), false, 'no wall on the cliff sector');
  assert.equal(onRampart({ sites: [] }, wx, wz), false, 'a map without sites has no ramparts');
  assert.equal(onRampart({}, wx, wz), false, 'a bare map has no ramparts');
});

test('seatY: the lowest point of the geometry lands just under the surface', () => {
  const map = build(vale);
  const geo = { boundingBox: { min: { y: -0.3 }, max: { y: 0.9 } } };
  const [x, z] = [map.sites[0].x, map.sites[0].z];
  const y = seatY(map, geo, x, z, 2, 0.04);
  assert.ok(Math.abs(y - (map.groundY(x, z) + 0.6 - 0.04)) < 1e-9);
  // Without a cached box the helper computes one.
  const geo2 = { boundingBox: null, computeBoundingBox() { this.boundingBox = { min: { y: -0.1 }, max: { y: 0 } }; } };
  assert.ok(Math.abs(seatY(map, geo2, x, z, 1, 0) - (map.groundY(x, z) + 0.1)) < 1e-9);
});

test('keepClear / propClear: Barrow Hills scatter loses only the offenders, flat maps keep everything', () => {
  const hills = build(barrow);
  const spots = [];
  for (let z = 1; z < hills.size - 1; z += 2) for (let x = 1; x < hills.size - 1; x += 2) {
    if (TILE_INFO[hills.tiles[hills.idx(x, z)]].walk) spots.push({ x: x + 0.5, z: z + 0.5 });
  }
  const kept = keepClear(hills, spots, { radius: 0.3 });
  assert.ok(kept.length < spots.length, 'some walkable ground on Barrow Hills is a ledge edge, a kerb or a wall line');
  assert.ok(kept.length > spots.length * 0.6, `most open ground is still dressed (${kept.length}/${spots.length})`);
  for (const s of kept) assert.equal(propClear(hills, s.x, s.z, { radius: 0.3 }), true, 'everything kept passes the rule');
  assert.equal(propClear(hills, 0.5, 0.5, { radius: 3, tol: 0 }), false, 'a zero tolerance and huge footprint is never clear');

  const dungeon = build(LABYRINTH_LEVELS[0]);
  const flat = [];
  for (let z = 1; z < dungeon.size - 1; z++) for (let x = 1; x < dungeon.size - 1; x++) {
    if (TILE_INFO[dungeon.tiles[dungeon.idx(x, z)]].walk) flat.push({ x: x + 0.5, z: z + 0.5 });
  }
  const keptFlat = keepClear(dungeon, flat, { radius: 0.15, road: 0, wall: 0 });
  assert.ok(keptFlat.length >= flat.length * 0.9, `a flat dungeon keeps its dressing (${keptFlat.length}/${flat.length})`);
});

test('every level: the rules run over real terrain without throwing and never clear water', () => {
  for (const lv of [...LEVELS, ...LABYRINTH_LEVELS]) {
    const map = build(lv);
    let kept = 0, total = 0, water = 0;
    for (let z = 1; z < map.size - 1; z += 3) for (let x = 1; x < map.size - 1; x += 3) {
      const t = map.tiles[map.idx(x, z)];
      const clear = propClear(map, x + 0.5, z + 0.5, { radius: 0.2 });
      if (t === TILE.WATER) { water++; assert.equal(clear, false, `${lv.name}: water at ${x},${z} is never clear`); }
      if (TILE_INFO[t].walk) { total++; if (clear) kept++; }
    }
    assert.ok(total > 0 && kept > 0, `${lv.name}: some walkable ground is dressable (${kept}/${total})`);
  }
});
