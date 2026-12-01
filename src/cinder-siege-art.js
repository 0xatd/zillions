// Procedural Cinder Wastes landmarks. These meshes never define an affordance.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { toyMat } from './toy-style.js';

export function usesCinderSiegeArt(game) {
  return game.levelId === 3 && game.mode === 'campaign';
}

// Bake parts that share a material into one draw call. Keep the organ and
// power light separate from their shells so their emission can be animated.
function addBatch(group, name, color, parts, emissiveIntensity = 0) {
  const shapes = parts.map(({ geometry, position, rotation, scale }) => {
    const meshGeometry = geometry.index ? geometry.toNonIndexed() : geometry;
    if (meshGeometry !== geometry) geometry.dispose();
    meshGeometry.scale(...scale);
    meshGeometry.rotateX(rotation[0]);
    meshGeometry.rotateY(rotation[1]);
    meshGeometry.rotateZ(rotation[2]);
    meshGeometry.translate(...position);
    return meshGeometry;
  });
  const geometry = mergeGeometries(shapes);
  for (const shape of shapes) shape.dispose();
  const material = toyMat({ color, emissive: emissiveIntensity ? color : 0, emissiveIntensity });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = !emissiveIntensity;
  mesh.receiveShadow = !emissiveIntensity;
  group.add(mesh);
  return mesh;
}

function part(geometry, position, scale, rotation = [0, 0, 0]) {
  return { geometry, position, scale, rotation };
}

const slab = (position, scale, angle = 0) =>
  part(new THREE.CylinderGeometry(0.8, 1, 1, 6), position, scale, [0, angle, 0]);
const chip = (position, scale, rotation = [0, 0, 0]) =>
  part(new THREE.DodecahedronGeometry(1), position, scale, rotation);
const fin = (position, scale, rotation) =>
  part(new THREE.ConeGeometry(1, 1, 5), position, scale, rotation);
const plate = (position, scale) => part(new THREE.BoxGeometry(1, 1, 1), position, scale);
const shard = (position, scale, rotation = [0, 0, 0]) =>
  part(new THREE.OctahedronGeometry(1), position, scale, rotation);

// Prefer a nearby flat tile beyond the camp footprint. This art stays inside
// the capture circle and out of lava, cliff faces and intact camp foundations.
export function cinderLandmarkPosition(map, node) {
  const offsets = [[-3, 1], [3, 1], [1, -3], [-1, 3]];
  const baseHeight = map.groundY(node.x, node.z);
  for (const [dx, dz] of offsets) {
    const x = node.x + dx, z = node.z + dz;
    const heights = [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].map(([ox, oz]) => {
      const px = x + ox, pz = z + oz;
      return map.isWalkable(px | 0, pz | 0) ? map.groundY(px, pz) : Infinity;
    });
    if (heights.every(height => Math.abs(height - baseHeight) < 0.45)
      && Math.max(...heights) - Math.min(...heights) < 0.3) return { x, y: heights[0], z };
  }
  return null;
}

export function buildCinderDeposit(kind) {
  const group = new THREE.Group();
  group.name = `cinder-${kind}-deposit`;
  if (kind === 'ore') {
    addBatch(group, 'slag-bed', 0x4c332e, [
      slab([0, 0.10, 0], [1.31, 0.37, 1.12], 0.2),
      chip([-0.56, 0.38, 0.43], [0.66, 0.42, 0.5]),
      chip([0.54, 0.27, -0.38], [0.6, 0.32, 0.54]),
    ]);
    addBatch(group, 'tall-veins', 0xeab85d, [
      shard([-0.46, 1.02, -0.15], [0.48, 1.25, 0.32], [0.1, 0.3, -0.28]),
      shard([0.34, 0.75, 0.09], [0.39, 0.89, 0.29], [-0.23, 0.6, 0.28]),
      shard([0.66, 0.49, 0.58], [0.25, 0.65, 0.28], [0.24, 0.1, 0.52]),
    ]);
    addBatch(group, 'bright-crystal', 0xffe1a0, [
      shard([-0.39, 1.43, -0.02], [0.24, 0.56, 0.26], [0.08, 0.3, -0.28]),
    ], 0.22);
  } else {
    addBatch(group, 'dark-bench', 0x4b454c, [
      slab([0.12, 0.20, 0.02], [1.62, 0.57, 1.03], -0.21),
      slab([-0.28, 0.61, -0.12], [1.15, 0.56, 0.82], 0.2),
    ]);
    addBatch(group, 'cut-stone', 0xa7a1a4, [
      slab([-0.39, 1.04, -0.28], [0.94, 0.38, 0.69], 0.22),
      slab([0.65, 0.42, 0.47], [0.66, 0.27, 0.48], -0.18),
      chip([0.85, 0.23, -0.58], [0.39, 0.26, 0.24]),
    ]);
  }
  return group;
}

export function buildCinderCampBeacon() {
  const beacon = new THREE.Group();
  beacon.name = 'cinder-camp-power';
  beacon.visible = false;
  addBatch(beacon, 'power-housing', 0x274650, [
    plate([0, -0.09, 0], [1.04, 0.32, 0.45]),
    shard([0, 0.13, 0], [0.56, 0.39, 0.30]),
  ]);
  addBatch(beacon, 'working-light', 0x59e5ff, [
    shard([0, 0.47, 0], [0.48, 0.49, 0.30]),
    plate([-0.35, -0.11, 0.24], [0.13, 0.11, 0.05]),
    plate([0.35, -0.11, 0.24], [0.13, 0.11, 0.05]),
  ], 0.95);
  return beacon;
}

export function buildCinderHive(id, alive) {
  const group = new THREE.Group();
  group.name = alive ? 'cinder-hive-active' : 'cinder-hive-ruin';
  group.rotation.y = id * 2.39996323;
  addBatch(group, 'ash-berm', alive ? 0x382630 : 0x2b262d, [
    slab([0.1, 0.025, 0.03], [2.9, 0.26, 2.48], -0.62),
    chip([1.4, 0.15, 0.77], [1.15, 0.29, 0.85]),
  ]);
  if (!alive) {
    addBatch(group, 'fallen-shell', 0x3f3942, [
      chip([-0.72, 0.19, -0.44], [1.85, 0.59, 0.89], [0.08, -0.19, 0.13]),
      chip([0.95, 0.29, 0.45], [0.85, 0.44, 0.67], [0.17, 0.4, -0.15]),
      fin([1.60, 0.40, -0.55], [0.46, 1.49, 0.48], [0.75, 0.1, -1.01]),
    ]);
    addBatch(group, 'fractured-edge', 0x776b77, [
      fin([-1.27, 0.47, 0.17], [0.52, 1.18, 0.47], [0.20, -0.2, 0.87]),
      chip([0.31, 0.18, -0.19], [0.58, 0.26, 0.46], [0, 0.41, 0]),
    ]);
    return group;
  }

  addBatch(group, 'carapace-ribs', 0x55405d, [
    chip([-0.46, 0.78, -0.33], [1.84, 1.03, 1.68], [-0.05, 0.25, -0.2]),
    chip([1.02, 0.62, 0.30], [1.32, 0.83, 1.23], [0.35, -0.20, 0.05]),
    fin([-1.06, 1.90, -0.85], [0.87, 3.77, 0.78], [0.22, 0.18, -0.34]),
    fin([-1.48, 1.28, 0.62], [0.68, 2.28, 0.65], [-0.29, -0.65, 0.45]),
    fin([0.34, 1.30, -1.09], [0.82, 2.56, 0.62], [0.31, 0.25, 0.51]),
  ]);
  addBatch(group, 'raised-chitin', 0x824e9b, [
    chip([0.22, 1.38, 0.37], [1.01, 0.84, 1.09], [0.18, 0.29, -0.39]),
    chip([1.25, 0.81, 0.75], [0.87, 0.59, 0.69], [0.13, -0.19, 0.13]),
    fin([0.86, 1.19, 0.99], [0.74, 2, 0.61], [-0.41, 0.2, -0.68]),
  ]);
  group.userData.organ = addBatch(group, 'violet-organs', 0xc86bff, [
    chip([0.36, 1.35, 1.24], [0.88, 0.62, 0.51], [0.04, 0.13, -0.25]),
    shard([0.15, 2.00, 0.58], [0.55, 0.73, 0.38], [0.24, -0.32, 0.17]),
    chip([1.52, 0.57, 1.04], [0.49, 0.31, 0.42], [0.02, 0.15, -0.28]),
  ], 0.85);
  return group;
}
