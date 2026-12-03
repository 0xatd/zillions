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
  },
};

export const WAVE_TYPES = {
  mixed: { key: 'mixed', label: 'Mixed', mix: null, size: 1 },
  swarm: { key: 'swarm', label: 'Swarmers', mix: { runner: 1 }, size: 1.35 },
  spitter: { key: 'spitter', label: 'Spitters', mix: { spitter: 0.65, walker: 0.35 }, size: 0.9 },
  chewer: { key: 'chewer', label: 'Wall-chewers', mix: { sieger: 0.7, breaker: 0.3 }, size: 0.5 },
};

// Every map takes the default kit unless its level data says wallKit: false.
// The full kit (player doors, kill-gold, typed waves, the funnel) runs where a
// level names a kit for that mode. Everywhere else gets the kit's frame: the
// bulkhead walls, gates, towers, rampart walk, rubble and repair, with the
// mode's own gate rules, economy and waves left alone.
export const DEFAULT_WALL_KIT = 'bulkhead';
const frames = new Map();
export function frameKit(kit) {
  if (!frames.has(kit)) frames.set(kit, Object.freeze({ ...kit, frame: true, doors: null, survival: null, waves: null, wavePeriod: 0, flow: null }));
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
export function waveTypeAt(g, n) {
  const kit = gameKit(g);
  if (!kit?.waves?.length) return WAVE_TYPES.mixed;
  const list = kit.waves;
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
