import assert from 'node:assert/strict';
import test from 'node:test';
import '../scripts/resolve-three.mjs';
import { CONQUEST_ID, levelById } from '../src/config.js';

const { Mesh, Raycaster, Vector3 } = await import('three');
const { GameMap } = await import('../src/map.js');
const { briarfordRidge } = await import('../src/briarford-ridge.js');

function field() {
  const level = levelById(CONQUEST_ID);
  return new GameMap(level.seed, level.theme, level);
}

test('the Sun Gate follows the blocked banks, keeps the post clear and uses one static draw', () => {
  const map=field(), tiles=map.tiles.slice(), heights=map.elev.slice();
  const root=map.buildTerrain();
  const gates=root.getObjectsByProperty('name','briarford-sun-gate');
  assert.equal(gates.length,1);
  const geometry=gates[0].geometry;
  assert.ok(geometry.index.count>0 && geometry.index.count/3 < 10000);
  const pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), z=pos.getZ(i);
    assert.equal(map.isWalkable(Math.floor(x),Math.floor(z)),false);
    assert.ok(Math.hypot(x-38.06,z-35.52)>.94);
  }
  const fresh=field().buildTerrain().getObjectByName(gates[0].name);
  for (const key of ['position','normal','color']) {
    const attr=geometry.attributes[key];
    assert.ok(attr.array.every(Number.isFinite));
    assert.deepEqual(attr.array,fresh.geometry.attributes[key].array);
  }
  assert.deepEqual(tiles,map.tiles);
  assert.deepEqual(heights,map.elev);
});

test('the arches and reverse slope leave heroes visible on both roads into North Ridge', () => {
  const map=field(), gate=briarfordRidge(map);
  // Gameplay picking skips the decorative mesh. Use a regular raycast
  // against its actual triangles, including both sides of each arch.
  const model=new Mesh(gate.geometry,gate.material), ray=new Raycaster();
  const direction=new Vector3(0,1.05,1).normalize();
  for (const flank of [1,-1]) {
    for(let col=29;col<38;col++) {
      let z=31;
      while (!map.isWalkable(col,z)) z--;
      for (const offset of [.25,.75]) {
        const x=flank===1 ? col+offset : map.size-(col+offset);
        const feet=new Vector3(x,map.groundY(x,z+.94)+.18,z+.94);
        ray.set(feet,direction);
        assert.equal(ray.intersectObject(model).length,0,`covered at ${x},${z}`);
      }
    }
  }
});
