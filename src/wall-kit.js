// The shared wall and tower kit. A level opts in with `wallKit: '<key>'`
// (optionally `wallKitModes: [...]` to scope it to some modes); its city plan
// then gets rampart walks, ramps, blast-door gates, kit towers and the kit's
// survival economy and wave plan. Pure data and pure functions: no RNG, no
// renderer, safe to import from the sim.

export const WALL_KITS = {
  bulkhead: {
    key: 'bulkhead',
    name: 'Bulkhead',
    // Rampart walk: deck height in tiles, the reach a hero gains up there,
    // and ramp placement along each wall section.
    rampart: { height: 2.2, heroRange: 1.5, rampsPerSection: 2, rampOffset: 6.5 },
    // Every gate is a blast door. Outer gates open shut; ward gates open.
    doors: {
      startOpen: { rampart: false, outer: false, inner: true },
      tiers: [
        { name: 'Blast Door', hpMult: 1, cost: 0 },
        { name: 'Reinforced Blast Door', hpMult: 1.8, cost: 40 },
        { name: 'Siege Blast Door', hpMult: 2.8, cost: 75 },
      ],
    },
    // Survival on a kit map: gold from kills only, spent on the walls.
    survival: { income: 0, killGold: 1.6 },
    // The wave plan, cycled from the seed. A wave is a shared window of
    // wavePeriod seconds: every hive muster inside it carries the same number
    // and type. Every fifth wave brings a boss, on top of the threat bosses.
    waves: ['mixed', 'swarm', 'spitter', 'chewer'],
    wavePeriod: 45,
    // How the horde reads the walls: chewing a section costs this many open
    // tiles of walking, so an open door anywhere near draws the column to it.
    flow: { wallCost: 140 },
    // Swarm surges, for a level whose wave plan names one (kitWaves). The
    // surge comes from a ring round the hold; most of it reads the walls as
    // nearly open ground (wallCost) and goes straight at the nearest stretch,
    // the funnelShare still hunts the open doors. At the wall the bugs heap
    // up: each living bug pressing a wall tile adds `live` to its pile (and
    // liveNeighbor to the tiles beside), each one killed at the foot adds
    // `corpse` that rots at `decay` a second. A pile at the deck
    // (climbAt x deck height) lets the pressing bugs climb over.
    swarm: {
      wallCost: 4, funnelShare: 0.3, ring: [34, 44],
      live: 0.15, liveNeighbor: 0.05, corpse: 0.14, decay: 0.006,
      maxDead: 2.4, maxPile: 3.0, maxPiles: 96, corpseReach: 1.6,
      climbAt: 1, climbTime: 1.4, spillOnClimb: 0.04, pressHold: 0.6,
      // Living ladders: one rung per latched bug, the top one reaching a
      // little above itself; a broken chain drops everything above it.
      rung: 0.15, rungDraw: 0.2, ladderMax: 18, reachAbove: 0.4, fallStun: 0.9, fallTime: 0.45,
      // A surge is a flood: this many bugs across the nests per wave, never
      // more than maxBugs alive at once.
      surgeBugs: 720, maxBugs: 1200,
      // Night surges: every `every`th surge (from the first) comes in the
      // dark, fading in over `fade` s; flares go up over the worst press.
      night: { every: 2, fade: 5, flareEvery: 6, flareLife: 7, maxFlares: 4 },
    },
    // The kit's pieces. A plan never has to ask for these: the join a tile
    // makes with its neighbours (wallJoin) picks the piece, and a plot's own
    // tags (piece, crossing) pick the rest. Any level's walls use them.
    pieces: {
      // A wall laid on a diagonal is a 4-connected staircase in the sim; the
      // art fills each step with one canted face so it reads as one run.
      angled: { label: 'Angled run' },
      // A free end: a capped stub-tower and a lamp, never a raw cut face.
      endCap: { label: 'End cap', rise: 0.55, width: 1.5 },
      // Where three or four runs meet: a raised hub over the crossing.
      tee: { label: 'T junction', rise: 0.7, width: 1.7 },
      cross: { label: 'Cross junction', rise: 0.85, width: 1.9 },
      // A parapet along a cliff lip: low, because the cliff is the height.
      // Where the cliff closes the line with no wall at all, the land is the
      // wall (the plan leaves the gap; rock is impassable to everyone).
      cliffEdge: { label: 'Cliff parapet', heightMult: 0.62, cliffIsWall: true },
      // A wall on a slope keeps its deck at a fixed height over its own tile
      // (the walk follows the ground), and drops a footing skirt to the low
      // corner so it never floats on the downhill side.
      stepped: { label: 'Stepped run', minStep: 0.08 },
      // Gates over water. Same door rules, art and tiers as any gate; the
      // passage is a deck over the river or a raised causeway through it.
      bridgeGate: { label: 'Bridge gate' },
      causewayGate: { label: 'Causeway gate' },
    },
  },
};

// The join a wall tile makes with its 4-neighbours: 'post' (alone), 'end',
// 'run' (straight), 'corner', 'angled' (a step of a diagonal staircase),
// 'tee' or 'cross'. `has(x, z)` says whether a tile is wall. Pure.
export function wallJoin(has, x, z) {
  const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dz]) => has(x + dx, z + dz));
  if (n.length === 0) return 'post';
  if (n.length === 1) return 'end';
  if (n.length === 3) return 'tee';
  if (n.length === 4) return 'cross';
  const [[ax, az], [bx, bz]] = n;
  if (ax === -bx && az === -bz) return 'run';
  // A corner next to another corner is a step of a diagonal staircase.
  const bent = (px, pz) => {
    const m = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dz]) => has(px + dx, pz + dz));
    return m.length === 2 && (m[0][0] !== -m[1][0] || m[0][1] !== -m[1][1]);
  };
  return bent(x + ax, z + az) || bent(x + bx, z + bz) ? 'angled' : 'corner';
}

// The piece a wall tile is drawn as, from its join and its plot's tags.
export function wallPiece(has, x, z, plot) {
  const join = wallJoin(has, x, z);
  if (join === 'end' || join === 'post') return 'endCap';
  if (join === 'tee' || join === 'cross') return join;
  if (join === 'angled') return 'angled';
  if (plot?.piece === 'cliffEdge') return 'cliffEdge';
  return join;
}

// The gate piece for a plot: a crossing over water, or a plain gate.
export function gatePiece(plot) {
  if (!plot?.gate) return null;
  return plot.crossing === 'bridge' ? 'bridgeGate' : plot.crossing === 'causeway' ? 'causewayGate' : 'gate';
}

export const WAVE_TYPES = {
  mixed: { key: 'mixed', label: 'Mixed', mix: null, size: 1 },
  swarm: { key: 'swarm', label: 'Swarmers', mix: { runner: 1 }, size: 1.35 },
  spitter: { key: 'spitter', label: 'Spitters', mix: { spitter: 0.65, walker: 0.35 }, size: 0.9 },
  chewer: { key: 'chewer', label: 'Wall-chewers', mix: { sieger: 0.7, breaker: 0.3 }, size: 0.5 },
  // Opt-in (a level's kitWaves): skitters from every side, heaping at the
  // walls until they climb them.
  surge: { key: 'surge', label: 'Swarm surge', mix: { skitter: 1 }, size: 1.7, surround: true },
};

// Every map takes the default kit unless its level data says wallKit: false.
// The full kit (player doors, kill-gold, typed waves, the funnel) runs where a
// level names a kit for that mode. Everywhere else gets the kit's frame: the
// bulkhead walls, gates, towers, rampart walk, rubble and repair, with the
// mode's own gate rules, economy and waves left alone.
export const DEFAULT_WALL_KIT = 'bulkhead';
const frames = new Map();
export function frameKit(kit) {
  if (!frames.has(kit)) frames.set(kit, Object.freeze({ ...kit, frame: true, doors: null, survival: null, waves: null, wavePeriod: 0, flow: null, swarm: null }));
  return frames.get(kit);
}
export function levelKit(level, mode) {
  if (!level || level.wallKit === false) return null;
  const kit = WALL_KITS[level.wallKit ?? DEFAULT_WALL_KIT];
  if (!kit) return null;
  // Only a level that names its kit runs the kit's rules; the default is
  // the frame everywhere, so each mode keeps its own economy and waves.
  const full = !!level.wallKit && (!level.wallKitModes || level.wallKitModes.includes(mode));
  return full ? kit : frameKit(kit);
}
export const gameKit = (g) => levelKit(g?.level, g?.mode);

// The type of wave number n (1-based) for a game: a fixed cycle, turned by
// the seed so two runs on one map do not open alike. No RNG is consumed.
// A level may name its own plan (kitWaves) over the kit's, e.g. to add surges.
export function kitWaveList(g) {
  const kit = gameKit(g);
  if (!kit?.waves?.length) return [];
  return Array.isArray(g?.level?.kitWaves) && g.level.kitWaves.length ? g.level.kitWaves : kit.waves;
}
export function waveTypeAt(g, n) {
  const list = kitWaveList(g);
  if (!list.length) return WAVE_TYPES.mixed;
  const turn = Math.abs((g.rngSeed | 0) * 7 + (g.levelId | 0)) % list.length;
  return WAVE_TYPES[list[(Math.max(0, n - 1) + turn) % list.length]] || WAVE_TYPES.mixed;
}

// The shared wave a game is in: 0 before the first window closes, then one
// number per wavePeriod since the Keep rose. Pure time math, no RNG.
export function waveIndexAt(g) {
  const kit = gameKit(g);
  if (!kit?.wavePeriod) return 0;
  return Math.floor(waveElapsed(g) / kit.wavePeriod + 1e-9);
}

export function waveElapsed(g) {
  return Math.max(0, (g.time || 0) - (g.foundedAt ?? 0));
}

export function doorTier(kit, plot) {
  const tiers = kit?.doors?.tiers || [];
  return tiers[Math.max(0, Math.min(tiers.length - 1, plot?.doorTier | 0))] || { hpMult: 1 };
}
