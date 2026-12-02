import '../scripts/resolve-three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { buildPlotOutline, hudRevealDistance, plotOutlineEdges } = await import('../src/plot-footprints.js');

test('ordinary plots outline exact reserved tiles and touching plots share an edge', () => {
  const keep = { kind: 'hq', x: 2, z: 5, size: 4 };
  const edges = plotOutlineEdges([keep]);
  assert.equal(edges.length, 16);
  const points = edges.flatMap(([x, z, nx, nz]) => [[x, z], [nx, nz]]);
  assert.ok(points.every(([x, z]) => x === 2 || x === 6 || z === 5 || z === 9));
  const house = { kind: 'house', x: 6, z: 5, size: 2 };
  assert.equal(plotOutlineEdges([keep, house]).length, 20);
});

test('a connected fortification outlines the actual cut and follows uneven ground', () => {
  const wall = { kind: 'wall', tiles: [[2, 3], [3, 3], [3, 4]] };
  const outline = plotOutlineEdges([wall]);
  assert.equal(outline.length, 8);
  assert.ok(!outline.some(([x, z, nx, nz]) => x === 3 && nx === 3 && Math.min(z, nz) === 3));
  assert.ok(outline.some(([x, z, nx, nz]) => x === 3 && nx === 3 && Math.min(z, nz) === 4));
  const ground = (x, z) => x + z * 0.5;
  const mesh = buildPlotOutline([wall], ground);
  const heights = mesh.geometry.getAttribute('position');
  assert.equal(heights.count, outline.length * 4 * 6 * 2);
  for (let i = 0; i < heights.count; i++) {
    const lift = heights.getY(i) - ground(heights.getX(i), heights.getZ(i));
    assert.ok(Math.min(Math.abs(lift - .17), Math.abs(lift - .20)) < 1e-5);
  }
  mesh.geometry.dispose();
  mesh.material.dispose();
});

test('the HUD shift finds the first free strip and respects travel bounds', () => {
  const cover = { width: 640, height: 200, top: 560, bottom: 760, left: 190, right: 830 };
  const selected = { top: 524, bottom: 646, left: 420, right: 510 };
  const project = (bounds) => distance => ({
    ...bounds, top: bounds.top - distance * 20, bottom: bounds.bottom - distance * 20,
  });
  assert.ok(Math.abs(hudRevealDistance(project(selected), [cover], 768, 15) - 4.9) < .01);
  assert.equal(hudRevealDistance(project(selected), [cover], 768, 2), 0);
  assert.equal(hudRevealDistance(project({ ...selected, top: 450, bottom: 515 }), [cover], 768, 15), 0);
  assert.equal(hudRevealDistance(project({ ...selected, left: 20, right: 90 }), [cover], 768, 15), 0);
});
