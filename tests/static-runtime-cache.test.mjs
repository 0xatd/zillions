import '../scripts/resolve-three.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
const THREE = await import('three');
import { TILE } from '../src/config.js';
import { FlowField } from '../src/flowfield.js';
const { cullInstances, rememberInstances } = await import('../src/instance-cull.js');

test('flow cache tracks source positions, terrain, occupied tiles, and gate passability', () => {
  const map = { size: 3, tiles: new Uint8Array(9).fill(TILE.GRASS) };
  const occ = new Int32Array(9);
  const gates = new Set();
  const field = new FlowField(map);
  const sources = [0];
  const verify = () => {
    field.compute(occ, sources, gates, true);
    const fresh = new FlowField(map);
    fresh.compute(occ, sources, gates, true);
    assert.deepEqual(field.dist, fresh.dist);
    assert.deepEqual(field.cost, fresh.cost);
  };
  verify();
  verify();
  sources[0] = 8;
  verify();
  occ[4] = 1;
  verify();
  assert.equal(field.dist[4], Infinity);
  gates.add(1);
  verify();
  assert.ok(field.dist[4] < Infinity);
  map.tiles[4] = TILE.WATER;
  verify();
  assert.equal(field.dist[4], Infinity);
});

test('static prop culling retains correct transforms and colors when the draw list changes', () => {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3);
  for (let i = 0; i < 3; i++) {
    mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i * 10, 0, 0));
    mesh.setColorAt(i, new THREE.Color(i / 3, 0, 0));
  }
  rememberInstances(mesh);
  // Focus distance drives the selection while the frustum permits all three.
  const frustum = { intersectsSphere: () => true };
  cullInstances(mesh, frustum, { maxDistance: 11, focusX: 10 });
  const original = mesh.instanceMatrix.version;
  cullInstances(mesh, frustum, { maxDistance: 2, focusX: 0 });
  assert.equal(mesh.count, 1);
  assert.equal(mesh.instanceMatrix.version, original);
  cullInstances(mesh, frustum, { maxDistance: 2, focusX: 20 });
  assert.equal(mesh.count, 1);
  assert.equal(mesh.instanceMatrix.array[12], 20);
  assert.ok(Math.abs(mesh.instanceColor.array[0] - 2 / 3) < 1e-6);
  assert.ok(mesh.instanceMatrix.version > original);
  cullInstances(mesh, frustum);
  assert.equal(mesh.count, 3);
  assert.equal(mesh.instanceMatrix.array[12], 0);
  assert.equal(mesh.instanceMatrix.array[44], 20);
  assert.equal(mesh.instanceColor.array[0], 0);
});
