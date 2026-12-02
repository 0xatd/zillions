import '../scripts/resolve-three.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';

const { groundControl } = await import('../src/environment-art.js');

test('Cinder’s local eastern cut marks only its existing walkable ground', () => {
  const level = levelById(3);
  const map = new TerrainField(level.seed, level.theme, level);
  const tiles = map.tiles.slice();
  const authored = groundControl(map);
  map.seed += 1;
  const ordinary = groundControl(map);
  try {
    const actual = authored.image.data, before = ordinary.image.data;
    assert.ok(actual[map.idx(129, 129) * 4] >= 160);
    let changed = 0;
    for (let i = 0; i < tiles.length; i++) {
      if (actual[i * 4] === before[i * 4]) continue;
      const x = i % map.size, z = (i / map.size) | 0;
      assert.ok(x > 120 && x < 144 && z > 124 && z < 134 && map.isWalkable(x, z));
      changed++;
    }
    assert.ok(changed > 0);
    assert.deepEqual(map.tiles, tiles);
  } finally {
    authored.dispose();
    ordinary.dispose();
  }
});
