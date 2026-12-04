// Deterministic builder planner. No clock and no Math.random: every score
// comes from plot data, the approved set, and the current wave front.
//
// Categories the crew may choose:
//   Economy  — house, farm, mill, mine, Keep (gold payback)
//   Defense  — towers and walls (coverage of the next wave's approach)
//   Troops   — militia, ranger, and sniper camps
//   Workshop — the Auto-Workshop
// Outposts, the Hero Forge, the Motor Pool, and the Airfield stay in the
// game. The player orders those from a plot. The crew does not pick them.
//
// Economy compares gold payback, including an upgrade against a new building.
// The shorter payback wins. Defense prefers the plot nearest the next muster.
// A critical repair inside an approved area outranks new work. Nothing
// outside the approved set is a candidate.

export const BUILDER_CATEGORY = Object.freeze({
  economy: { label: 'Economy', kinds: ['house', 'farm', 'mill', 'mine', 'hq'] },
  defense: { label: 'Defense', kinds: ['tower', 'wall'] },
  troops: { label: 'Troops', kinds: ['camp_militia', 'camp_ranger', 'camp_sniper'] },
  workshop: { label: 'Workshop', kinds: ['workshop'] },
});

const ALL = new Set(Object.keys(BUILDER_CATEGORY));

export function categoryOf(kind) {
  for (const [id, category] of Object.entries(BUILDER_CATEGORY)) {
    if (category.kinds.includes(kind)) return id;
  }
  return null;
}

// Legacy order names still resolve so old saves and commands stay valid.
// They only narrow the four categories; they do not bring removed kinds back.
export function orderScope(order) {
  if (order === 'maintain') return { repairOnly: true, categories: ALL, kinds: null };
  if (order === 'outposts') return { repairOnly: false, categories: new Set(), kinds: new Set() };
  const category = {
    economy: 'economy', prosper: 'economy', houses: 'economy', farms: 'economy', industry: 'economy', keep: 'economy',
    defense: 'defense', fortify: 'defense', towers: 'defense', walls: 'defense',
    troops: 'troops', mobilize: 'troops', camps: 'troops',
    workshop: 'workshop', support: 'workshop',
  }[order];
  const kinds = {
    houses: ['house', 'hq'], farms: ['farm'], industry: ['mill', 'mine'], keep: ['hq'],
    towers: ['tower'], walls: ['wall'],
  }[order];
  if (!category) return { repairOnly: false, categories: ALL, kinds: null };
  return { repairOnly: false, categories: new Set([category]), kinds: kinds ? new Set(kinds) : null };
}

export function scoreOption(option, ctx = {}) {
  const period = ctx.period > 0 ? ctx.period : 40;
  const waveSeconds = ctx.waveSeconds > 0 ? ctx.waveSeconds : period;
  const tier = option.tier || 0;
  const upgrading = option.mode === 'upgrade' || ((option.mode === 'build' || option.mode === 'upgrade') && tier > 0 && option.mode !== 'repair' && option.mode !== 'rebuild');
  const verb = option.mode === 'repair' ? 'Repairing'
    : option.mode === 'rebuild' ? 'Rebuilding'
      : upgrading ? 'Upgrading' : 'Building';
  const name = option.name || option.kind;
  let score = 0;
  let reason = `${verb} ${name}`;
  if (option.mode === 'repair' || option.mode === 'rebuild') {
    const hurt = 1 - Math.max(0, Math.min(1, option.ratio ?? 1));
    score = (option.critical ? 5000 : 180) + (option.critical ? hurt * 200 : 0);
    reason = option.mode === 'rebuild'
      ? `Rebuilding ${name}: it is in ruins`
      : `Repairing ${name}: structure is damaged`;
  } else if (option.category === 'economy' && option.incomeDelta > 0 && option.cost > 0) {
    const seconds = option.cost / (option.incomeDelta / period);
    const waves = Math.max(1, Math.ceil(seconds / waveSeconds));
    score = 100000 / seconds;
    reason = `${verb} ${name}: pays back in ${waves} wave${waves === 1 ? '' : 's'}`;
  } else if (option.category === 'defense') {
    const power = option.dps > 0
      ? option.dps * (1 + (option.range || 8) / 12)
      : Math.max(1, (option.hp || 200) / 500);
    const cover = Number.isFinite(option.cover) ? option.cover : 24;
    const soon = option.threatSoon ? 2 : 1;
    score = power / Math.max(1, option.cost) / (1 + cover / 10) * soon * 900;
    reason = `${verb} ${name}: covers ${option.approach || 'the next wave'}`;
  } else if (option.category === 'troops' && option.production > 0) {
    score = option.production / Math.max(1, option.cost) * 8000;
    const every = option.every || 0;
    reason = `${verb} ${name}: fields a squad every ${every}s`;
  } else if (option.category === 'workshop') {
    score = (option.repairRate || 18) / Math.max(1, option.cost) * 2500;
    reason = `${verb} ${name}: repairs nearby structures`;
  } else score = 10;
  if (option.distance) score -= option.distance * 0.05;
  score -= tier * 2;
  return { score, reason };
}

// Highest score wins. Equal scores keep the lower plot id, so peers agree.
export function pickBuilderPlan(options, ctx = {}) {
  const ranked = (options || []).map((option) => ({ ...option, ...scoreOption(option, ctx) }));
  ranked.sort((a, b) => b.score - a.score || a.id - b.id);
  return ranked[0] || null;
}
