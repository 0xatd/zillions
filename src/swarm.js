// Swarm surges: the bugs that come from every side, bunch at the wall and
// climb it on each other. Sim-only and deterministic: no RNG of its own, no
// renderer. A pile is per wall tile: corpses at its foot (state, snapshotted,
// decaying slowly) plus the living bugs pressing on it this tick (derived from
// their positions). When a pile reaches the rampart deck, a pressing bug
// climbs: up the pile, over the deck, and down inside.
import { gameKit, waveTypeAt, kitWaveList, WAVE_TYPES } from './wall-kit.js';
import { PARAPET_RISE } from './rampart.js';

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
  // The living part: the ladder on this face (one rung each), plus the
  // crowd pressing at its foot and on the faces beside it.
  const rungs = g.ladders?.get(k)?.length || 0;
  h += S.rung * rungs;
  if (press) {
    h += S.live * Math.max(0, (press.get(k) || 0) - rungs);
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
  updateLadders(g, S, dt);
}

// ---------- living ladders ----------
// A wall tile's ladder is the bugs latched on its face, bottom first. Each
// one stands on the one below (and the dead at the foot). Only the top bug
// climbs over; when a bug in the chain dies or lets go, every bug above it
// falls off, stunned for a moment. Ids in order, snapshotted.
const byId = (g) => {
  const m = g._swarmById || (g._swarmById = new Map());
  m.clear();
  for (const z of g.zombies) if (z.swarm && !z.dead) m.set(z.id, z);
  return m;
};
function collapse(g, S, k, ids, from) {
  const fell = ids.splice(from);
  const N = g.map.size, wx = (k % N) + 0.5, wz = ((k / N) | 0) + 0.5;
  const m = g._swarmById;
  fell.forEach((id, j) => {
    const zb = m.get(id);
    if (!zb) return;
    const h = ladderHeight(g, k, from + j);
    zb.ladderK = null; zb.pressK = null;
    zb.fall = { h, t: 0 };
    zb.stunT = Math.max(zb.stunT || 0, S.fallStun + 0.04 * j);
    // Knocked back off the face, onto open ground.
    const ox = zb.x - wx, oz = zb.z - wz, d = Math.hypot(ox, oz) || 1;
    const nx = zb.x + ox / d * 0.5, nz = zb.z + oz / d * 0.5;
    if (g.map.isWalkable(nx | 0, nz | 0) && !g.occ[(nz | 0) * N + (nx | 0)]) { zb.x = nx; zb.z = nz; }
  });
  if (fell.length) g.emit?.({ type: 'ladderCollapse', x: wx, z: wz, n: fell.length });
}
function updateLadders(g, S, dt) {
  if (!g.ladders) g.ladders = new Map();
  const m = byId(g);
  for (const zb of m.values()) if (zb.fall) { zb.fall.t += dt / S.fallTime; if (zb.fall.t >= 1) zb.fall = null; }
  for (const [k, ids] of [...g.ladders].sort((a, b) => a[0] - b[0])) {
    // The wall under it is gone: the whole chain drops.
    if (!g.occ[k]) { collapse(g, S, k, ids, 0); g.ladders.delete(k); continue; }
    // The first bug that is gone or has let go brings down all above it.
    let broken = -1;
    for (let i = 0; i < ids.length; i++) {
      const zb = m.get(ids[i]);
      if (!zb || zb.ladderK !== k || zb.climb) { broken = i; break; }
    }
    if (broken >= 0) {
      const gone = ids[broken], zb = m.get(gone);
      ids.splice(broken, 1);
      // A bug that climbed over went from the top (any bug above it latched
      // on after it left): nothing hangs off it.
      if (!(zb && zb.climb)) collapse(g, S, k, ids, broken);
    }
    if (!ids.length) g.ladders.delete(k);
  }
}
// Join the ladder on tile k (at the top), if there is room.
function latch(g, S, zb, k, dx, dz) {
  if (zb.ladderK === k) return true;
  // A bug pouring through a breach is in the street fight: no ladders.
  if (zb.ladderK != null || zb.stunT > 0 || zb.pour) return false;
  if (!g.ladders) g.ladders = new Map();
  const ids = g.ladders.get(k) || [];
  if (ids.length >= S.ladderMax) return false;
  ids.push(zb.id);
  g.ladders.set(k, ids);
  zb.ladderK = k; zb.latchX = dx; zb.latchZ = dz;
  return true;
}
// Height of the i-th rung on tile k: on the dead, one bug-step per rung.
export function ladderHeight(g, k, i) {
  const S = swarmRules(g);
  return Math.min((S?.maxPile ?? 3), corpseHeight(g, k) + i * (S?.rung ?? 0.15));
}
export const ladderOf = (g, k) => g.ladders?.get(k) || null;
export const ladderIndex = (g, zb) => (zb.ladderK == null ? -1 : (g.ladders?.get(zb.ladderK)?.indexOf(zb.id) ?? -1));

// The flood: a bug weaves off its stream by a slow, per-bug angle, so a
// surge ripples and spreads like water rather than marching in files.
export function floodSteer(g, zb, dir) {
  const a = 0.38 * Math.sin(g.time * 1.3 + zb.id * 0.61) + 0.16 * Math.sin(g.time * 3.1 + zb.id * 1.7);
  const c = Math.cos(a), s = Math.sin(a);
  return [dir[0] * c - dir[1] * s, dir[0] * s + dir[1] * c];
}

// Where a latched bug is drawn: flat against the wall face, zig-zagging up
// the chain, nose to the wall. Pure; the renderer reads it.
export function ladderPose(g, zb) {
  const i = ladderIndex(g, zb);
  if (i < 0) return null;
  const k = zb.ladderK, N = g.map.size;
  const wx = (k % N) + 0.5, wz = ((k / N) | 0) + 0.5;
  const dx = zb.latchX || 0, dz = zb.latchZ || 0;          // into the wall
  const side = ((i * 7 + (k % 5)) % 3 - 1) * 0.24;          // zig-zag across the face
  const out = 0.95 + (i % 2) * 0.1;                        // clear of the face buttresses
  // Drawn a bug-length apart (rungDraw), so a near-full ladder reads as a
  // chain up toward the battlements; the sim's reach still uses `rung`.
  const S = swarmRules(g);
  const y = Math.min(deckHeight(g) + 0.1, corpseHeight(g, k) + i * (S?.rungDraw ?? S?.rung ?? 0.15));
  return { x: wx - dx * out - dz * side, z: wz - dz * out + dx * side, y, yaw: Math.atan2(dx, dz) };
}

// A swarm bug blocked by wall tile (tx, tz). Records the press; returns true
// when the pile is high enough and the bug has begun to climb over.
export function pressWall(g, zb, tx, tz) {
  const S = swarmRules(g);
  if (!S || !zb.swarm) return false;
  // Pouring through a breach, a bug fights in the streets: it chews what
  // blocks it (a shut ward gate holds until chewed through), never climbs.
  if (zb.pour) return false;
  const N = g.map.size;
  // A latched bug only ever pushes up its own face.
  if (zb.ladderK != null) { tx = zb.ladderK % N; tz = (zb.ladderK / N) | 0; }
  const k = tz * N + tx;
  zb.pressK = k; zb.pressT = g.time;
  const vx = tx + 0.5 - zb.x, vz = tz + 0.5 - zb.z;
  const [ax, az] = Math.abs(vx) >= Math.abs(vz) ? [Math.sign(vx), 0] : [0, Math.sign(vz)];
  // Latch onto the face: join the ladder at the top.
  latch(g, S, zb, k, ax, az);
  const ids = g.ladders?.get(k);
  const top = ids && ids[ids.length - 1] === zb.id;
  if (ids?.length && !top) return false;            // only the top bug goes over
  const reach = top ? ladderHeight(g, k, ids.length - 1) + S.reachAbove : pileHeight(g, k);
  if (reach < deckHeight(g) * S.climbAt) return false;
  // Over the wall the way the bug was going: the first open tile past it.
  for (let i = 1; i <= 4; i++) {
    const lx = tx + ax * i, lz = tz + az * i;
    if (!g.map.isWalkable(lx, lz)) return false;
    const occ = g.occ[lz * N + lx];
    if (occ) {
      const b = g.buildings.find((o) => o.id === occ);
      if (b?.kind === 'wall') continue;   // a thick wall: keep going over it
      return false;
    }
    const pose = ladderPose(g, zb);
    zb.climb = { k, t: 0, x0: pose ? pose.x : zb.x, z0: pose ? pose.z : zb.z, x1: lx + 0.5, z1: lz + 0.5, h0: Math.min(pose ? pose.y : pileHeight(g, k), S.maxPile) };
    zb.pressK = null;
    zb.ladderK = null;   // off the ladder: once over, it fights inside like any bug
    // Every bug that goes over drags a little of the pile with it.
    const dead = g.piles.get(k) || 0;
    if (dead > 0) g.piles.set(k, Math.max(0, dead - S.spillOnClimb));
    g.emit?.({ type: 'swarmClimb', id: zb.id, x: tx + 0.5, z: tz + 0.5 });
    return true;
  }
  return false;
}

// Feet clear the battlement the whole time the body is over that wall.
// The approach rises to the parapet top; the far side drops only after the
// teeth are behind the bug.
function climbHeight(g, zb, H) {
  const c = zb.climb;
  const crest = H + PARAPET_RISE;
  const N = g.map.size;
  const wx = (c.k % N) + 0.5, wz = ((c.k / N) | 0) + 0.5;
  const dx = c.x1 - c.x0, dz = c.z1 - c.z0;
  const len = Math.hypot(dx, dz) || 1;
  const dirx = dx / len, dirz = dz / len;
  const along = (zb.x - c.x0) * dirx + (zb.z - c.z0) * dirz;
  const wallAt = (wx - c.x0) * dirx + (wz - c.z0) * dirz;
  const reach = 0.95; // tile plus the parapet's outer lip
  if (along >= wallAt - reach && along <= wallAt + reach) return crest;
  if (along < wallAt) {
    const enter = Math.max(0.05, wallAt - reach);
    const u = Math.max(0, Math.min(1, along / enter));
    return (c.h0 || 0) + (crest - (c.h0 || 0)) * u;
  }
  const u = Math.max(0, Math.min(1, (along - (wallAt + reach)) / Math.max(0.05, len - (wallAt + reach))));
  return crest * (1 - u);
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
  let k = zb.climb ? zb.climb.k : zb.ladderK != null ? zb.ladderK : (zb.pressK != null && g.time - zb.pressT <= S.pressHold ? zb.pressK : null);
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
  if (c) return climbHeight(g, zb, H);

  const pose = ladderPose(g, zb);
  if (pose) return pose.y;
  if (zb.fall) return zb.fall.h * (1 - zb.fall.t) * (1 - zb.fall.t);
  // The crowd at the foot stands on the dead.
  return zb.pressK == null ? 0 : Math.min(H, corpseHeight(g, zb.pressK));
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
// A bug pouring through a breach always takes the main field, into the hold.
export const funnels = (g, zb) => !!zb.pour || ((zb.id * 2246822519) >>> 0) % 100 < (swarmRules(g)?.funnelShare ?? 0) * 100;

export function snapLadders(g) {
  return g.ladders?.size ? [...g.ladders].sort((a, b) => a[0] - b[0]).map(([k, ids]) => [k, ...ids]) : [];
}
export function restoreLadders(g, arr) {
  g.ladders = new Map((arr || []).map(([k, ...ids]) => [k, ids]));
}
export function snapPiles(g) {
  return g.piles?.size ? [...g.piles].sort((a, b) => a[0] - b[0]).map(([k, h]) => [k, h]) : [];
}
export function restorePiles(g, arr) {
  g.piles = new Map((arr || []).map(([k, h]) => [k, h]));
}
export { waveTypeAt };
