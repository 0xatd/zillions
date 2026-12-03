// The street fight. When a kit wall tile or door goes down, the swarm near
// it stops climbing and pours through the gap into the hold (the main flow
// field leads it to the Keep and the buildings inside), the troops posted on
// the lost stretch fall back to the next inner line, and a shut ward gate
// seals a lost wing off from the rest of the hold.
//
// Districts come from the plan, not new data: the core is everything the
// Keep reaches without crossing a wall plot or an inner (ward) gate; a wing
// is what lies behind one ward gate. A map without ward gates has only a
// core: its fallback is the Keep. Pure sim: no RNG, no renderer.
import { swarmRules } from './swarm.js';

export const BREACH = { pourRadius: 16, fallRadius: 10, max: 12 };

const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// core: Uint8Array (1 = core); wing: Int32Array (ward gate plot id, 0 = none).
// Cached: a pure function of the plan, so a restored game rebuilds the same.
export function districts(g) {
  if (g._districts !== undefined) return g._districts;
  const N = g.map.size, walls = g.plots.filter((p) => p.kind === 'wall' && p.tiles?.length);
  const wards = walls.filter((p) => p.role === 'inner' && p.gate);
  if (!walls.length || !g.hq) return (g._districts = null);
  const block = new Uint8Array(N * N);
  for (const p of walls) for (const [x, z] of p.tiles) block[z * N + x] = 1;
  const fill = (starts, mark, val, cap) => {
    const q = [];
    for (const k of starts) if (!block[k] && !mark[k] && g.map.isWalkable(k % N, (k / N) | 0)) { mark[k] = val; q.push(k); }
    let n = q.length;
    while (q.length) {
      const k = q.pop(), x = k % N, z = (k / N) | 0;
      for (const [dx, dz] of NB) {
        const nx = x + dx, nz = z + dz, nk = nz * N + nx;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N || block[nk] || mark[nk] || !g.map.isWalkable(nx, nz)) continue;
        mark[nk] = val; q.push(nk);
        if (++n > cap) return -1;
      }
    }
    return n;
  };
  const cap = (N * N) >> 2;                       // an open plan leaks: no districts
  const core = new Uint8Array(N * N);
  // Seed from the open ground round the Keep.
  const hs = [];
  for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) hs.push(((g.hq.cz | 0) + dz) * N + (g.hq.cx | 0) + dx);
  if (fill(hs, core, 1, cap) <= 0) return (g._districts = null);
  // A wing is named for the first ward gate that opens on it; a wing more
  // than one gate opens on (round the back of the core) lists them all, and
  // is sealed only when every one is shut.
  const wing = new Int32Array(N * N), gates = new Map();
  for (const w of wards) {
    const [gx, gz] = w.gate;
    const starts = NB.map(([dx, dz]) => (gz + dz) * N + gx + dx).filter((k) => !core[k] && !block[k]);
    const known = starts.map((k) => wing[k]).find((v) => v);
    if (known) { gates.get(known).push(w); continue; }
    const seen = new Uint8Array(N * N);
    if (fill(starts, seen, 1, cap) <= 0) continue;
    for (let k = 0; k < N * N; k++) if (seen[k] && !wing[k]) wing[k] = w.id;
    gates.set(w.id, [w]);
  }
  return (g._districts = { core, wing, wards, gates });
}

// Which district a point is in: 'core', a ward gate plot id, or null (outside).
export function districtAt(g, x, z) {
  const D = districts(g);
  if (!D) return null;
  const k = (z | 0) * g.map.size + (x | 0);
  return D.core[k] ? 'core' : D.wing[k] || null;
}
// The district a wall tile opens into (its inside neighbour).
function insideOf(g, x, z) {
  for (const [dx, dz] of NB) { const d = districtAt(g, x + dx, z + dz); if (d) return d; }
  return null;
}

export const activeBreaches = (g) => g.breaches || [];
// The ward gates that seal a wing (all must be shut to seal it).
export const wingGates = (g, wing) => districts(g)?.gates.get(wing) || [];

// A kit wall tile or door fell to the horde.
export function noteBreach(g, b) {
  const plot = g.plots.find((p) => p.id === b.plotId);
  if (b.kind !== 'wall' || !plot?.tiles) return null;
  if (!g.breaches) g.breaches = [];
  const into = insideOf(g, b.x, b.z);
  const br = { x: b.x, z: b.z, t: g.time, plot: plot.id, into: into == null ? 0 : into === 'core' ? -1 : into };
  g.breaches.push(br);
  if (g.breaches.length > BREACH.max) g.breaches.shift();
  return br;
}

// Each tick: a breach the builders closed is over; bugs near an open one
// let go of the walls and pour through.
export function updateBreaches(g) {
  if (!g.breaches?.length) return;
  const N = g.map.size;
  g.breaches = g.breaches.filter((b) => !g.occ[b.z * N + b.x]);
  if (!g.breaches.length || !swarmRules(g)) return;
  const R2 = BREACH.pourRadius * BREACH.pourRadius;
  const near = (x, z) => g.breaches.some((b) => (b.x + 0.5 - x) ** 2 + (b.z + 0.5 - z) ** 2 <= R2);
  // Ladders near the gap come down whole: the bugs climb off, unhurt.
  if (g.ladders) for (const [k, ids] of [...g.ladders].sort((a, b) => a[0] - b[0])) {
    if (!near(k % N + 0.5, ((k / N) | 0) + 0.5)) continue;
    for (const id of ids) { const zb = g.zombies.find((z) => z.id === id); if (zb) zb.ladderK = null; }
    g.ladders.delete(k);
  }
  for (const zb of g.zombies) {
    if (zb.dead || !zb.swarm || zb.pour || zb.climb) continue;
    if (near(zb.x, zb.z)) { zb.pour = 1; zb.ladderK = null; zb.pressK = null; }
  }
}

// Posts the troops must give up: on a lost wing, or near a breach into the core.
export function lostPost(g, x, z) {
  for (const b of activeBreaches(g)) {
    if (b.into > 0 && districtAt(g, x, z) === b.into) return true;
    if (b.into <= 0 && (b.x + 0.5 - x) ** 2 + (b.z + 0.5 - z) ** 2 <= BREACH.fallRadius ** 2) return true;
  }
  return false;
}
// The next line in: posts on the core side of the ward that seals a lost
// wing. Empty when only the core is breached (the fallback is the Keep).
export function fallbackPosts(g) {
  const D = districts(g);
  if (!D) return [];
  const lost = new Set(activeBreaches(g).filter((b) => b.into > 0).map((b) => b.into));
  const posts = [];
  for (const w of [...lost].flatMap((id) => D.gates.get(id) || [])) {
    const [gx, gz] = w.gate;
    const tiles = [...w.tiles].sort((a, b) => Math.hypot(a[0] - gx, a[1] - gz) - Math.hypot(b[0] - gx, b[1] - gz));
    tiles.forEach(([x, z], i) => {
      if (i % 2) return;
      for (const [dx, dz] of NB) {
        const nx = x + dx, nz = z + dz;
        if (D.core[nz * g.map.size + nx] && g._safeTile(nx + 0.5, nz + 0.5)) { posts.push({ x: nx, z: nz, px: nx + 0.5, pz: nz + 0.5, ground: true, ward: w.id }); break; }
      }
    });
  }
  return posts;
}
export const snapBreaches = (g) => (g.breaches || []).map((b) => [b.x, b.z, b.t, b.plot, b.into]);
export function restoreBreaches(g, arr) {
  g.breaches = (arr || []).map(([x, z, t, plot, into]) => ({ x, z, t, plot, into }));
}
