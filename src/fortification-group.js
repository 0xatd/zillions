const MAX_GROUP = 96;
const MODES = new Set(['build', 'upgrade', 'repair', 'rebuild']);

export function fortificationFamily(plot) {
  return plot?.kind === 'wall' ? (plot.gate ? 'gate' : 'wall') : null;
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
