// Minimap legibility: every map's minimap must clear a measurable bar.
//
// The in-match minimap is the lifted terrain (src/minimap.js paintMinimapBase,
// the same pixels GameMap.drawMinimap puts on #minimap-base) under the
// unexplored shroud. This renders each level offscreen — no canvas, no
// three.js — composites the full shroud (the darkest the map ever gets, before
// the hero has explored anything) and holds it to:
//   mean luminance >= 50  and  < 10% of pixels darker than 20.
// The old painter (linear-sRGB values pushed straight onto the canvas, no
// lift) put the Black Vale at a mean of 22.4 with 14.9% of pixels darker than
// 20 — the dark biomes were the failure, and they are the ones to watch.
// It also pins the marker palette: sites, hives, your hero, an ally and the
// camera frame must each be their own colour, far from each other and from
// the outline they are drawn on, so "which dot is me" is never a guess — for
// normal vision and under Machado-2009 simulations of protanopia,
// deuteranopia and tritanopia (severity 1.0, i.e. dichromacy).
import test from 'node:test';
import assert from 'node:assert/strict';
import { TILE, LEVELS, LABYRINTH_LEVELS, GALAXY_WORLD_KINDS, levelById, galaxyWorldKind } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import {
  MINIMAP_SHROUD, MINIMAP_MIN_MEAN_LUMA, MINIMAP_MAX_DARK_SHARE, MINIMAP_DARK_LUMA,
  MINIMAP_MARKERS, MINIMAP_MARKER_MIN_DE, MINIMAP_OUTLINE_MIN_DE, MINIMAP_CVD_MIN_DE,
  drawControlledHero, paintMinimapBase, applyMinimapShroud, luminanceStats, liftHex, hexToRgb, luminance, hexToLab, deltaE76,
} from '../src/minimap.js';

// The galaxy past the authored front: ids are LEVELS.length + 1 .., and the
// world kind repeats on an 8-planet cycle (galaxyWorldKind: cycle = n % 8 —
// five standard worlds, two holdouts, one derelict). One full cycle from the
// first galaxy id therefore samples every kind; the test below asserts that
// so a change to the cycle length fails here instead of sampling silently short.
const GALAXY_KIND_CYCLE = 8;
const GALAXY_SAMPLE_IDS = Array.from({ length: GALAXY_KIND_CYCLE }, (_, i) => LEVELS.length + 1 + i);

const MAPS = [
  ...LEVELS.map((l) => ({ id: l.id, name: l.name, level: l })),
  ...LABYRINTH_LEVELS.map((l) => ({ id: l.id, name: l.name, level: l })),
  ...GALAXY_SAMPLE_IDS.map((id) => ({ id, name: `Galaxy ${id} (${galaxyWorldKind(id)})`, level: levelById(id) })),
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

test('the galaxy sample covers every world kind', (t) => {
  const kinds = new Set(GALAXY_SAMPLE_IDS.map((id) => galaxyWorldKind(id)));
  t.diagnostic(`sampled ids ${GALAXY_SAMPLE_IDS.join(', ')}: kinds ${[...kinds].sort().join(', ')}`);
  for (const kind of Object.keys(GALAXY_WORLD_KINDS)) {
    assert.ok(kinds.has(kind), `galaxy sample ${GALAXY_SAMPLE_IDS.join('..')} never reaches a '${kind}' world — the ${GALAXY_KIND_CYCLE}-planet cycle in galaxyWorldKind moved`);
  }
});

// Machado, Oliveira & Fernandes (2009), "A Physiologically-based Model for
// Simulation of Color Vision Deficiency", IEEE TVCG 15(6), Table 1 — the
// severity-1.0 matrices (dichromacy, the worst case). They act on linear sRGB.
const MACHADO_2009_SEVERITY_1 = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
};

// What a commander with that deficiency sees: sRGB -> linear -> matrix ->
// clamp -> back to an 8-bit sRGB hex, the same rounding a canvas would show.
function simulateCvd(hex, matrix) {
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const enc = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  const rgb = hexToRgb(hex).map(lin);
  const q = (v) => Math.max(0, Math.min(255, Math.round(enc(Math.max(0, Math.min(1, v))) * 255)));
  const out = matrix.map((row) => row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]);
  return (q(out[0]) << 16) | (q(out[1]) << 8) | q(out[2]);
}

const MARKER_NAMES = ['site', 'hive', 'hero', 'ally', 'camera'];

// One pass over every marker pair and every marker-vs-outline distance under
// one view of the palette, holding each to its bar.
function checkMarkerDistances(t, label, labs, pairBar, outlineBar) {
  for (const a of MARKER_NAMES) {
    const d = deltaE76(labs[a], labs.outline);
    t.diagnostic(`${label}: ${a} vs outline dE ${d.toFixed(1)}`);
    assert.ok(d >= outlineBar, `${label}: ${a} marker is only dE ${d.toFixed(1)} from its outline (bar ${outlineBar})`);
    for (const b of MARKER_NAMES) {
      if (a >= b) continue;
      const de = deltaE76(labs[a], labs[b]);
      t.diagnostic(`${label}: ${a} vs ${b} dE ${de.toFixed(1)}`);
      assert.ok(de >= pairBar, `${label}: ${a} and ${b} markers are only dE ${de.toFixed(1)} apart (bar ${pairBar})`);
    }
  }
}

test('minimap markers are distinct colours, each far from its outline', (t) => {
  const labs = Object.fromEntries(Object.entries(MINIMAP_MARKERS).map(([k, v]) => [k, hexToLab(v)]));
  checkMarkerDistances(t, 'normal vision', labs, MINIMAP_MARKER_MIN_DE, MINIMAP_OUTLINE_MIN_DE);
});

for (const [kind, matrix] of Object.entries(MACHADO_2009_SEVERITY_1)) {
  test(`minimap markers stay distinct under ${kind} (Machado 2009, severity 1.0)`, (t) => {
    const labs = Object.fromEntries(
      Object.entries(MINIMAP_MARKERS).map(([k, v]) => [k, hexToLab(simulateCvd(v, matrix))]));
    checkMarkerDistances(t, kind, labs, MINIMAP_CVD_MIN_DE, MINIMAP_CVD_MIN_DE);
  });
}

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


test('the controlled hero uses a screen-scaled directional arrow and a white edge', () => {
  const calls = [];
  const capture = name => (...args) => calls.push([name, ...args]);
  const methods = ['save','translate','rotate','scale','beginPath','moveTo','lineTo','closePath','stroke','fill','restore'];
  const ctx = Object.fromEntries(methods.map(name => [name, capture(name)]));
  drawControlledHero(ctx, { x: 120, z: 90, facing: Math.PI / 2 }, 2.5);
  assert.deepEqual(calls.slice(0, 5), [['save'], ['translate',120,90], ['rotate',Math.PI / 2], ['scale',2.5,2.5], ['beginPath']]);
  assert.equal(calls.filter(([name]) => name === 'lineTo').length, 3);
  assert.equal(calls.filter(([name]) => name === 'stroke').length, 2);
  assert.equal(ctx.strokeStyle, '#ffffff');
  assert.deepEqual(calls.at(-1), ['restore']);
});

test('Cinder roads stand apart from crags and Black Vale crags stand apart from walkable shelves', () => {
  for (const levelId of [3, 5]) {
    const level = levelById(levelId);
    const field = new TerrainField(level.seed, level.theme, level);
    const base = paintMinimapBase(field);
    const shrouded = applyMinimapShroud(base, MINIMAP_SHROUD / 2);
    const shade = index => {
      assert.notEqual(index, -1);
      return luminance(...shrouded.data.subarray(index * 4, index * 4 + 3));
    };
    const crag = shade(field.tiles.indexOf(TILE.MOUNTAIN));
    const ground = shade(field.tiles.indexOf(TILE.GRASS));
    if (levelId === 3) {
      const [x, z] = field.roadPaths[0].pts.find(([x, z]) => field.isWalkable(x, z));
      const road = shade(field.idx(x, z));
      assert.ok(Math.abs(road - ground) >= 29 && Math.abs(road - crag) >= 29,
        `${level.name}: road ${road}, ground ${ground}, crag ${crag}`);
    } else {
      assert.ok(ground - crag >= 29, `${level.name}: ground ${ground}, crag ${crag}`);
    }
  }
});
