import test from 'node:test';
import assert from 'node:assert/strict';
import { clampViewAxis } from '../src/camera-footprint.js';

test('asymmetric visible ground stays inside both terrain edges', () => {
  assert.equal(clampViewAxis(-10, 12, 27, 100, 1), 13);
  assert.equal(clampViewAxis(110, 12, 27, 100, 1), 72);
  assert.equal(clampViewAxis(50, 12, 27, 100, 1), 50);
  assert.equal(clampViewAxis(80, 99, 99, 100, 1), 50);
});

test('symmetric extents give a symmetric range either side of the map centre', () => {
  assert.equal(clampViewAxis(0, 20, 20, 100, 1), 21);
  assert.equal(clampViewAxis(100, 20, 20, 100, 1), 79);
  assert.equal(clampViewAxis(50, 20, 20, 100, 1), 50);
  // Half-way between the bounds stays put: the clamp never nudges a legal focus.
  assert.equal(clampViewAxis(21.5, 20, 20, 100, 1), 21.5);
});

test('the clamp is a pure function of the extents, not of where the focus came from', () => {
  // The same measured view must yield the same bounds whatever the focus was
  // last frame — this is what kills the one-frame lag shimmer.
  for (const [lo, hi] of [[12, 27], [46, 88], [88, 46], [20, 20]]) {
    const low = clampViewAxis(-1e6, lo, hi, 200);
    const high = clampViewAxis(1e6, lo, hi, 200);
    for (let v = -50; v <= 250; v += 7.5) {
      const c = clampViewAxis(v, lo, hi, 200);
      assert.ok(c >= low && c <= high, `${lo}/${hi}: ${v} -> ${c} in [${low}, ${high}]`);
      assert.equal(c, v >= low && v <= high ? v : (v < low ? low : high));
    }
  }
});

test('no measurement falls back to the hard clamp instead of no clamp', () => {
  // Zeros: first frame, non-perspective camera, or a corner ray that missed the ground.
  assert.equal(clampViewAxis(-10, 0, 0, 100, 1), 1);
  assert.equal(clampViewAxis(110, 0, 0, 100, 1), 99);
  assert.equal(clampViewAxis(50, 0, 0, 100, 1), 50);
  assert.equal(clampViewAxis(500, 0, 0, 200), 198.8, 'default pad');
  assert.equal(clampViewAxis(-500, 0, 0, 200), 1.2, 'default pad');
  // Non-positive garbage (NaN-free) is treated the same way.
  assert.equal(clampViewAxis(110, 0, -3, 100, 1), 99);
});

test('a view that already spans the map is centred', () => {
  assert.equal(clampViewAxis(10, 150, 60, 200, 1.2), 100);
  assert.equal(clampViewAxis(190, 150, 60, 200, 1.2), 100);
  assert.equal(clampViewAxis(100, 150, 60, 200, 1.2), 100);
  assert.equal(clampViewAxis(0, 99, 99, 100, 1), 50);
});

test('a zoomed-out view still lets the focus reach the middle third of the map', () => {
  // camDist 95 on a 200-tile map shows ~46 tiles one way and ~88 the other.
  // Before the cap the far side pinned the focus to a 64-tile band ([47, 111]
  // or [89, 153] depending on yaw), so a hero near an edge could not be centred.
  const near = 200 / 3 + 1.2, far = 200 - 200 / 3 - 1.2;
  assert.ok(Math.abs(clampViewAxis(1e6, 46, 88, 200) - far) < 1e-9, 'far extent capped at size/3');
  assert.ok(Math.abs(clampViewAxis(-1e6, 46, 88, 200) - 47.2) < 1e-9, 'near extent is under the cap');
  assert.ok(Math.abs(clampViewAxis(-1e6, 88, 46, 200) - near) < 1e-9, 'capped on the low side too');
  assert.ok(Math.abs(clampViewAxis(1e6, 88, 46, 200) - 152.8) < 1e-9);
  // Normal zoom (extents under the cap) is untouched by it.
  assert.equal(clampViewAxis(110, 12, 27, 100, 1), 72);
  // Both yaw orientations leave a range at least a third wide, and a hero on
  // either edge tile is inside the view from the nearest reachable focus.
  for (const [lo, hi] of [[46, 88], [88, 46]]) {
    const low = clampViewAxis(-1e6, lo, hi, 200), high = clampViewAxis(1e6, lo, hi, 200);
    assert.ok(high - low >= 200 / 3 - 2.4 - 1e-9, `range [${low}, ${high}] is at least a third wide`);
    assert.ok(low <= Math.max(lo, hi) && 200 - high <= Math.max(lo, hi), `edges visible from [${low}, ${high}]`);
  }
});

test('a compact arena retains camera travel when the screen covers the whole map', () => {
  const minimumTravel = 48 * 0.56;
  const left = clampViewAxis(-100, 26, 26, 48, 1.2, minimumTravel);
  const right = clampViewAxis(100, 26, 26, 48, 1.2, minimumTravel);
  assert.ok(left <= 10.6 && right >= 37.4, 'both Keeps are reachable');
  assert.equal(clampViewAxis(24, 26, 26, 48, 1.2, minimumTravel), 24);
});
