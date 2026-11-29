/** Clamp one map axis using the visible ground on either side of the focus. */
export function clampViewAxis(value, before, after, size, pad = 1.2) {
  const cap = size / 2 - pad;
  const lo = Math.min(before, cap), hi = Math.min(after, cap);
  return lo + hi > 0 ? Math.max(lo + pad, Math.min(value, size - hi - pad)) : value;
}
