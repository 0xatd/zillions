import test from 'node:test';
import assert from 'node:assert/strict';
import { clampViewAxis } from '../src/camera-footprint.js';
test('asymmetric visible ground stays inside both terrain edges', () => {
  assert.equal(clampViewAxis(-10, 12, 27, 100, 1), 13);
  assert.equal(clampViewAxis(110, 12, 27, 100, 1), 72);
  assert.equal(clampViewAxis(50, 12, 27, 100, 1), 50);
  assert.equal(clampViewAxis(80, 99, 99, 100, 1), 50);
});
