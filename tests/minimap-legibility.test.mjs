// Minimap legibility: every map's minimap must clear a measurable bar.
//
// The in-match minimap is the lifted terrain (src/minimap.js paintMinimapBase,
// the same pixels GameMap.drawMinimap puts on #minimap-base) under the
// unexplored shroud. This renders each level offscreen — no canvas, no
// three.js — composites the full shroud (the darkest the map ever gets, before
// the hero has explored anything) and holds it to:
//   mean luminance >= 50  and  < 10% of pixels darker than 20.
// It also pins the marker palette: sites, hives, your hero, an ally and the
// camera frame must each be their own colour, far from each other and from
// the outline they are drawn on, so "which dot is me" is never a guess.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, LABYRINTH_LEVELS, levelById, galaxyWorldKind } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import {
  MINIMAP_SHROUD, MINIMAP_MIN_MEAN_LUMA, MINIMAP_MAX_DARK_SHARE, MINIMAP_DARK_LUMA,
  MINIMAP_MARKERS, MINIMAP_MARKER_MIN_DE, MINIMAP_OUTLINE_MIN_DE,
  paintMinimapBase, applyMinimapShroud, luminanceStats, liftHex, hexToRgb, luminance, hexToLab, deltaE76,
} from '../src/minimap.js';

const MAPS = [
  ...LEVELS.map((l) => ({ id: l.id, name: l.name, level: l })),
  ...LABYRINTH_LEVELS.map((l) => ({ id: l.id, name: l.name, level: l })),
  // The galaxy past the authored front: every world kind in the 8-planet cycle
  // (standard, holdout, derelict) with its hue-shifted palettes.
  ...[6, 7, 8, 9, 10, 11, 12, 13].map((id) => ({ id, name: `Galaxy ${id} (${galaxyWorldKind(id)})`, level: levelById(id) })),
];

function render(level) {
  const l = level;
  const field = new TerrainField(l.seed, l.theme, { size: l.size, nests: l.nests });
  const base = paintMinimapBase(field);
  const copy = () => ({ data: new Uint8ClampedArray(base.data), width: base.width, height: base.height });
  const vision = luminanceStats(copy(), MINIMAP_DARK_LUMA);
  // Explored-but-unseen ground lifts the shroud to half (UI.drawMinimap's
  // destination-out at globalAlpha 0.5); unexplored ground wears it whole.
  const explored = luminanceStats(applyMinimapShroud(copy(), MINIMAP_SHROUD * 0.5), MINIMAP_DARK_LUMA);
  const unexplored = luminanceStats(applyMinimapShroud(copy(), MINIMAP_SHROUD), MINIMAP_DARK_LUMA);
  return { vision, explored, unexplored };
}

const pct = (v) => `${(v * 100).toFixed(1)}%`;

for (const { id, name, level } of MAPS) {
  test(`minimap clears the legibility bar: ${name}`, (t) => {
    const s = render(level);
    const line = `mean luma vision ${s.vision.meanLuma.toFixed(1)} / explored ${s.explored.meanLuma.toFixed(1)} / unexplored ${s.unexplored.meanLuma.toFixed(1)}; darker than ${MINIMAP_DARK_LUMA}: ${pct(s.unexplored.darkShare)}`;
    // The numbers go to the test log so a PR can quote them per map.
    t.diagnostic(line);
    assert.ok(s.unexplored.meanLuma >= MINIMAP_MIN_MEAN_LUMA,
      `${name}: unexplored minimap mean luminance ${s.unexplored.meanLuma.toFixed(1)} is below ${MINIMAP_MIN_MEAN_LUMA} (${line})`);
    assert.ok(s.unexplored.darkShare < MINIMAP_MAX_DARK_SHARE,
      `${name}: ${pct(s.unexplored.darkShare)} of unexplored minimap pixels are darker than ${MINIMAP_DARK_LUMA} (bar: under ${pct(MINIMAP_MAX_DARK_SHARE)})`);
    // The three fog states stay visibly distinct on every map: live ground is
    // brighter than remembered ground, which is brighter than the shroud.
    assert.ok(s.vision.meanLuma - s.explored.meanLuma >= 10 && s.explored.meanLuma - s.unexplored.meanLuma >= 10,
      `${name}: fog states too close to tell apart (${line})`);
  });
}

test('minimap markers are distinct colours, each far from its outline', (t) => {
  const names = ['site', 'hive', 'hero', 'ally', 'camera'];
  const labs = Object.fromEntries(Object.entries(MINIMAP_MARKERS).map(([k, v]) => [k, hexToLab(v)]));
  for (const a of names) {
    const d = deltaE76(labs[a], labs.outline);
    t.diagnostic(`${a} vs outline: dE ${d.toFixed(1)}`);
    assert.ok(d >= MINIMAP_OUTLINE_MIN_DE, `${a} marker is only dE ${d.toFixed(1)} from its outline (bar ${MINIMAP_OUTLINE_MIN_DE})`);
    for (const b of names) {
      if (a >= b) continue;
      const de = deltaE76(labs[a], labs[b]);
      t.diagnostic(`${a} vs ${b}: dE ${de.toFixed(1)}`);
      assert.ok(de >= MINIMAP_MARKER_MIN_DE, `${a} and ${b} markers are only dE ${de.toFixed(1)} apart (bar ${MINIMAP_MARKER_MIN_DE})`);
    }
  }
});

test('liftHex brightens dark tiles most and leaves white alone', () => {
  const lum = (hex) => luminance(...hexToRgb(hex));
  assert.equal(liftHex(0xffffff), 0xffffff);
  assert.ok(lum(liftHex(0x000000)) > 0.18, 'black lifts to a legible floor');
  const dark = 0x203040, light = 0xc0d0e0;
  assert.ok(lum(liftHex(dark)) - lum(dark) > lum(liftHex(light)) - lum(light), 'dark tiles gain more than light ones');
  // Hue survives: the lifted colour keeps the channel order of the original.
  const [r, g, b] = hexToRgb(dark), [lr, lg, lb] = hexToRgb(liftHex(dark));
  assert.ok(lr < lg && lg < lb, 'channel order preserved');
});
