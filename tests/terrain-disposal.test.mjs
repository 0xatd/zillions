import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { levelById, CONQUEST_ID } from '../src/config.js';

const THREE = await import('three');
const { GameMap, setMapKit } = await import('../src/map.js');

test('a rematch can release the translated rock meshes without freeing the shared template', () => {
  const level = levelById(CONQUEST_ID);
  const map = new GameMap(level.seed, level.theme, level);
  const geometry = new THREE.BoxGeometry(1,1,1);
  geometry.userData = { kitShared:true, marker:'source' };
  const pivot = new THREE.Vector3(1,2,3);
  setMapKit(() => ({ geometry, pivot }));
  try {
    const props = map._buildRocks();
    const clones = props.children.filter(mesh=>mesh.geometry?.userData.marker === 'source').map(mesh=>mesh.geometry);
    assert.ok(clones.length >= 3);
    for (const copy of clones) {
      assert.notEqual(copy,geometry);
      assert.ok(!copy.userData.kitShared);
      assert.equal(copy.userData.marker,'source');
      assert.notEqual(copy.attributes.position.array,geometry.attributes.position.array);
    }
    assert.equal(geometry.userData.kitShared,true);
    assert.equal(geometry.attributes.position.getX(0),.5);
  } finally {
    setMapKit(null);
    geometry.dispose();
  }
});
