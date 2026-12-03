// Allies man the walls. Troops on Defend with no explicit order spread over
// the defended perimeter: ranged troops up on the rampart decks (boarding
// from the inside, like the castle wall-walk), the rest at posts behind the
// walls and beside the gates. Every side keeps a floor; the rest leans to
// the sides under pressure (bugs near, piles at the wall, open doors,
// breaches). Re-planned on a short sim clock, so losses and arrivals
// rebalance. Sim-only and deterministic: no RNG, no renderer.
import { rampartLayer, deckAt } from './rampart.js';
import { activeBreaches, lostPost, fallbackPosts } from './breach.js';
import { pileHeight } from './swarm.js';

export const MANNING = Object.freeze({
  sectors: 8,        // angular sectors round the Keep
  lean: 0.6,         // share of the free troops sent by pressure (rest by wall length)
  period: 3,         // seconds between re-plans
  deckEvery: 2,      // a deck post every n deck tiles
  enemyReach: 40,    // enemies this close to the Keep weigh on their sector
  minRange: 4,       // troops with at least this range go up on the decks
});

const sectorOf = (home, x, z, S) => {
  const a = Math.atan2(z - home.cz, x - home.cx) + Math.PI;
  return Math.min(S - 1, Math.floor(a / (2 * Math.PI) * S));
};
const angleOf = (home, x, z) => Math.atan2(z - home.cz, x - home.cx);

// Deck posts on the kit rampart: a standing deck tile with an open tile
// inside it (toward the Keep) to board from.
export function kitDeckSlots(g, home) {
  const L = rampartLayer(g);
  if (!L || !home?.alive || L.plot.kind !== 'hq') return [];
  const N = L.N, slots = [];
  for (const s of L.plot.rampart.segments) {
    s.tiles.forEach(([x, z], i) => {
      if (i % MANNING.deckEvery) return;
      const k = z * N + x;
      if (deckAt(g, L, k) < 0) return;
      const vx = home.cx - (x + 0.5), vz = home.cz - (z + 0.5);
      const [dx, dz] = Math.abs(vx) >= Math.abs(vz) ? [Math.sign(vx), 0] : [0, Math.sign(vz)];
      if (!g._safeTile(x + 0.5 + dx, z + 0.5 + dz)) return;
      slots.push({ x, z, dx, dz, id: g.occ[k], height: L.height, climb: 0 });
    });
  }
  return slots;
}

// Pressure per sector: enemies near the hold, swarm piles, open doors,
// breached and battered walls.
export function sectorPressure(g, home, S = MANNING.sectors) {
  const p = new Array(S).fill(0);
  const r2 = MANNING.enemyReach * MANNING.enemyReach;
  for (const z of g.zombies) {
    if (z.dead || z.hp <= 0 || z.def?.air) continue;
    const dx = z.x - home.cx, dz = z.z - home.cz;
    if (dx * dx + dz * dz > r2) continue;
    p[sectorOf(home, z.x, z.z, S)] += 1;
  }
  if (g.piles?.size) {
    const N = g.map.size;
    for (const k of g.piles.keys()) p[sectorOf(home, (k % N) + 0.5, ((k / N) | 0) + 0.5, S)] += 4 * pileHeight(g, k);
  }
  for (const pl of g.plots) {
    if (pl.kind !== 'wall' || pl.ownerSeat !== home.ownerSeat) continue;
    const s = sectorOf(home, pl.cx, pl.cz, S);
    if (pl.gate && pl.gateOpen) p[s] += 3;
    if (pl.ruined && pl.tier > 0) p[s] += 6;
    else if (pl.tier > 0) {
      const st = g.plotHpState(pl);
      if (st.maxHp > 0 && st.hp < st.maxHp * 0.5) p[s] += 2;
    }
  }
  return p;
}

// How many of n troops each sector gets: one each first (while there are
// troops to go round), then the rest by wall length and pressure, never
// more than a sector has posts. Largest remainder; ties to the lower sector.
export function allocate(n, caps, pressure, lean = MANNING.lean) {
  const S = caps.length, out = new Array(S).fill(0);
  const open = caps.map((c, i) => (c > 0 ? i : -1)).filter((i) => i >= 0);
  if (!open.length || n <= 0) return out;
  let left = Math.min(n, caps.reduce((a, b) => a + b, 0));
  if (left >= open.length) for (const i of open) { out[i] = 1; left--; }
  else {
    // Too few to go round: the most pressed sectors first.
    const order = open.slice().sort((a, b) => pressure[b] - pressure[a] || a - b);
    for (let j = 0; j < left; j++) out[order[j]] = 1;
    return out;
  }
  const capSum = open.reduce((a, i) => a + caps[i], 0);
  const pSum = open.reduce((a, i) => a + Math.max(0, pressure[i]), 0);
  while (left > 0) {
    const room = open.filter((i) => out[i] < caps[i]);
    if (!room.length) break;
    const total = left;
    const want = room.map((i) => {
      const w = (1 - lean) * caps[i] / capSum + lean * (pSum > 0 ? Math.max(0, pressure[i]) / pSum : caps[i] / capSum);
      return { i, w };
    });
    const wSum = want.reduce((a, x) => a + x.w, 0) || 1;
    const shares = want.map(({ i, w }) => { const f = total * w / wSum; return { i, base: Math.floor(f), rem: f - Math.floor(f) }; });
    let gave = 0;
    for (const s of shares) { const add = Math.min(s.base, caps[s.i] - out[s.i]); out[s.i] += add; gave += add; }
    left -= gave;
    shares.sort((a, b) => b.rem - a.rem || a.i - b.i);
    for (const s of shares) { if (left <= 0) break; if (out[s.i] < caps[s.i]) { out[s.i]++; left--; gave++; } }
    if (!gave) break;
  }
  return out;
}

// Pick the posts: per sector, the allocated count spread evenly along it.
export function choosePosts(home, posts, pressure, n, S = MANNING.sectors) {
  const by = Array.from({ length: S }, () => []);
  for (const p of posts) by[sectorOf(home, p.x + 0.5, p.z + 0.5, S)].push(p);
  for (const list of by) list.sort((a, b) => angleOf(home, a.x, a.z) - angleOf(home, b.x, b.z));
  const counts = allocate(n, by.map((l) => l.length), pressure);
  const chosen = [];
  by.forEach((list, s) => {
    const c = counts[s];
    for (let j = 0; j < c; j++) chosen.push(list[Math.floor((j + 0.5) * list.length / c)]);
  });
  return chosen;
}

// Troops onto posts with the least walking: both in angle order round the
// Keep, then the rotation with the smallest total squared distance. A troop
// already on a post keeps it when nothing has changed.
export function assignPosts(home, troops, posts) {
  const n = Math.min(troops.length, posts.length);
  if (!n) return [];
  const T = troops.slice().sort((a, b) => angleOf(home, a.x, a.z) - angleOf(home, b.x, b.z) || a.id - b.id).slice(0, n);
  const P = posts.slice().sort((a, b) => angleOf(home, a.x, a.z) - angleOf(home, b.x, b.z));
  let best = 0, bestCost = Infinity;
  for (let r = 0; r < P.length; r++) {
    let c = 0;
    for (let i = 0; i < n; i++) { const p = P[(i + r) % P.length]; c += (T[i].x - p.px) ** 2 + (T[i].z - p.pz) ** 2; if (c >= bestCost) break; }
    if (c < bestCost) { bestCost = c; best = r; }
  }
  return T.map((t, i) => [t, P[(i + best) % P.length]]);
}

// Re-plan one group of Defend troops around their home. Returns false when
// the home has no walls (the caller keeps its ring round the Keep).
export function manWalls(g, home, troops) {
  let ground = g._defensePerimeter(home).map(([x, z]) => ({ x: x - 0.5, z: z - 0.5, px: x, pz: z, ground: true }));
  let decks = kitDeckSlots(g, home).map((d) => ({ ...d, px: d.x + 0.5 + d.dx, pz: d.z + 0.5 + d.dz }));
  if (!ground.length && !decks.length) return false;
  // A breach: the lost stretch's posts are given up. Its troops (and any
  // already fallen back) hold the next line in: the ward that seals the lost
  // wing, else the Keep.
  if (activeBreaches(g).length) {
    const lost = (p) => lostPost(g, p.px, p.pz);
    const ward = fallbackPosts(g);
    const wardAt = new Set(ward.map((p) => `${p.px},${p.pz}`));
    const fallers = troops.filter((u) => u.holdX != null && (lostPost(g, u.holdX, u.holdZ) || wardAt.has(`${u.holdX},${u.holdZ}`)));
    if (fallers.length) {
      const fs = new Set(fallers);
      troops = troops.filter((u) => !fs.has(u));
      for (const u of fallers) if (u.deck) { if (u.deck.climb > 0) u.deck.leave = true; else u.deck = null; }
      const pairs = ward.length ? assignPosts(home, fallers, ward.slice(0, Math.max(fallers.length, 0))) : [];
      const placed = new Set();
      for (const [u, p] of pairs) { u.holdX = p.px; u.holdZ = p.pz; placed.add(u); }
      const rest = fallers.filter((u) => !placed.has(u));
      rest.forEach((u, i) => { [u.holdX, u.holdZ] = g._defendSlot(u, rest.length, i, null, []) });
    }
    ground = ground.filter((p) => !lost(p));
    decks = decks.filter((p) => !lost(p));
  }
  // Without kit decks, a ranger already on an authored wall-walk keeps it.
  if (!decks.length) troops = troops.filter((u) => !u.deck);
  const pressure = sectorPressure(g, home);
  // A ranger up on a deck measures from the tile it boarded from.
  const reach = (u, p) => {
    if (u.def.air) return true;
    const from = u.deck ? { x: u.deck.x + 0.5 + u.deck.dx, z: u.deck.z + 0.5 + u.deck.dz, def: u.def } : u;
    return g._fieldReach(from, p.px, p.pz) !== -1;   // -2: out of the window, may still be reachable
  };
  const ranged = troops.filter((u) => !u.def.air && (u.def.range || 0) >= MANNING.minRange);
  const upTop = decks.length ? ranged.slice(0, decks.length) : [];
  const onDeck = new Set(upTop);
  const below = troops.filter((u) => !onDeck.has(u));
  // Up top: rangers to deck posts.
  const deckPairs = assignPosts(home, upTop, choosePosts(home, decks, pressure, upTop.length));
  const leftover = [];
  for (const [u, d] of deckPairs) {
    if (!reach(u, d)) { leftover.push(u); continue; }
    if (u.deck && u.deck.x === d.x && u.deck.z === d.z) continue;
    if (u.deck?.climb > 0) { u.deck.leave = true; continue; }   // climb down first
    u.deck = { x: d.x, z: d.z, dx: d.dx, dz: d.dz, id: d.id, height: d.height, climb: 0, kit: true };
    u.holdX = d.px; u.holdZ = d.pz;
  }
  for (const u of upTop) if (!deckPairs.some(([v]) => v === u)) leftover.push(u);
  // Below: everyone else to the ground posts and gate posts.
  const rest = [...below, ...leftover];
  if (ground.length) {
    const pairs = assignPosts(home, rest, choosePosts(home, ground, pressure, rest.length));
    const placed = new Set();
    for (const [u, p] of pairs) {
      if (!reach(u, p)) continue;
      if (u.deck && !u.deck.climb) u.deck = null;
      else if (u.deck) { u.deck.leave = true; }
      u.holdX = p.px; u.holdZ = p.pz; placed.add(u);
    }
    rest.forEach((u, i) => { if (!placed.has(u)) [u.holdX, u.holdZ] = g._defendSlot(u, rest.length, i, null, []); });
  } else rest.forEach((u, i) => { [u.holdX, u.holdZ] = g._defendSlot(u, rest.length, i, null, []); });
  return true;
}
