const MAX_GROUP = 96;
const MODES = new Set(['build', 'upgrade', 'repair', 'rebuild']);

export function fortificationFamily(plot) {
  return plot?.kind === 'wall' ? (plot.gate ? 'gate' : 'wall') : null;
}

// Authored wards can use separate wall and gate plots to keep breaches
// and shutters independent. Match the authored anchor within one colony.
export function authoredWardKey(plot) {
  if (!fortificationFamily(plot) || !plot.wardGate || !plot.wardTiles?.length || !plot.tiles?.length) return null;
  const containsTile = ([x, z]) => plot.wardTiles.some(([wx, wz]) => x === wx && z === wz);
  if (!containsTile(plot.wardGate) || !plot.tiles.every(containsTile)) return null;
  return JSON.stringify([plot.ownerSeat ?? null, plot.expansionSite ?? null, ...plot.wardGate]);
}

export function sharedAuthoredWard(plots) {
  const key = authoredWardKey(plots[0]);
  return plots.length > 1 && key != null && plots.every(plot => authoredWardKey(plot) === key);
}

export function wardLabel(plots) {
  const gate = plots.find(plot => plot.gate);
  return gate?.name?.replace(/ · gate$/i, '') || 'Fortification section';
}

export function validFortificationIds(ids) {
  return Array.isArray(ids) && ids.length >= 2 && ids.length <= MAX_GROUP
    && new Set(ids).size === ids.length && ids.every(id => Number.isSafeInteger(id) && id >= 0);
}

export function normalizeRaiseGroup(command) {
  const { ids, b, mode, cost } = command;
  if (!validFortificationIds(ids) || typeof b !== 'string' || b.length < 1 || b.length > 64
    || !MODES.has(mode) || !Number.isSafeInteger(cost) || cost < 1 || cost > 1e6) return null;
  return { ids: [...ids].sort((a, b) => a - b), b, mode, cost };
}
