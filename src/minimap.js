// Minimap painting, free of three.js and the DOM so tooling and tests can
// render the same pixels the browser puts on the base canvas.
//
// The in-match minimap is two stacked canvases: `minimap-base` (the terrain,
// painted once by GameMap.drawMinimap) under `minimap-top` (contacts, the
// shroud, and the markers a commander must never lose — UI.drawMinimap). The
// base is what the shroud dims, so the base is what any legibility bar
// measures.

// The minimap's own unexplored-shroud alpha. The 3D fog (FOG_DARKNESS, 0.84)
// is near-black; at map size that read as a blank square on the dark biomes.
export const MINIMAP_SHROUD = 0.74;
export const MINIMAP_SHROUD_RGB = [1, 2, 5];

// Shadow lift from the live-site QA pass: pull each tile's luminance toward
// a legible floor while keeping its hue, so crag, ground and water stay
// distinct on the dark biomes (the Black Vale, the Howling Depth).
export const MINIMAP_LIFT = 0.2;

export function hexToRgb(hex) {
  return [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
}

export function rgbToHex(r, g, b) {
  const q = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  return (q(r) << 16) | (q(g) << 8) | q(b);
}

// Rec. 709 luminance of an sRGB triple in 0..1.
export function luminance(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Lift a tile colour toward a legible floor without shifting its hue: the
// gain lifts luminance by MINIMAP_LIFT * (1 - lum)², so black rises most and
// white is untouched. Pure black has no hue to keep and becomes the floor grey.
export function liftHex(hex, lift = MINIMAP_LIFT) {
  const [r, g, b] = hexToRgb(hex);
  const lum = luminance(r, g, b);
  const lifted = lum + lift * (1 - lum) * (1 - lum);
  if (lum <= 1e-4) return rgbToHex(lifted, lifted, lifted);
  const k = lifted / lum;
  return rgbToHex(Math.min(1, r * k), Math.min(1, g * k), Math.min(1, b * k));
}

// Paint the terrain into an RGBA buffer (N×N, row-major, same layout as
// ImageData) using `field.colorOf(tile)`. GameMap puts this straight onto the
// base canvas. Colours are handled as sRGB throughout: the previous painter
// read them through THREE.Color, which converts to linear on setHex, so the
// lifted values were written to the canvas as if they were sRGB and every map
// came out DARKER than its palette (Greenfall 147 → 96 mean luminance).
export function paintMinimapBase(field) {
  const N = field.size;
  const data = new Uint8ClampedArray(N * N * 4);
  for (let z = 0; z < N; z++) {
    for (let x = 0; x < N; x++) {
      const hex = liftHex(field.colorOf(field.tiles[field.idx(x, z)]));
      const o = (z * N + x) * 4;
      data[o] = (hex >> 16 & 255);
      data[o + 1] = (hex >> 8 & 255);
      data[o + 2] = (hex & 255);
      data[o + 3] = 255;
    }
  }
  return { data, width: N, height: N };
}
