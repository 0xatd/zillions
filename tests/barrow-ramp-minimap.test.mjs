import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/config.js';
import { applyMinimapShroud, luminance, paintMinimapBase } from '../src/minimap.js';
import { TerrainField } from '../src/terrain.js';

const level = LEVELS.find(level => level.name === 'Barrow Hills');

function noRampTint(field) {
  return Object.assign(Object.create(field), { seed: 0 });
}

const pixel = (image, i) => Array.from(image.data.subarray(i * 4, i * 4 + 4));
const average = values => values.reduce((sum, n) => sum + n, 0) / values.length;

test('Barrow ramp paint follows only the traversable existing switchback cuts', () => {
  const field = new TerrainField(level.seed, level.theme, level);
  const tiles = field.tiles.slice(), ramps = field.swRoad.slice();
  const before = paintMinimapBase(noRampTint(field));
  const after = paintMinimapBase(field);
  const changed = [];
  for (let z = 0; z < field.size; z++) {
    for (let x = 0; x < field.size; x++) {
      const i = field.idx(x, z);
      if (pixel(before, i).every((byte, j) => byte === after.data[i * 4 + j])) continue;
      changed.push(i);
      assert.equal(field.swRoad[i], 1);
      assert.ok(field.isWalkable(x, z));
    }
  }
  assert.equal(changed.length, 376);
  for (const site of field.sites) {
    for (const ramp of site.switchbacks) {
      const points = ramp.map(([x, z]) => field.idx(Math.floor(x), Math.floor(z)));
      assert.ok(points.filter(i => changed.includes(i)).length >= 3);
    }
  }
  assert.deepEqual(field.tiles, tiles);
  assert.deepEqual(field.swRoad, ramps);
});

test('Barrow ramp edges stand out through the existing full shroud', () => {
  const field = new TerrainField(level.seed, level.theme, level);
  const before = applyMinimapShroud(paintMinimapBase(noRampTint(field)));
  const after = applyMinimapShroud(paintMinimapBase(field));
  const clear = paintMinimapBase(field);
  const beforeContrast = [], afterContrast = [];
  const luma = (img, i) => luminance(...pixel(img, i));
  for (let z = 1; z < field.size - 1; z++) {
    for (let x = 1; x < field.size - 1; x++) {
      const i = field.idx(x, z);
      if (field.swRoad[i]) continue;
      for (const neighbor of [i - 1, i + 1, i - field.size, i + field.size]) {
        if (!field.swRoad[neighbor]) continue;
        assert.ok(luma(after, neighbor) < luma(clear, neighbor));
        beforeContrast.push(Math.abs(luma(before, i) - luma(before, neighbor)));
        afterContrast.push(Math.abs(luma(after, i) - luma(after, neighbor)));
      }
    }
  }
  assert.ok(average(afterContrast) >= 30);
  assert.ok(average(afterContrast) >= 2 * average(beforeContrast));
});
