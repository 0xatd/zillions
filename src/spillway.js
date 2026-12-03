// The Spillway: the wall kit's terrain level. A ridge runs east-west across
// the middle of the map with a sheer cliff on its north face; its south face
// falls in a long slope to a river that crosses the whole map. The hold sits
// on the ridge and the slope below it: a parapet along the cliff lip (where
// the cliff is not walled, the cliff is the wall), a curved and an angled
// corner, two walls stepping down the slope to the water, an inner ward
// across the top of the slope with a T at each end and a cross where a spur
// runs through it, and two fortified crossings on the river bank: a bridge
// gate and a causeway gate. Pure terrain and plan data; no RNG, no renderer.

export const SPILLWAY = {
  top: 2.4,          // ridge-top height (renderer units)
  low: 0.32,         // valley floor and river banks
  cliffZ: [-11, -10],// the cliff rock rows (local z) under the parapet
  cliffHalf: 23,     // the cliff spans |dx| <= this
  slope: [7, 15],    // the south face falls between these rows
  river: [17, 22],   // river rows (local z)
  bank: 16,          // the north bank row: the hold's water line
  bridgeX: -7,       // crossing centres (local x)
  causewayX: 8,
  fords: [-48, 48],  // far fords outside the hold, so the halves connect
};

// Rasterise a polyline 4-connected, so a wall laid on a diagonal or a curve
// is still a solid line to the sim.
function walk(points) {
  const out = [];
  const seen = new Set();
  const put = (x, z) => { const k = `${x},${z}`; if (!seen.has(k)) { seen.add(k); out.push([x, z]); } };
  let [lx, lz] = points[0];
  put(lx, lz);
  for (const [x, z] of points.slice(1)) {
    const tx = Math.round(x), tz = Math.round(z);
    let guard = 0;
    while ((lx !== tx || lz !== tz) && guard++ < 400) {
      // Step along the axis with the larger remaining error first.
      if (Math.abs(tx - lx) >= Math.abs(tz - lz)) lx += Math.sign(tx - lx);
      else lz += Math.sign(tz - lz);
      put(lx, lz);
    }
  }
  return out;
}
const run = (x0, z0, x1, z1) => walk([[x0, z0], [x1, z1]]);

// The authored wall plan, in local tiles about the Keep (x east, z south).
// Each entry becomes one wall plot. `piece` tags what the art draws on its
// straight runs; joins (ends, corners, T, cross, diagonal steps) come from
// the shape itself (wall-kit.js wallJoin), on this level and any other.
export function spillwayWalls() {
  const S = SPILLWAY;
  // The curved north-west corner: a quarter arc from the parapet to the
  // west wall.
  const arc = [];
  for (let i = 0; i <= 12; i++) {
    const a = -Math.PI / 2 - (i / 12) * (Math.PI / 2);
    arc.push([-14 + Math.cos(a) * 5, -4 + Math.sin(a) * 5]);
  }
  return [
    { name: 'North-West Parapet', role: 'rampart', piece: 'cliffEdge',
      tiles: [...run(-5, -9, -14, -9), ...walk(arc).slice(1)] },
    { name: 'West Gate', role: 'rampart', piece: 'stepped', tiles: run(-19, -3, -19, S.bank), gate: [-19, 12] },
    { name: 'North-East Parapet', role: 'rampart', piece: 'cliffEdge',
      // The angled north-east corner: a straight 45-degree run.
      tiles: [...run(5, -9, 13, -9), ...walk([[13, -9], [19, -3]]).slice(1)] },
    { name: 'East Gate', role: 'rampart', piece: 'stepped', tiles: run(19, -2, 19, S.bank), gate: [19, 1] },
    { name: 'Bridge Gate', role: 'rampart', crossing: 'bridge', tiles: run(-12, S.bank, -2, S.bank), gate: [S.bridgeX, S.bank] },
    { name: 'Causeway Gate', role: 'rampart', crossing: 'causeway', tiles: run(3, S.bank, 13, S.bank), gate: [S.causewayX, S.bank] },
    // The ward wall across the top of the slope: a T where it meets each
    // outer wall, and a cross where the spur runs through it.
    { name: 'Ward Gate', role: 'inner', tiles: [...run(-18, 8, 18, 8), ...run(-10, 5, -10, 7), ...run(-10, 9, -10, 10)], gate: [0, 8] },
  ];
}

// Shape the land under the hold. Runs after the generic passes and before
// the frontier connectors, so they can still guarantee every hive a road.
export function shapeSpillway(map, TILE, TILE_INFO) {
  const N = map.size, S = SPILLWAY;
  const ox = Math.round(N / 2), oz = Math.round(N / 2);
  // The hold stands on the site nearest the middle; it moves to the exact
  // middle so the plan and the land agree tile for tile.
  const site = map.sites.map((s) => ({ s, d: Math.hypot(s.x - ox, s.z - oz) })).sort((a, b) => a.d - b.d)[0]?.s;
  if (site) { site.x = ox; site.z = oz; site.rim = null; }
  if (!map.ledgeH) { map.ledgeH = new Float32Array(N * N); map.ledgeW = new Float32Array(N * N); }
  if (!map.swRoad) map.swRoad = new Uint8Array(N * N);
  if (!map.cliffRock) map.cliffRock = new Uint8Array(N * N);
  if (!map.riverBed) map.riverBed = new Uint8Array(N * N);
  if (!map.bridges) map.bridges = [];
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const X0 = -40, X1 = 40, Z0 = -34, Z1 = 34, FADE = 6;
  const height = (dx, dz) => {
    const south = clamp01(1 - (dz - S.slope[0]) / (S.slope[1] - S.slope[0]));
    const cliff = Math.abs(dx) <= S.cliffHalf;
    const north = cliff ? (dz <= S.cliffZ[0] - 1 ? 0 : 1) : clamp01(1 - (S.cliffZ[1] - dz) / 10);
    const side = clamp01(1 - (Math.abs(dx) - 24) / 10);
    let h = S.low + (S.top - S.low) * Math.min(south, north, side);
    if (dz > S.river[1]) h = S.low + 0.25 * clamp01((dz - S.river[1] - 1) / 8);
    return h;
  };
  const riverAt = (x) => {
    const dx = x - ox;
    const far = clamp01((Math.abs(dx) - 40) / 12);
    return Math.round(far * 2.5 * Math.sin(dx / 11));
  };
  const rock = new Set();
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const dx = x - ox, dz = z - oz, k = z * N + x;
    const off = riverAt(x);
    const wet = dz >= S.river[0] + off && dz <= S.river[1] + off;
    const inside = dx >= X0 && dx <= X1 && dz >= Z0 && dz <= Z1;
    const edge = Math.min(dx - X0 + FADE, X1 + FADE - dx, dz - Z0 + FADE, Z1 + FADE - dz);
    if (wet) {
      const ford = S.fords.some((f) => Math.abs(dx - f) <= 1);
      map.tiles[k] = ford ? TILE.SAND : TILE.WATER;
      if (inside || edge > 0) { map.ledgeW[k] = ford ? 0 : 1; map.ledgeH[k] = -0.4; }
      continue;
    }
    if (edge <= 0) continue;
    const w = inside ? 1 : clamp01(edge / FADE);
    if (inside) {
      const bank = dz === S.bank || dz === S.river[1] + 1;
      map.tiles[k] = bank ? TILE.SAND : TILE.GRASS;
      if (Math.abs(dx) <= S.cliffHalf && (dz === S.cliffZ[0] || dz === S.cliffZ[1])) {
        map.tiles[k] = TILE.MOUNTAIN; rock.add(k);
      }
    }
    map.ledgeW[k] = w;
    map.ledgeH[k] = rock.has(k) ? S.top + 0.28 : height(dx, dz);
    map.swRoad[k] = 0;
  }
  // The two crossings: sand under the bridge deck (sunk under the water for
  // the renderer, the deck lifts figures over it), and a raised causeway.
  for (let dz = S.river[0]; dz <= S.river[1]; dz++) for (let dx = -1; dx <= 1; dx++) {
    const b = (oz + dz) * N + ox + S.bridgeX + dx, c = (oz + dz) * N + ox + S.causewayX + dx;
    map.tiles[b] = TILE.SAND; map.riverBed[b] = 1; map.ledgeW[b] = 1; map.ledgeH[b] = -0.5;
    map.tiles[c] = TILE.SAND; map.ledgeW[c] = 1; map.ledgeH[c] = S.low + 0.06;
  }
  map.bridges = map.bridges.filter((b) => !b.spillway);
  map.bridges.push({ spillway: true, x0: ox + S.bridgeX + 0.5, z0: oz + S.bank + 0.9, x1: ox + S.bridgeX + 0.5, z1: oz + S.river[1] + 1.4, hw: 1.8, base: null });
  // Seal: wherever two walkable tiles step more than a body height, the high
  // side is rock. That bends the cliff round its ends instead of leaving an
  // invisible ledge. Never on the river or the crossings.
  const hAt = (k) => map.ledgeW[k] >= 0.999 ? map.ledgeH[k] : null;
  const seal = [];
  for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
    const k = z * N + x, hk = hAt(k);
    if (hk == null || !TILE_INFO[map.tiles[k]].walk || map.riverBed[k]) continue;
    for (const d of [1, -1, N, -N]) {
      const hj = hAt(k + d);
      if (hj != null && !map.riverBed[k + d] && TILE_INFO[map.tiles[k + d]].walk && hk - hj > 0.75) { seal.push(k); break; }
    }
  }
  for (const k of seal) { map.tiles[k] = TILE.MOUNTAIN; map.ledgeH[k] += 0.22; rock.add(k); }
  for (const k of rock) map.cliffRock[k] = 1;
  // Four hives, two each side of the river, far enough out that each has a
  // real march to a gate.
  map.nestSpots = [[-44, -42], [46, -38], [-42, 48], [44, 46]].map(([dx, dz]) => {
    const x = Math.max(6, Math.min(N - 7, ox + dx)), z = Math.max(6, Math.min(N - 7, oz + dz));
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) map.tiles[(z + a) * N + x + b] = TILE.GRASS;
    return [x, z];
  });
  map.spillway = { ox, oz };
}
