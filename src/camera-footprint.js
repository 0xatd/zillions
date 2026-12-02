// Keep the camera's focus on the map by the ground the viewport actually shows
// either side of it. Measured, not estimated: the far corners of a tilted view
// reach much further than half a view.
export function clampViewAxis(value, before, after, size, pad = 1.2, minimumTravel = 0) {
  // Nothing measured (first frame, non-perspective camera, a corner ray that
  // missed the ground): the hard clamp still applies, so the focus can never
  // leave the map just because the measurement was unavailable.
  if (!(before + after > 0)) return Math.max(pad, Math.min(value, size - pad));
  // The view already covers the whole map: park the focus in the middle.
  if (!minimumTravel && before + after >= size - 2 * pad) return size / 2;
  // Cap each side at a third of the map. A zoomed-out view (camDist 95 on a
  // 200-tile map shows ~46 tiles behind and ~88 ahead of the focus) must still
  // let the focus reach the middle third, or a hero near an edge can never be
  // recentered. Past the cap the view may overhang the border; that is the
  // trade — reachability beats a closed edge.
  // Compact arenas can reserve travel even when the view covers the map.
  const cap = Math.min(size / 3, Math.max(0, (size - minimumTravel) / 2 - pad));
  const lo = Math.min(before, cap), hi = Math.min(after, cap);
  return Math.max(lo + pad, Math.min(value, size - hi - pad));
}
