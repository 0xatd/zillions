// Rampart walks: the walkable top of a bulkhead wall.
//
// A level opts in with `rampartWalls` and a city plan that lays the walk out
// (plots.js `planRampartWalk`, stored on the Keep plot as `rampart`). The walk
// is split at every gate: each wall section between two gates is its own
// segment, and the only ways onto a segment are its own ramps. Heroes climb;
// the horde, troops and crews never do (walls stay solid in the occupancy
// grid, exactly as before).
//
// Nothing here is snapshotted: the layout comes from the plan (regenerated on
// restore) and a hero's height is a pure function of its position and of
// which wall tiles still stand. Deterministic, RNG-free, renderer-free.

import { WALL_KITS, gameKit } from './wall-kit.js';

export const RAMPART_HEIGHT = WALL_KITS.bulkhead.rampart.height; // default deck height, in tiles
export const RAMPART_RANGE = WALL_KITS.bulkhead.rampart.heroRange; // default extra hero reach

// Static lookup tables for a game's walk, built once per Keep plot.
export function rampartLayer(g) {
  if (!gameKit(g)?.rampart || !g.plots) return null;
  const c = g._rampartLayer;
  if (c && c.plots === g.plots && c.count === g.plots.length) return c.layer;
  const hq = g.plots.find((p) => p.kind === 'hq' && p.rampart);
  const layer = hq ? buildLayer(g, hq) : null;
  g._rampartLayer = { plots: g.plots, count: g.plots.length, layer };
  return layer;
}

function buildLayer(g, hq) {
  const N = g.map.size, plan = hq.rampart;
  const seg = new Int16Array(N * N).fill(-1);
  const r1 = new Int16Array(N * N).fill(-1);
  const r2 = new Int16Array(N * N).fill(-1);
  const ramps = [];
  for (const s of plan.segments) {
    for (const [x, z] of s.tiles) seg[z * N + x] = s.id;
    for (const [x, z, dx, dz] of s.ramps) {
      const i = ramps.length;
      const deckK = z * N + x, r1K = (z - dz) * N + (x - dx), r2K = (z - 2 * dz) * N + (x - 2 * dx);
      ramps.push({ seg: s.id, x, z, dx, dz, deckK, r1K, r2K });
      r1[r1K] = i; r2[r2K] = i;
    }
  }
  return { plot: hq, N, seg, r1, r2, ramps, height: plan.height ?? RAMPART_HEIGHT };
}

const groundOpen = (g, k, x, z) => g.map.isWalkable(x, z) && (g.occ[k] === 0 || g.gateIds.has(g.occ[k]));
// A deck tile is walkable while the wall under it stands.
export const deckAt = (g, L, k) => (L.seg[k] >= 0 && g.occ[k] !== 0 ? L.seg[k] : -1);

const liveRamp = (g, L, i) => (i >= 0 && deckAt(g, L, L.ramps[i].deckK) >= 0 ? i : -1);

// May a walker step from tile `from` to tile `to` (both tile keys)?
// Ground to ground as usual; deck to deck only within one segment; and the
// only seam between them is a ramp: its top tile joins its own segment and
// its own foot tile, nothing else.
export function rampartStep(g, L, from, to) {
  if (from === to) return true;
  const N = L.N, tx = to % N, tz = (to / N) | 0;
  if (tx < 0 || tz < 0 || tx >= N || tz >= N) return false;
  const fd = deckAt(g, L, from), td = deckAt(g, L, to);
  // A ramp only channels movement while the wall it climbs stands. Before
  // the wall is raised, or once it falls, its tiles are plain ground; a ramp
  // with no deck must never fence a walker in (playthrough, campaign maps).
  const rFrom = liveRamp(g, L, L.r1[from]), rTo = liveRamp(g, L, L.r1[to]);
  if (td >= 0) return fd === td || (rFrom >= 0 && L.ramps[rFrom].seg === td);
  if (fd >= 0) return rTo >= 0 && L.ramps[rTo].seg === fd;
  if (rFrom >= 0) { const r = L.ramps[rFrom]; return (to === r.r2K) && groundOpen(g, to, tx, tz); }
  if (rTo >= 0) return from === L.ramps[rTo].r2K && groundOpen(g, to, tx, tz);
  return groundOpen(g, to, tx, tz);
}

// Tile-level: is this tile somewhere a climber can stand at all?
export const rampartStand = (g, L, k) => deckAt(g, L, k) >= 0 || groundOpen(g, k, k % L.N, (k / L.N) | 0);

// Which segment the walker is on, or -1 on the ground (ramps count as ground).
export function deckSegment(g, u) {
  const L = rampartLayer(g);
  if (!L || u.def?.air) return -1;
  const x = u.x | 0, z = u.z | 0;
  if (x < 0 || z < 0 || x >= L.N || z >= L.N) return -1;
  return deckAt(g, L, z * L.N + x);
}

// Height of a walker above the ground: the deck height on a standing wall,
// a slope over the two ramp tiles, 0 elsewhere.
export function rampartY(g, u) {
  const L = rampartLayer(g);
  if (!L || !u?.hero) return 0;
  const N = L.N, x = u.x | 0, z = u.z | 0;
  if (x < 0 || z < 0 || x >= N || z >= N) return 0;
  const k = z * N + x;
  if (deckAt(g, L, k) >= 0) return L.height;
  const i = L.r1[k] >= 0 ? L.r1[k] : L.r2[k];
  if (i < 0) return 0;
  const r = L.ramps[i];
  if (deckAt(g, L, r.deckK) < 0) return 0;   // the wall it led to is down
  const f = (u.x - (x + 0.5)) * r.dx + (u.z - (z + 0.5)) * r.dz + 0.5; // 0..1 toward the deck
  const along = (L.r1[k] === i ? 1 : 0) + Math.max(0, Math.min(1, f));
  return L.height * along / 2;
}

export const onRampart = (g, u) => deckSegment(g, u) >= 0;
