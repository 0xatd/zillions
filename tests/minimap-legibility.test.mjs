// Minimap legibility: every map's minimap must clear a measurable bar.
//
// The in-match minimap is the lifted terrain (src/minimap.js paintMinimapBase,
// the same pixels GameMap.drawMinimap puts on #minimap-base) under the
// unexplored shroud. This renders each level offscreen — no canvas, no
// three.js — composites the full shroud (the darkest the map ever gets, before
// the hero has explored anything) and holds it to:
//   mean luminance >= 50  and  < 10% of pixels darker than 20.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, LABYRINTH_LEVELS, levelById, galaxyWorldKind } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import {
  MINIMAP_SHROUD, MINIMAP_MIN_MEAN_LUMA, MINIMAP_MAX_DARK_SHARE, MINIMAP_DARK_LUMA,
  paintMinimapBase, applyMinimapShroud, luminanceStats,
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
