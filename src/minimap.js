import { TILE } from './config.js';

// Minimap painting and its legibility bar, free of three.js and the DOM so
// `tests/minimap-legibility.test.mjs` can render every level's map in Node
// and hold it to a measurable standard.
//
// The in-match minimap is two stacked canvases: `minimap-base` (the terrain,
// painted once by GameMap.drawMinimap) under `minimap-top` (contacts, the
// shroud, and the markers a commander must never lose — UI.drawMinimap). The
// base is what the shroud dims, so the base is what the bar measures.

// The unexplored-shroud alpha. The 3D fog (FOG_DARKNESS, 0.84) is near-black;
// at map size that read as a blank square on the dark biomes. The minimap is a
// reconnaissance chart, not the fog: unexplored ground is dimmed, never
// blacked out. 0.55 keeps every authored map's worst case (nothing explored)
// at a mean luminance above 50 — the test pins that.
export const MINIMAP_SHROUD = 0.55;
export const MINIMAP_SHROUD_RGB = [1, 2, 5];

// Shadow lift from the live-site QA pass: pull each tile's luminance toward
// a legible floor while keeping its hue, so crag, ground and water stay
// distinct on the dark biomes (the Black Vale, the Howling Depth).
export const MINIMAP_LIFT = 0.2;

// The bar. Mean luminance (0-255 Rec. 709) of the fully-shrouded base must
// reach MINIMAP_MIN_MEAN_LUMA, and fewer than MINIMAP_MAX_DARK_SHARE of its
// pixels may be darker than MINIMAP_DARK_LUMA.
export const MINIMAP_MIN_MEAN_LUMA = 50;
export const MINIMAP_MAX_DARK_SHARE = 0.1;
export const MINIMAP_DARK_LUMA = 20;

// Marker palette for the overlay. Each marker a commander tells apart at a
// glance — sites, hives, your hero, an ally, the camera frame — gets its own
// colour family; the test asserts every pair is far enough apart in CIELAB
// that "which dot is me" is never a guess — under normal vision and under a
// Machado-2009 simulation of protanopia, deuteranopia and tritanopia. The
// previous pink ally (#ff6ec7) sat only ΔE 15.8 from the azure hero under
// protanopia; mint against a deeper azure clears the bar on all three.
export const MINIMAP_MARKERS = {
  site: 0xffd75e,     // gold — founding candidates (rings)
  hive: 0x9500ff,     // violet — living hive nests (diamonds)
  hero: 0x0694f9,     // azure — your hero (white-edged arrow)
  ally: 0x74fba1,     // mint — a co-op partner's hero (circle)
  camera: 0xffffff,   // white — the camera frame (outlined square)
  outline: 0x0b0e13,  // near-black — every marker's contrast outline
};

// The controlled hero remains distinct at both 48- and 384-tile map sizes.
export function drawControlledHero(ctx, { x, z, facing = 0 }, unitsPerPixel) {
  ctx.save();
  ctx.translate(x, z);
  ctx.rotate(Math.PI - facing);
  ctx.scale(unitsPerPixel, unitsPerPixel);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(5.5, 5);
  ctx.lineTo(0, 3);
  ctx.lineTo(-5.5, 5);
  ctx.closePath();
  ctx.strokeStyle = '#0b0e13';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = `#${MINIMAP_MARKERS.hero.toString(16).padStart(6, '0')}`;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

// The silhouettes echo Cinder's low west blast gate and the east gate's
// paired sensor pylons. The symbols retain their distinction in grayscale.
export function drawCinderGate(ctx, { side, x, z }, outline) {
  const shapes = side === 'west'
    ? [[x - 5.5, z - 2, 11, 4]]
    : [[x - 4, z - 4.5, 3, 9], [x + 1, z - 4.5, 3, 9]];
  ctx.fillStyle = outline;
  for (const [left, top, width, height] of shapes) {
    ctx.fillRect(left - 1, top - 1, width + 2, height + 2);
  }
  ctx.fillStyle = '#f4ecd9';
  for (const shape of shapes) ctx.fillRect(...shape);
}

// Every pair of marker colours must sit at least this far apart in CIELAB
// (ΔE76), and each at least this far from the outline it is drawn on. The
// CVD bar is the same distance measured after simulating each deficiency at
// severity 1.0 (dichromacy — the worst case).
export const MINIMAP_MARKER_MIN_DE = 40;
export const MINIMAP_OUTLINE_MIN_DE = 60;
export const MINIMAP_CVD_MIN_DE = 25;

export function hexToRgb(hex) {
  return [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
}

export function rgbToHex(r, g, b) {
  const q = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  return (q(r) << 16) | (q(g) << 8) | q(b);
}

// Rec. 709 luma of an sRGB triple: 0.2126 R + 0.7152 G + 0.0722 B on the
// gamma-encoded values, not the linearised light. Unit-agnostic — it returns
// whatever scale it is given, and both callers rely on that: liftHex feeds it
// the 0..1 floats from hexToRgb (and gets 0..1 back), while luminanceStats
// feeds it raw 0..255 ImageData bytes (and gets 0..255 back, the scale the
// bar above — MINIMAP_MIN_MEAN_LUMA, MINIMAP_DARK_LUMA — is written in).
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

// Barrow's pale ramps blend with the snow at minimap size. Use the existing
// cut mask to give the paved center and edges a contrasting landform color.
// Keep these marks under the ordinary shroud, like every other terrain tile.
function barrowRampColor(field, x, z) {
  const road = (rx, rz) => field.inBounds(rx, rz)
    && field.swRoad[field.idx(rx, rz)]
    && field.isWalkable(rx, rz);
  if (!road(x, z)) return null;
  const neighbors = Number(!!road(x - 1, z)) + Number(!!road(x + 1, z))
    + Number(!!road(x, z - 1)) + Number(!!road(x, z + 1));
  return neighbors >= 3 ? 0xa7754b : 0x554238;
}

// These two authored maps have routes or barriers that blend into their
// surrounding terrain at minimap scale. Use the actual terrain masks so
// the chart never paints a pass through a cliff.
const CINDER_ROAD = 0x805a46;
const BLACK_VALE_CLIFF = 0x41444a;

function cinderWarRoads(field) {
  const tiles = new Set();
  for (const road of field.roadPaths || []) {
    for (const [x, z] of road.pts) {
      for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const tx = x + dx, tz = z + dz;
        if (field.isWalkable(tx, tz)) tiles.add(field.idx(tx, tz));
      }
    }
  }
  return tiles;
}

// Paint the terrain into an RGBA buffer (N×N, row-major, same layout as
// ImageData) using `field.colorOf(tile)`. GameMap puts this straight onto the
// base canvas; the test composites the shroud over it and measures.
export function paintMinimapBase(field) {
  const N = field.size;
  const data = new Uint8ClampedArray(N * N * 4);
  const barrowRamps = field.seed === 20404 && field.terrainKind === 'hills' ? field.swRoad : null;
  const cinderRoads = field.seed === 20303 && field.terrainKind === 'wastes' ? cinderWarRoads(field) : null;
  const blackVale = field.seed === 20505 && field.terrainKind === 'vale';
  for (let z = 0; z < N; z++) {
    for (let x = 0; x < N; x++) {
      const i = field.idx(x, z);
      const ramp = barrowRamps?.[i] ? barrowRampColor(field, x, z) : null;
      const tile = field.tiles[i];
      const routeColor = cinderRoads && (tile === TILE.PATH || cinderRoads.has(i)) ? CINDER_ROAD
        : blackVale && tile === TILE.MOUNTAIN ? BLACK_VALE_CLIFF : null;
      const hex = liftHex(ramp ?? routeColor ?? field.colorOf(tile));
      const o = (z * N + x) * 4;
      data[o] = (hex >> 16 & 255);
      data[o + 1] = (hex >> 8 & 255);
      data[o + 2] = (hex & 255);
      data[o + 3] = 255;
    }
  }
  return { data, width: N, height: N };
}

// Composite the unexplored shroud over an opaque RGBA buffer in place — the
// same flat fill UI.drawMinimap lays over the base before vision cuts holes.
// With nothing explored this is the darkest the minimap ever gets.
export function applyMinimapShroud(image, alpha = MINIMAP_SHROUD, rgb = MINIMAP_SHROUD_RGB) {
  const d = image.data;
  const keep = 1 - alpha;
  for (let o = 0; o < d.length; o += 4) {
    d[o] = keep * d[o] + alpha * rgb[0];
    d[o + 1] = keep * d[o + 1] + alpha * rgb[1];
    d[o + 2] = keep * d[o + 2] + alpha * rgb[2];
    d[o + 3] = 255;
  }
  return image;
}

// Mean luminance and the share of pixels darker than `dark`.
export function luminanceStats(image, dark = MINIMAP_DARK_LUMA) {
  const d = image.data;
  let sum = 0, darkCount = 0, n = 0;
  for (let o = 0; o < d.length; o += 4) {
    const lum = luminance(d[o], d[o + 1], d[o + 2]);
    sum += lum;
    if (lum < dark) darkCount++;
    n++;
  }
  return { meanLuma: sum / n, darkShare: darkCount / n, pixels: n };
}

// Render one map's worst case (base under the full shroud) and measure it.
export function minimapLegibility(field) {
  const base = paintMinimapBase(field);
  const clear = luminanceStats(base);
  applyMinimapShroud(base);
  const shrouded = luminanceStats(base);
  return {
    size: field.size,
    clearMeanLuma: clear.meanLuma,
    meanLuma: shrouded.meanLuma,
    darkShare: shrouded.darkShare,
    passes: shrouded.meanLuma >= MINIMAP_MIN_MEAN_LUMA && shrouded.darkShare < MINIMAP_MAX_DARK_SHARE,
  };
}

// sRGB -> CIELAB (D65), for the marker-distinctness check.
export function hexToLab(hex) {
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const [r, g, b] = hexToRgb(hex).map(lin);
  // Bradford-adapted sRGB matrix (three.js uses the same D65 primaries).
  const x = (r * 0.4123908 + g * 0.3575843 + b * 0.1804808) / 0.95047;
  const y = (r * 0.2126390 + g * 0.7151687 + b * 0.0721923) / 1.0;
  const z = (r * 0.0193308 + g * 0.1191920 + b * 0.9505322) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x), fy = f(y), fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function deltaE76(labA, labB) {
  return Math.hypot(labA[0] - labB[0], labA[1] - labB[1], labA[2] - labB[2]);
}
