// Swarm surges: the bugs that come from every side, bunch at the wall and
// climb it on each other. Sim-only and deterministic: no RNG of its own, no
// renderer. A pile is per wall tile: corpses at its foot (state, snapshotted,
// decaying slowly) plus the living bugs pressing on it this tick (derived from
// their positions). When a pile reaches the rampart deck, a pressing bug
// climbs: up the pile, over the deck, and down inside.
import { gameKit, waveTypeAt, kitWaveList, WAVE_TYPES } from './wall-kit.js';

// The rules a game's swarm runs on, or null when no wave of its plan is a
// surround surge (every level without one is untouched).
export function swarmRules(g) {
  const kit = gameKit(g);
  if (!kit?.swarm || g.mode !== 'survival') return null;
  const list = kitWaveList(g);
  return list.some((k) => WAVE_TYPES[k]?.surround) ? kit.swarm : null;
}

export const deckHeight = (g) => g.plots?.find((p) => p.kind === 'hq')?.rampart?.height ?? gameKit(g)?.rampart?.height ?? 2.2;

const NB = (N) => [1, -1, N, -N];

// The pile on wall tile k: corpses plus the press of living bugs on it and
// (at a lesser weight) on the wall tiles beside it, bounded.
export function pileHeight(g, k) {
  const S = swarmRules(g);
  if (!S || !g.piles) return 0;
  const N = g.map.size, press = g._press;
  let h = g.piles.get(k) || 0;
  if (press) {
    h += S.live * (press.get(k) || 0);
    for (const d of NB(N)) h += S.liveNeighbor * (press.get(k + d) || 0);
  }
  return Math.min(S.maxPile, h);
}

export const corpseHeight = (g, k) => g.piles?.get(k) || 0;

// Once a tick, before the horde moves: tally who is pressing where, and let
// the dead settle and rot.
export function updatePiles(g, dt) {
  const S = swarmRules(g);
  if (!S) return;
  if (!g.piles) g.piles = new Map();
  const press = g._press || (g._press = new Map());
  press.clear();
  for (const zb of g.zombies) {
    if (zb.dead || !zb.swarm || zb.climb || zb.pressK == null) continue;
    if (g.time - zb.pressT > S.pressHold) { zb.pressK = null; continue; }
    press.set(zb.pressK, (press.get(zb.pressK) || 0) + 1);
  }
  for (const [k, h] of g.piles) {
    const next = h - S.decay * dt;
    if (next <= 0) g.piles.delete(k); else g.piles.set(k, next);
  }
}

// A swarm bug blocked by wall tile (tx, tz). Records the press; returns true
// when the pile is high enough and the bug has begun to climb over.
export function pressWall(g, zb, tx, tz) {
  const S = swarmRules(g);
  if (!S || !zb.swarm) return false;
  const N = g.map.size, k = tz * N + tx;
  zb.pressK = k; zb.pressT = g.time;
  if (pileHeight(g, k) < deckHeight(g) * S.climbAt) return false;
  // Over the wall the way the bug was going: the first open tile past it.
  const vx = tx + 0.5 - zb.x, vz = tz + 0.5 - zb.z;
  const [ax, az] = Math.abs(vx) >= Math.abs(vz) ? [Math.sign(vx), 0] : [0, Math.sign(vz)];
  for (let i = 1; i <= 4; i++) {
    const lx = tx + ax * i, lz = tz + az * i;
    if (!g.map.isWalkable(lx, lz)) return false;
    const occ = g.occ[lz * N + lx];
    if (occ) {
      const b = g.buildings.find((o) => o.id === occ);
      if (b?.kind === 'wall') continue;   // a thick wall: keep going over it
      return false;
    }
    zb.climb = { k, t: 0, x0: zb.x, z0: zb.z, x1: lx + 0.5, z1: lz + 0.5, h0: Math.min(pileHeight(g, k), S.maxPile) };
    zb.pressK = null;
    // Every bug that goes over drags a little of the pile with it.
    const dead = g.piles.get(k) || 0;
    if (dead > 0) g.piles.set(k, Math.max(0, dead - S.spillOnClimb));
    g.emit?.({ type: 'swarmClimb', id: zb.id, x: tx + 0.5, z: tz + 0.5 });
    return true;
  }
  return false;
}

// Advance a climb. Returns true while the bug is still on the wall.
export function stepClimb(g, zb, dt) {
  const S = swarmRules(g);
  const c = zb.climb;
  if (!c) return false;
  c.t += dt / (S?.climbTime || 1.3);
  const p = Math.min(1, c.t);
  // Up the pile to the deck (first 60%), then over and down inside.
  const along = p < 0.6 ? 0.5 * (p / 0.6) : 0.5 + 0.5 * ((p - 0.6) / 0.4);
  zb.x = c.x0 + (c.x1 - c.x0) * along;
  zb.z = c.z0 + (c.z1 - c.z0) * along;
  zb.dirX = Math.sign(c.x1 - c.x0); zb.dirZ = Math.sign(c.z1 - c.z0);
  if (p >= 1) {
    zb.x = c.x1; zb.z = c.z1; zb.climb = null;
    g.emit?.({ type: 'swarmOver', id: zb.id, x: zb.x, z: zb.z });
    return false;
  }
  return true;
}

// A swarm bug died. If it fell at a wall, its body joins that wall's pile.
export function addCorpse(g, zb) {
  const S = swarmRules(g);
  if (!S || !zb.swarm) return;
  if (!g.piles) g.piles = new Map();
  const N = g.map.size;
  let k = zb.climb ? zb.climb.k : (zb.pressK != null && g.time - zb.pressT <= S.pressHold ? zb.pressK : null);
  if (k == null) {
    // Fell within a stride of the wall: the nearest wall tile takes it.
    let best = Infinity;
    const x0 = zb.x | 0, z0 = zb.z | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const x = x0 + dx, z = z0 + dz;
      if (x < 0 || z < 0 || x >= N || z >= N) continue;
      const occ = g.occ[z * N + x];
      if (!occ) continue;
      const b = g.buildings.find((o) => o.id === occ);
      if (b?.kind !== 'wall') continue;
      const d = Math.hypot(x + 0.5 - zb.x, z + 0.5 - zb.z);
      if (d < best && d <= S.corpseReach) { best = d; k = z * N + x; }
    }
  }
  if (k == null) return;
  g.piles.set(k, Math.min(S.maxDead, (g.piles.get(k) || 0) + S.corpse));
  // Bounded: past the cap, the smallest pile rots away first.
  if (g.piles.size > S.maxPiles) {
    let lo = null, lh = Infinity;
    for (const [pk, h] of g.piles) if (h < lh || (h === lh && pk < lo)) { lo = pk; lh = h; }
    g.piles.delete(lo);
  }
}

// How high a swarm bug stands: on the pile it is pressing (its place in the
// heap is fixed by its id), or along its climb. Pure; the renderer reads it.
export function swarmY(g, zb) {
  if (!zb.swarm) return 0;
  const H = deckHeight(g);
  const c = zb.climb;
  if (c) {
    const p = Math.min(1, c.t);
    return p < 0.6 ? c.h0 + (H + 0.15 - c.h0) * (p / 0.6) : (H + 0.15) * (1 - (p - 0.6) / 0.4);
  }
  if (zb.pressK == null) return 0;
  const rank = ((zb.id * 2654435761) >>> 0) % 1000 / 1000;
  return Math.min(H, pileHeight(g, zb.pressK) * (0.2 + 0.8 * rank));
}

// Surge spawn points: a ring around the Keep, evenly spread with a seeded
// jitter, each on ground the swarm field can reach.
export function surroundPoints(g, count, rng, field) {
  const S = swarmRules(g) || gameKit(g)?.swarm;
  const hq = g.hq || { cx: g.map.size / 2, cz: g.map.size / 2 };
  const N = g.map.size, pts = [];
  const [r0, r1] = S?.ring || [32, 42];
  for (let i = 0; i < count; i++) {
    const base = (i / count) * Math.PI * 2;
    for (let tries = 0; tries < 12; tries++) {
      const a = base + (rng() - 0.5) * (Math.PI * 2 / count);
      const r = r0 + rng() * (r1 - r0);
      const x = hq.cx + Math.cos(a) * r, z = hq.cz + Math.sin(a) * r;
      if (x < 2 || z < 2 || x > N - 3 || z > N - 3) continue;
      if (!g.map.isWalkable(x | 0, z | 0) || g.occ[(z | 0) * N + (x | 0)]) continue;
      if (field && !Number.isFinite(field.distAt(x | 0, z | 0))) continue;
      pts.push([x, z]);
      break;
    }
  }
  return pts;
}

// Whether a swarm bug follows the main field (and so the open gates) or the
// swarm field (straight at the nearest wall). A fixed share by id.
export const funnels = (g, zb) => ((zb.id * 2246822519) >>> 0) % 100 < (swarmRules(g)?.funnelShare ?? 0) * 100;

export function snapPiles(g) {
  return g.piles?.size ? [...g.piles].sort((a, b) => a[0] - b[0]).map(([k, h]) => [k, h]) : [];
}
export function restorePiles(g, arr) {
  g.piles = new Map((arr || []).map(([k, h]) => [k, h]));
}
export { waveTypeAt };
