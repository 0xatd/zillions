// Off-screen hero chip. Pure placement math so the rule is unit-testable
// without a renderer: the caller projects the hero with the camera and passes
// the normalized device coordinates in.

/**
 * Where to pin the hero chip on the screen edge, or null while the hero is on
 * screen (or the viewport is too small to pin anything).
 *
 * `ndc` is the hero's position after `Vector3.project(camera)`. The chip is
 * clamped to a rectangle just inside the viewport: `margin` from every edge,
 * with `inset.top/right/bottom/left` overriding one edge so it clears the HUD
 * lanes. A hero behind the camera projects mirrored, so the direction flips
 * back. `distance` is the hero's ground distance from the camera focus, in
 * tiles; the chip label shows it rounded.
 */
export function heroIndicator(ndc, { width, height, margin = 48, inset = {}, distance = 0, covered = false } = {}) {
  if (!ndc || !(width > 0) || !(height > 0)) return null;
  if (!Number.isFinite(ndc.x + ndc.y + ndc.z)) return null;
  const behind = ndc.z > 1;
  if (!covered && !behind && Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1) return null;
  let dx = ndc.x * width / 2;
  let dy = -ndc.y * height / 2;
  if (behind) { dx = -dx; dy = -dy; }
  // Nothing to point at: the hero sits on the screen center.
  if (Math.hypot(dx, dy) < 8) return null;
  const cx = width / 2, cy = height / 2;
  const roomX = dx > 0 ? cx - (inset.right ?? margin) : dx < 0 ? cx - (inset.left ?? margin) : Infinity;
  const roomY = dy > 0 ? cy - (inset.bottom ?? margin) : dy < 0 ? cy - (inset.top ?? margin) : Infinity;
  if (!(roomX > 0) || !(roomY > 0)) return null;
  const scale = Math.min(roomX / Math.abs(dx), roomY / Math.abs(dy));
  return {
    x: cx + dx * scale,
    y: cy + dy * scale,
    angle: Math.atan2(dy, dx),
    tiles: Math.max(0, Math.round(distance)),
  };
}

/** The chip's distance label: "12 tiles", "1 tile". */
export function tilesLabel(tiles) {
  return `${tiles} ${tiles === 1 ? 'tile' : 'tiles'}`;
}

/**
 * Whether the chip may show at all this frame — the integration gate: a live
 * match seen through the player's own eyes, with nothing covering the field.
 * The hero's own state (dead, absent) is checked by the caller after this.
 */
export function heroChipAllowed({ game, replay, preparing, intro, role, overlayHidden, paused } = {}) {
  return !!game && !game.over && !replay && !preparing && !intro && role !== 'spectator' && !!overlayHidden && !paused;
}
