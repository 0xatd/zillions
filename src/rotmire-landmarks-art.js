import * as THREE from 'three';
import { rotmireLandmarkPlan, rotmireShoreSegments } from './rotmire-landmark-plan.js';
import { mergeStaticMeshes } from './static-batch.js';

function ignoreGroundPicking() {}

function panel(parent, material, size, position, tilt = 0) {
  const object = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  object.position.set(...position);
  object.rotation.z = tilt;
  parent.add(object);
  return object;
}

function drum(parent, material, radii, height, position, horizontal = false) {
  const object = new THREE.Mesh(new THREE.CylinderGeometry(...radii, height, 8), material);
  object.position.set(...position);
  if (horizontal) object.rotation.z = Math.PI / 2;
  parent.add(object);
  return object;
}

function rock(parent, material, position, size, yaw) {
  const object = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), material);
  object.position.set(...position);
  object.scale.set(...size);
  object.rotation.y = yaw;
  parent.add(object);
  return object;
}

function modelAt(root, map, point) {
  const model = new THREE.Group();
  model.position.set(point.x, map.groundY(point.x, point.z), point.z);
  model.rotation.y = point.yaw;
  root.add(model);
  return model;
}

function ford(root, map, bridge, m) {
  const dx = bridge.x1 - bridge.x0, dz = bridge.z1 - bridge.z0;
  const length = Math.hypot(dx, dz);
  const base = bridge.base ?? map.bridgeBase(bridge);
  const yaw = Math.atan2(dx, dz);
  for (const end of [0.15, 0.85]) {
    for (const side of [-1, 1]) {
      const lateral = (bridge.hw + 0.44) * side;
      const x = bridge.x0 + dx * end + dz * lateral / length;
      const z = bridge.z0 + dz * end - dx * lateral / length;
      const wing = new THREE.Group();
      wing.position.set(x, base, z);
      wing.rotation.y = yaw;
      root.add(wing);

      // Step the concrete wing into the silt, below the kit's pylons and deck.
      panel(wing, m.stone, [0.87, 0.59, 1.35], [side * 0.25, -0.73, 0]);
      panel(wing, m.charcoal, [0.60, 0.56, 1.14], [0, -0.47, 0]);
      panel(wing, m.silt, [0.55, 0.15, 1.06], [0, -0.18, 0]);
    }
  }
}

function quarryCutter(root, map, point, m) {
  const plant = modelAt(root, map, point);
  panel(plant, m.stone, [2.99, 0.21, 2.59], [0, .10, .1]);
  for (const side of [-1, 1]) {
    panel(plant, m.charcoal, [0.48, 0.52, 2.25], [side * 1.02, 0.29, 0]);
    panel(plant, m.steel, [0.31, 1.48, 0.41], [side * 0.94, 0.96, -0.48], -side * 0.12);
    panel(plant, m.armor, [0.34, 0.78, 0.15], [side * 0.93, 1.06, -0.73], -side * 0.12);
    panel(plant, m.charcoal, [0.54, 0.16, 0.68], [side * 1.02, .58, .55]);
  }
  panel(plant, m.steel, [2.19, 0.27, 0.53], [0, 1.72, -.46]);
  panel(plant, m.armor, [1.42, 0.13, 0.48], [0, 1.88, -.45]);
  panel(plant, m.lamp, [.43, .11, .10], [0, 1.72, -.75]);
  panel(plant, m.charcoal, [0.24, 0.64, 0.28], [0, 1.28, -.46]);
  drum(plant, m.steel, [0.42, 0.42], .17, [0, .87, -.42], true);
  drum(plant, m.silt, [0.24, 0.24], .22, [0, .87, -.42], true);
  for (let i = 0; i < 3; i++) {
    const slab = panel(plant, i === 2 ? m.armor : m.silt, [1.28, 0.18, .70], [i * .05 - .18, .24 + i * .17, .76 + i * .025]);
    slab.rotation.y = -0.14 + i * .10;
  }
}

function giltSeam(root, map, point, m) {
  const seam = modelAt(root, map, point);
  // Amber facets are seated in dull host stone. Keep currency and interactable
  // gold effects visually separate from this static ore body.
  rock(seam, m.stone, [-.69,.45,.39], [1.27,.69,.76], 0.81);
  rock(seam, m.stone, [.61,.59,.46], [.86,.91,.64], -.36);
  rock(seam, m.silt, [-.35,.33,-.58], [.81,.51,.72], 0.19);
  rock(seam, m.ore, [-.75,.94,.46], [.52,.20,.29], .52);
  rock(seam, m.ore, [.70,1.24,.36], [.47,.26,.25], -.58);
  rock(seam, m.oreLight, [.66,1.40,.29], [.29,.12,.23], -.52);
  rock(seam, m.ore, [-.33,.65,-.58], [.32,.21,.24], 1.2);

  // A tilted length of ore tram gives the seam a distinctive long silhouette,
  // set low and outside the walkable supply line.
  for (const x of [-.45,.42]) panel(seam, m.steel, [0.12, .13, 2.96], [x,.07,-.09]).rotation.y = 0.42;
  for (const z of [-1.22,-.62,.02,.66,1.16]) panel(seam, m.charcoal, [1.1,.18,.20], [z * .36,.09,z]).rotation.y = 0.42;
  const skip = new THREE.Group();
  skip.position.set(-.57, .29, -.86);
  skip.rotation.y = .42;
  skip.rotation.z = -.15;
  seam.add(skip);
  panel(skip, m.charcoal, [1.00,.27,.76], [0,0,0]);
  panel(skip, m.ore, [.75,.23,.51], [0,.21,0], .14);
  panel(skip, m.steel, [1.05,.13,.8], [0,.30,0]);
}

function banks(map) {
  const positions = [], colors = [];
  const low = new THREE.Color(0x26504c), silt = new THREE.Color(0xacc496);
  function vertex(point, distance, tone, alpha) {
    const mottled = 0.85 + Math.sin(point.x * .9 + point.z * .23) * .14;
    positions.push(point.x + point.nx * distance, -.211, point.z + point.nz * distance);
    colors.push(tone.r, tone.g, tone.b, alpha * mottled);
  }
  for (const [a, b] of rotmireShoreSegments(map)) {
    const bands = [[.02, silt, 0], [.24, silt, .65], [.69, low, .33], [1.32, low, 0]];
    for (let i = 1; i < bands.length; i++) {
      for (const [point, band] of [[a,i-1],[b,i-1],[a,i],[b,i-1],[b,i],[a,i]]) vertex(point, ...bands[band]);
    }
  }
  // The existing supply lane enters and leaves the span at x=100.5. Trace
  // only the bank-side ends and leave any kit-covered parts of the deck alone.
  const soil = new THREE.Color(0x70684f);
  const offsets = [-1.08, -0.66, 0, 0.66, 1.08];
  const laneAlpha = [0, 0.31, 0.22, 0.31, 0];
  for (const [start, end] of [[45.2, 49.1], [53.2, 57.2]]) {
    const step = 0.5;
    const rows = [];
    for (let z = start; z <= end; z += step) {
      const fade = Math.min((z - start) / 1.2, (end - z) / 0.9, 1);
      rows.push(offsets.map((offset, index) => ({
        x: 100.5 + offset, z,
        alpha: fade * laneAlpha[index],
      })));
    }
    for (let i = 1; i < rows.length; i++) {
      for (let j = 1; j < offsets.length; j++) {
        const quad = [rows[i-1][j-1], rows[i-1][j], rows[i][j-1], rows[i][j]];
        if (!quad.every(({x,z}) => map.isWalkable(Math.floor(x), Math.floor(z)) && map.deckY(x,z) === -Infinity)) continue;
        for (const k of [0,1,2,1,3,2]) {
          const {x,z,alpha} = quad[k];
          positions.push(x, map.groundY(x,z) + .031, z);
          colors.push(soil.r, soil.g, soil.b, alpha);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const shoreline = new THREE.Mesh(geometry, material);
  shoreline.name = 'rotmire-silted-water-edges-and-ford-treads';
  // The water portion sits just above the water plane and behind the fog veil.
  return shoreline;
}

export function buildRotmireLandmarks(map) {
  const plan = rotmireLandmarkPlan(map);
  if (!plan) return null;

  const scene = new THREE.Group();
  scene.name = 'rotmire-landmarks';
  const opaque = new THREE.Group();
  opaque.name = 'rotmire-crossing-and-resources';
  const surface = (color, metalness = 0.07) => new THREE.MeshStandardMaterial({ color, roughness: .84, metalness });
  const m = {
    stone: surface(0x56605b), silt: surface(0xa39d7e), charcoal: surface(0x313f3d),
    steel: surface(0x536c65, .17), armor: surface(0xc1bba0), ore: surface(0xa8742c),
    oreLight: surface(0xd0a451), lamp: new THREE.MeshBasicMaterial({ color: 0x81ccb7 }),
  };
  if (plan.bridge) ford(opaque, map, plan.bridge, m);
  if (plan.quarry) quarryCutter(opaque, map, plan.quarry, m);
  if (plan.seam) giltSeam(opaque, map, plan.seam, m);
  mergeStaticMeshes(opaque);
  scene.add(opaque, banks(map));
  // Ground orders raycast the whole terrain group. Keep scenery out of picks.
  scene.traverse(object => { if (object.isMesh) object.raycast = ignoreGroundPicking; });
  return scene;
}
