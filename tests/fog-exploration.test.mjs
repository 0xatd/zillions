import test from 'node:test';
import assert from 'node:assert/strict';
import { paintBuildingSight, rememberFog, setFogViewer, visibleInFog } from '../src/fog-of-war.js';

test('shared exploration keeps terrain memory without counting it as live sight', () => {
  const game = { map: { size: 48 } };
  const first = [{ x: 9.5, z: 8.5, radius: 5 }];
  const moved = [{ x: 29.5, z: 8.5, radius: 5 }];
  const oldTile = 8 * 48 + 9;
  const newTile = 8 * 48 + 29;
  const memory = rememberFog(game, first);
  const initialRevision = memory.revision;
  assert.equal(memory.tiles[oldTile], 255);
  assert.equal(memory.tiles[newTile], 0);
  assert.equal(rememberFog(game, first).revision, initialRevision, 'both views can read one unchanged mask');

  assert.equal(rememberFog(game, moved), memory);
  assert.ok(memory.revision > initialRevision);
  assert.equal(memory.tiles[oldTile], 255);
  assert.equal(memory.tiles[newTile], 255);
  assert.equal(visibleInFog(moved, 9.5, 8.5), false);
  assert.equal(visibleInFog(moved, 29.5, 8.5), true);

  setFogViewer(game, 1);
  const opponent = rememberFog(game, moved);
  assert.notEqual(opponent, memory);
  assert.equal(opponent.tiles[oldTile], 0, 'another seat does not inherit exploration');
});

test('the rendering feather lies within the same sight radius as contact visibility', () => {
  const size = 32;
  const source = [{ x: 12.5, z: 12.5, radius: 6 }];
  const texels = new Uint8Array(size * size);
  paintBuildingSight(texels, size, source);
  const sample = x => texels[12 * size + x];
  assert.equal(sample(16), 255);
  assert.ok(sample(17) > 0 && sample(17) < 255);
  assert.equal(sample(18), 0, 'no clear halo outside live sight');
  assert.equal(visibleInFog(source, 18.5, 12.5), false);
});
