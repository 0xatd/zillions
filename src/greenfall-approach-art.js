import * as THREE from 'three';
import { greenfallApproachPlan } from './greenfall-approach-plan.js';
import { mergeStaticMeshes } from './static-batch.js';

function ignoreGroundPicking() {}

function trail(map, track) {
  const positions = [], colors = [];
  const dirt = new THREE.Color(0x8b816a), rut = new THREE.Color(0x655a46);
  const offsets = [-1.35, -0.89, -0.64, -0.43, 0, 0.43, 0.64, 0.89, 1.35];
  const strength = [0, 0.14, 0.38, 0.22, 0.30, 0.22, 0.38, 0.14, 0];
  const rows = track.map(({ x, z }, i) => {
    const fade = Math.min(i / 5, (track.length - i - 1) / 5, 1);
    return offsets.map((offset, j) => ({
      x, z: z + offset, color: j === 2 || j === 6 ? rut : dirt,
      alpha: strength[j] * fade * (0.80 + 0.20 * Math.sin(x * 1.17) ** 2),
    }));
  });
  for (let i = 1; i < rows.length; i++) {
    for (let j = 1; j < offsets.length; j++) {
      const quad = [rows[i-1][j-1], rows[i-1][j], rows[i][j-1], rows[i][j]];
      // Any later terrain changes can open a break in the worn trail.
      if (!quad.every(({ x, z }) => map.isWalkable(Math.floor(x), Math.floor(z)))) continue;
      const heights = quad.map(({ x, z }) => map.groundY(x, z));
      if (Math.max(...heights) - Math.min(...heights) > 0.36) continue;
      for (const k of [0, 1, 2, 1, 3, 2]) {
        const { x, z, color, alpha } = quad[k];
        positions.push(x, heights[k] + 0.031, z);
        colors.push(color.r, color.g, color.b, alpha);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'greenfall-west-expedition-track';
  return mesh;
}

function checkpoint(root, map, point, materials, crates) {
  const model = new THREE.Group();
  model.position.set(point.x, map.groundY(point.x, point.z), point.z);
  model.rotation.y = point.yaw;
  root.add(model);

  function box(material, size, location, yaw = 0) {
    const piece = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    piece.position.set(...location);
    piece.rotation.y = yaw;
    model.add(piece);
  }
  const { footing, metal, armor, cargo, reflector } = materials;
  box(footing, [0.56, 0.13, 0.57], [0, 0.064, 0]);
  box(metal, [0.23, 0.97, 0.22], [0, 0.52, 0]);
  box(armor, [0.34, 0.30, 0.29], [0, 0.92, 0]);
  box(reflector, [0.26, 0.08, 0.31], [0, 0.97, 0]);
  box(metal, [0.36, 0.12, 0.34], [0, 1.11, 0]);
  if (!crates) return;

  box(metal, [0.83, 0.09, 0.74], [0.53, 0.04, 0.09], -0.14);
  box(cargo, [0.76, 0.46, 0.62], [0.53, 0.31, 0.09], -0.14);
  box(armor, [0.82, 0.10, 0.68], [0.53, 0.57, 0.09], -0.14);
  box(metal, [0.095, 0.07, 0.62], [0.39, 0.63, 0.08], -0.14);
  box(metal, [0.095, 0.07, 0.62], [0.68, 0.63, 0.11], -0.14);
}

export function buildGreenfallApproach(map) {
  const plan = greenfallApproachPlan(map);
  if (!plan) return null;
  const group = new THREE.Group();
  group.name = 'greenfall-first-wave-approach';
  const markers = new THREE.Group();
  markers.name = 'greenfall-expedition-markers';
  const surface = color => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.07 });
  const materials = {
    footing: surface(0x676c5b), metal: surface(0x384a4c), armor: surface(0xa6a38c),
    cargo: surface(0x697347), reflector: new THREE.MeshBasicMaterial({ color: 0xddaa53 }),
  };
  for (const [i, point] of plan.checkpoints.entries()) checkpoint(markers, map, point, materials, i === 1);
  mergeStaticMeshes(markers);
  group.add(trail(map, plan.track), markers);
  // Presentation must not intercept the terrain's move and selection rays.
  group.traverse(object => { if (object.isMesh) object.raycast = ignoreGroundPicking; });
  return group;
}
