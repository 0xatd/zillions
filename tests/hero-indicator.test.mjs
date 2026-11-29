import test from 'node:test';
import assert from 'node:assert/strict';
import { heroIndicator, tilesLabel } from '../src/hero-indicator.js';

// 1280x720 viewport, 40px margin, and a 200px bottom lane standing in for the
// command bar (cx = 640, cy = 360).
const opts = { width: 1280, height: 720, margin: 40, inset: { bottom: 200 } };

test('hero on screen: no chip, even right at the edge', () => {
  assert.equal(heroIndicator({ x: 0, y: 0, z: 0.5 }, opts), null);
  assert.equal(heroIndicator({ x: 0.98, y: -0.99, z: 0.5 }, opts), null);
  assert.equal(heroIndicator({ x: 1, y: 1, z: 0.5 }, opts), null);
});

test('hero off to the right: chip on the right inset edge, pointing right', () => {
  const m = heroIndicator({ x: 1.4, y: 0, z: 0.5 }, opts);
  assert.equal(m.x, 1280 - 40);
  assert.equal(m.y, 360);
  assert.equal(Math.abs(m.angle), 0);
});

test('hero below the view: chip clears the command bar lane, pointing down', () => {
  const m = heroIndicator({ x: 0, y: -1.5, z: 0.5 }, opts);
  assert.equal(m.y, 720 - 200);
  assert.equal(m.x, 640);
  assert.ok(Math.abs(m.angle - Math.PI / 2) < 1e-9);
});

test('hero up-left: the top and left insets apply', () => {
  const m = heroIndicator({ x: -1.3, y: 0.9, z: 0.5 }, opts);
  // dx = -832, dy = -324: roomX 600 -> scale .721, roomY 320 -> scale .988: hits the left edge first.
  assert.equal(m.x, 40);
  assert.ok(Math.abs(m.y - (360 - 324 * (600 / 832))) < 1e-9);
});

test('diagonal down-right: lands on the first edge the ray meets', () => {
  // dx = 768, dy = 360: roomX 600 -> .781, roomY 160 -> .444: the bottom lane wins.
  const m = heroIndicator({ x: 1.2, y: -1.0, z: 0.5 }, opts);
  assert.equal(m.y, 520);
  assert.ok(Math.abs(m.x - (640 + 768 * (160 / 360))) < 1e-9);
});

test('behind the camera: the mirrored projection flips back to a real direction', () => {
  // Behind and to the camera's right projects to negative x; the chip points right.
  const m = heroIndicator({ x: -1.2, y: 0, z: 1.3 }, opts);
  assert.equal(m.x, 1240);
  assert.equal(Math.abs(m.angle), 0);
  // Directly behind the center there is nothing to point at.
  assert.equal(heroIndicator({ x: 0, y: 0, z: 1.3 }, opts), null);
});

test('distance rounds and the label agrees in singular and plural', () => {
  assert.equal(heroIndicator({ x: 1.4, y: 0, z: 0.5 }, { ...opts, distance: 37.4 }).tiles, 37);
  assert.equal(heroIndicator({ x: 1.4, y: 0, z: 0.5 }, { ...opts, distance: -3 }).tiles, 0);
  assert.equal(tilesLabel(1), '1 tile');
  assert.equal(tilesLabel(12), '12 tiles');
});

test('a viewport too small for the insets, or a non-finite projection, pins nothing', () => {
  assert.equal(heroIndicator({ x: 2, y: 0, z: 0.5 }, { width: 40, height: 40 }), null);
  assert.equal(heroIndicator({ x: NaN, y: 0, z: 0.5 }, opts), null);
  assert.equal(heroIndicator(null, opts), null);
  assert.equal(heroIndicator({ x: 2, y: 0, z: 0.5 }), null);
});
