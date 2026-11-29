// Prop placement rules (presentation only, renderer-free).
//
// Every scatter pass (rocks, ore, trees, outcrops, ground dressing) samples
// its positions from the seeded RNG first and the ground second. These
// predicates are applied AFTER the draws, so a rejected spot never re-rolls
// the RNG and every seed keeps its layout; only the dressing that would
// straddle a terrace step, lean into a cliff face or stand inside a wall or
// gate footprint is dropped.
//
// The map only needs `groundY(x, z)` (TerrainField or GameMap), the optional
// `swRoad` mask and the sites' `rim` descriptions from site-plan.js. Nothing
// here imports three.js, so the rules are unit-testable in Node.
import { rimOpen, rimRadius } from './site-plan.js';
import { TILE } from './config.js';

// The rampart ring is traced one tile outside the landform rim (plots.js
// `radiusAt`), so the wall footprint is that band on the walled (open)
// sectors. Gates sit on the same band, so they are covered too.
export const RAMPART_OFFSET = 1.0;

// Ground under a prop of footprint `radius` must be one level: every sample
// on the ring is within `tol` of the ground at the centre. Terrace steps,
// chamfered corners and cliff faces all fail it, so nothing straddles a ledge
// or overhangs a drop. On flat country every point passes and the scatter is
// untouched.
export function groundClear(map, x, z, radius = 0.35, tol = 0.3) {
  const tx = Math.floor(x), tz = Math.floor(z);
  const inside = (qx, qz) => !map.inBounds || map.inBounds(qx, qz); // a stub map without bounds is all ground
  if (!inside(tx, tz)) return false;
  if (map.tiles && map.idx && map.tiles[map.idx(tx, tz)] === TILE.WATER) return false;
  const h0 = map.groundY(x, z);
  const R = Math.max(radius, 0.05);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.39; // off-axis: catches edge cases a square misses
    const sx = x + Math.cos(a) * R, sz = z + Math.sin(a) * R;
    if (!inside(Math.floor(sx), Math.floor(sz))) return false;
    if (Math.abs(map.groundY(sx, sz) - h0) > tol) return false;
  }
  // The corners of the footprint square too: a prop centred in a tile corner
  // with a trimmed (half-chamfered) walkable corner under it would float.
  for (const [dx, dz] of [[R, R], [R, -R], [-R, R], [-R, -R]]) {
    const sx = x + dx, sz = z + dz;
    if (!inside(Math.floor(sx), Math.floor(sz))) return false;
    if (Math.abs(map.groundY(sx, sz) - h0) > tol) return false;
  }
  return true;
}

// A tile with a chamfered corner (terrace-mesh.js chamferSteps) is drawn with
// that corner dropped to the level below. `groundY` keeps the walkable tile's
// own top there so figures never sink, and seats a rock tile's dropped half
// at the bottom while the face itself is a slope: either way a prop on the
// cut floats over the notch or stands through the slope. True when (x, z) is
// within `margin` (tile units) of the dropped piece.
export function overCut(map, x, z, margin = 0.1) {
  const ch = map._tileCH;
  if (!ch || !ch.cut) return false;
  const N = map.size;
  const tx = Math.floor(x), tz = Math.floor(z);
  if (!map.inBounds(tx, tz)) return false;
  const i = tz * N + tx;
  const fx = x - tx, fz = z - tz;
  const full = (ch.cutS[i] || 1) >= 0.999;
  if (ch.clipOn && ch.clipOn[i]) {
    // Chord through the inner corners: the far side of the chord is the drop.
    const o = i * 4;
    const ax = ch.clip[o], az = ch.clip[o + 1], bx = ch.clip[o + 2], bz = ch.clip[o + 3];
    const side = ((bx - ax) * (fz - az) - (bz - az) * (fx - ax)) * (ch.clipSign ? ch.clipSign[i] : 1);
    return side > 1e-4;
  }
  const k = ch.cut[i];
  if (k < 0) return false;
  const cx = k & 1, cz = k >> 1;
  if (full) {
    // Rock: the half beyond the diagonal from the cut corner is the drop.
    const ux = cx ? fx : 1 - fx, uz = cz ? fz : 1 - fz;
    return ux + uz > 1 - margin;
  }
  // Walkable half cut: the corner triangle of side cutS is the notch.
  const S = ch.cutS[i] || 0.5;
  const ax = cx ? 1 - fx : fx, az = cz ? 1 - fz : fz;
  return ax + az <= S + margin;
}

// The graded switchback road bed (swRoad tiles): the kerb, the lamp posts and
// the paved ribbon own the bed and a hand's breadth either side.
export function nearRoad(map, x, z, margin = 0.6) {
  if (!map.swRoad) return false;
  const N = map.size;
  const tx = Math.floor(x), tz = Math.floor(z);
  const r = Math.ceil(margin + 0.5);
  for (let dz = -r; dz <= r; dz++) {
    for (let dx = -r; dx <= r; dx++) {
      const qx = tx + dx, qz = tz + dz;
      if (!map.inBounds(qx, qz) || !map.swRoad[qz * N + qx]) continue;
      // Distance from the point to the tile square.
      const ex = Math.max(qx - x, 0, x - (qx + 1)), ez = Math.max(qz - z, 0, z - (qz + 1));
      if (Math.hypot(ex, ez) <= margin) return true;
    }
  }
  return false;
}

// Inside the rampart band of any site (the wall line and the gate arch on
// the walled sectors), within `margin` tiles either way.
export function onRampart(map, x, z, margin = 0.9) {
  if (!map.sites) return false;
  for (const s of map.sites) {
    const rim = s.rim;
    if (!rim) continue;
    const dx = x - s.x, dz = z - s.z;
    const d = Math.hypot(dx, dz);
    if (d > rim.R * 2.2 + margin + RAMPART_OFFSET + 4) continue; // well outside the ring
    const t = Math.atan2(dz, dx) - rim.facing;
    if (!rimOpen(rim, t)) continue;
    if (Math.abs(d - (rimRadius(rim, t) + RAMPART_OFFSET)) <= margin) return true;
  }
  return false;
}

// One call for every scatter pass. `radius` is the prop's footprint (half its
// width); the wall band and the road are tested at the centre and on the
// footprint ring, so a crown or a boulder never leans over a wall or a kerb.
export function propClear(map, x, z, { radius = 0.35, tol = 0.3, road = 0.6, wall = 0.9 } = {}) {
  if (!groundClear(map, x, z, radius, tol)) return false;
  if (overCut(map, x, z, radius * 0.5)) return false;
  const probes = [[x, z]];
  if (radius > 0.15) {
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      probes.push([x + Math.cos(a) * radius, z + Math.sin(a) * radius]);
    }
  }
  for (const [px, pz] of probes) {
    if (road > 0 && nearRoad(map, px, pz, road)) return false;
    if (wall > 0 && onRampart(map, px, pz, wall)) return false;
  }
  return true;
}

// Seat a geometry on the ground: the instance's lowest point (after a Y-only
// scale) lands `sink` below the surface, so a boulder reads as resting on the
// snow instead of floating over it or buried to its crown.
export function seatY(map, geo, x, z, sy = 1, sink = 0.04) {
  if (!geo.boundingBox) geo.computeBoundingBox();
  return map.groundY(x, z) - geo.boundingBox.min.y * sy - sink;
}

// Filter helper for the scatter passes: keep only the spots that clear.
export function keepClear(map, spots, opts = {}) {
  return spots.filter((s) => propClear(map, s.x, s.z, typeof opts === 'function' ? opts(s) : opts));
}
