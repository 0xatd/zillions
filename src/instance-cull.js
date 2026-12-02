// Per-instance frustum (and optional distance) cull for static instanced
// props. The mesh's own bounding sphere covers the whole map, so Three.js
// never rejects it. Compacting the instance buffer each frame keeps off-screen
// trees and rocks out of the vertex work without changing what is on screen.
// Presentation only.
import * as THREE from 'three';

const _sphere = new THREE.Sphere();

export function rememberInstances(mesh) {
  if (!mesh?.isInstancedMesh || mesh.userData.fullMatrices) return;
  mesh.userData.fullMatrices = new Float32Array(mesh.instanceMatrix.array);
  mesh.userData.fullCount = mesh.count;
  if (mesh.instanceColor) mesh.userData.fullColors = new Float32Array(mesh.instanceColor.array);
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  const { center, radius } = mesh.geometry.boundingSphere;
  const full = mesh.userData.fullMatrices;
  const bounds = new Float64Array(mesh.count * 4);
  const visible = new Uint32Array(mesh.count);
  for (let i = 0; i < mesh.count; i++) {
    const o = i * 16, b = i * 4;
    bounds[b] = full[o] * center.x + full[o + 4] * center.y + full[o + 8] * center.z + full[o + 12];
    bounds[b + 1] = full[o + 1] * center.x + full[o + 5] * center.y + full[o + 9] * center.z + full[o + 13];
    bounds[b + 2] = full[o + 2] * center.x + full[o + 6] * center.y + full[o + 10] * center.z + full[o + 14];
    bounds[b + 3] = Math.max(0.001,
      Math.hypot(full[o], full[o + 1], full[o + 2]),
      Math.hypot(full[o + 4], full[o + 5], full[o + 6]),
      Math.hypot(full[o + 8], full[o + 9], full[o + 10]));
    visible[i] = i;
  }
  mesh.userData.baseRadius = radius || 1;
  mesh.userData.instanceBounds = bounds;
  mesh.userData.visibleInstances = visible;
  mesh.frustumCulled = false;
}

export function cullInstances(mesh, frustum, { maxDistance = 0, focusX = 0, focusZ = 0, pad = 0 } = {}) {
  const full = mesh.userData.fullMatrices;
  if (!full || !frustum) return;
  const colors = mesh.userData.fullColors;
  const dst = mesh.instanceMatrix.array;
  const colorDst = mesh.instanceColor?.array;
  const { instanceBounds: bounds, visibleInstances: visible, fullCount } = mesh.userData;
  const base = mesh.userData.baseRadius + pad;
  let changed = false;
  let n = 0;
  for (let i = 0; i < fullCount; i++) {
    const b = i * 4;
    const x = bounds[b], y = bounds[b + 1], z = bounds[b + 2];
    const radius = base * bounds[b + 3];
    if (maxDistance > 0) {
      const dx = x - focusX;
      const dz = z - focusZ;
      const reach = maxDistance + radius;
      if (dx * dx + dz * dz > reach * reach) continue;
    }
    _sphere.center.set(x, y, z);
    _sphere.radius = radius;
    if (!frustum.intersectsSphere(_sphere)) continue;
    // Each slot retains its last transform even when a smaller draw count hides it.
    if (visible[n] !== i) {
      visible[n] = i;
      dst.set(full.subarray(i * 16, i * 16 + 16), n * 16);
      if (colors && colorDst) colorDst.set(colors.subarray(i * 3, i * 3 + 3), n * 3);
      changed = true;
    }
    n++;
  }
  mesh.count = n;
  if (changed) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
}
