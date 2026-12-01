// Vertex-batched, articulated frontier hardware. Each animated assembly owns
// one small mesh and every model keeps its origin at ground center (+Z forward).
import * as THREE from 'three';
import { vertexColorModel } from './horde-art.js';
import { toyMat } from './toy-style.js';
import { applyRim } from './tactical-visuals.js';

const PLATE = 0xc1b494;
const LIGHT_PLATE = 0xead8aa;
const FRAME = 0x292c2a;
const TRACK = 0x424338;
const GLASS = 0x467881;
const CAUTION = 0xe88a3e;
const POWER = 0x76e4ed;
const modelParts = new Map();

function assembly(parent, template, name, position, sculpt) {
  let geometry = template.geometries.get(name);
  if (!geometry) {
    const model = vertexColorModel();
    sculpt(model);
    geometry = model.build();
    // The process-lifetime template owns these buffers. Instance cleanup
    // disposes the selection rings, while preserving shared model buffers.
    geometry.userData.kitShared = true;
    template.geometries.set(name, geometry);
  }
  const mesh = new THREE.Mesh(geometry, template.material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function socket(parent, x, y, z, name = 'socket_muzzle') {
  const point = new THREE.Object3D();
  point.name = name;
  point.position.set(x, y, z);
  parent.add(point);
  return point;
}

function jeep(root, add, team) {
  add(root, 'chassis', [0, 0, 0], m => {
    m.bevel(FRAME, 0.86, 0.26, 1.46, 0.06, 0, 0.36, 0);
    m.bevel(PLATE, 0.83, 0.24, 0.86, 0.06, 0, 0.55, 0.25);
    m.bevel(team, 0.72, 0.16, 0.58, 0.04, 0, 0.60, -0.43);
    m.bevel(GLASS, 0.57, 0.22, 0.55, 0.04, 0, 0.72, -0.1, -0.21);
    m.box(LIGHT_PLATE, 0.67, 0.08, 0.52, 0, 0.87, -0.15);
    m.box(CAUTION, 0.51, 0.09, 0.08, 0, 0.38, 0.77);
    for (const side of [-1, 1]) {
      m.box(POWER, 0.15, 0.08, 0.06, side * 0.27, 0.52, 0.72);
      m.box(FRAME, 0.12, 0.07, 0.60, side * 0.36, 0.32, 0);
      m.box(CAUTION, 0.08, 0.08, 0.05, side * 0.28, 0.61, -0.72);
      m.box(PLATE, 0.15, 0.08, 0.35, side * 0.41, 0.48, 0.46);
      m.box(PLATE, 0.15, 0.08, 0.35, side * 0.41, 0.48, -0.48);
    }
  });
  const wheels = [];
  for (const side of [-1, 1]) {
    for (const axle of [-1, 1]) {
      const fork = new THREE.Group();
      fork.position.set(side * 0.46, 0.215, axle * 0.46);
      root.add(fork);
      const wheel = add(fork, 'wheel', [0, 0, 0], m => {
        m.cyl(FRAME, 0.215, 0.215, 0.17, 0, 0, 0, 0, 0, Math.PI / 2, 10);
        m.cyl(TRACK, 0.144, 0.144, 0.18, 0, 0, 0, 0, 0, Math.PI / 2, 8);
        m.cyl(PLATE, 0.067, 0.067, 0.19, 0, 0, 0, 0, 0, Math.PI / 2, 6);
      });
      wheels.push({ fork, wheel, steer: axle > 0 });
    }
  }
  const radar = add(root, 'part_sensor', [0, 0.83, -0.28], m => {
    m.cyl(FRAME, 0.031, 0.046, 0.21, 0, 0.09, 0);
    m.bevel(GLASS, 0.38, 0.10, 0.12, 0.02, 0, 0.21, 0);
    m.box(POWER, 0.34, 0.035, 0.02, 0, 0.213, 0.065);
  });
  const upgrade = add(root, 'sensor_array', [0, 0.86, -0.43], m => {
    for (const x of [-0.17, 0.17]) {
      m.cyl(FRAME, 0.015, 0.031, 0.33, x, 0.14, 0, 0, 0, -x);
      m.box(POWER, 0.06, 0.07, 0.06, x * 1.3, 0.34, 0);
    }
  });
  const gun = add(root, 'weapon', [0, 0.74, 0.10], m => {
    m.box(FRAME, 0.19, 0.16, 0.25, 0, 0, 0);
    m.cyl(PLATE, 0.035, 0.045, 0.38, 0, 0.01, 0.23, Math.PI / 2);
  });
  socket(gun, 0, 0.01, 0.43);
  socket(radar, 0, 0.23, 0, 'socket_ability');
  return { wheels, radar, upgrade, gun };
}

function tank(root, add, team) {
  add(root, 'chassis', [0, 0, 0], m => {
    m.bevel(PLATE, 1.34, 0.46, 1.61, 0.09, 0, 0.47, 0);
    m.bevel(LIGHT_PLATE, 1.13, 0.20, 0.50, 0.04, 0, 0.62, 0.65, -0.21);
    m.bevel(team, 0.96, 0.20, 0.47, 0.05, 0, 0.67, -0.60);
    for (const x of [-0.65, 0.65]) {
      m.bevel(FRAME, 0.38, 0.46, 1.85, 0.12, x, 0.26, 0);
      m.bevel(PLATE, 0.36, 0.17, 1.56, 0.045, x, 0.51, -0.025);
      m.box(CAUTION, 0.24, 0.08, 0.08, x, 0.54, 0.78);
      for (let i = 0; i < 5; i++) m.box(TRACK, 0.10, 0.07, 0.13, x * 1.3, 0.40, (i - 2) * 0.28);
    }
  });
  const wheels = [];
  for (const side of [-1, 1]) {
    for (const z of [-0.58, 0, 0.58]) {
      const wheel = add(root, 'drive_sprocket', [side * 0.82, 0.24, z], m => {
        m.cyl(TRACK, 0.147, 0.147, 0.06, 0, 0, 0, 0, 0, Math.PI / 2, 8);
        m.box(PLATE, 0.08, 0.115, 0.043, 0, 0, 0);
      });
      wheels.push({ wheel });
    }
  }
  const turret = add(root, 'part_turret', [0, 0.74, 0.055], m => {
    m.bevel(team, 0.93, 0.31, 0.83, 0.08, 0, 0.10, 0);
    m.bevel(LIGHT_PLATE, 0.78, 0.14, 0.66, 0.05, 0, 0.29, -0.02, -0.12);
    m.box(FRAME, 0.27, 0.053, 0.32, 0.16, 0.37, -0.04);
    m.box(POWER, 0.16, 0.046, 0.055, -0.25, 0.31, 0.26);
  });
  const gun = add(turret, 'weapon', [0, 0.15, 0.35], m => {
    m.bevel(PLATE, 0.38, 0.27, 0.43, 0.06, 0, 0, 0.18);
    m.cyl(FRAME, 0.068, 0.088, 0.82, 0, 0, 0.66, Math.PI / 2, 0, 0, 8);
    m.bevel(LIGHT_PLATE, 0.22, 0.20, 0.21, 0.03, 0, 0, 1.03);
    m.box(FRAME, 0.13, 0.10, 0.015, 0, 0, 1.139);
  });
  const upgrade = add(turret, 'reinforced_mantlet', [0, 0.11, 0], m => {
    for (const x of [-0.51, 0.51]) m.bevel(PLATE, 0.20, 0.26, 0.69, 0.045, x, 0.02, -0.045);
  });
  socket(gun, 0, 0, 1.15);
  return { wheels, turret, gun, upgrade };
}

function gunship(root, add, team) {
  add(root, 'fuselage', [0, 0, 0], m => {
    m.bevel(PLATE, 0.68, 0.46, 1.34, 0.09, 0, 0.01, 0.11);
    m.bevel(GLASS, 0.58, 0.35, 0.58, 0.065, 0, 0.11, 0.57, -0.22);
    m.bevel(FRAME, 0.24, 0.22, 0.98, 0.045, 0, 0.07, -0.83, -0.11);
    m.bevel(team, 0.14, 0.49, 0.29, 0.044, 0, 0.28, -1.21, -0.27);
    m.box(POWER, 0.26, 0.06, 0.042, 0, 0.08, 0.86);
    for (const side of [-1, 1]) {
      m.bevel(team, 0.52, 0.12, 0.45, 0.045, side * 0.46, -0.08, -0.06, 0, side * 0.15);
      m.bevel(FRAME, 0.26, 0.29, 0.59, 0.05, side * 0.49, -0.1, 0.09);
      m.box(CAUTION, 0.10, 0.05, 0.08, side * 0.65, 0.08, -0.06);
      m.cyl(FRAME, 0.029, 0.029, 0.72, side * 0.29, -0.35, 0.04, Math.PI / 2);
      m.box(PLATE, 0.06, 0.27, 0.06, side * 0.25, -0.23, 0.12);
    }
    m.cyl(FRAME, 0.072, 0.105, 0.22, 0, 0.31, 0);
  });
  const rotor = add(root, 'part_rotor', [0, 0.43, 0], m => {
    m.cyl(PLATE, 0.10, 0.10, 0.07, 0, 0, 0);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      m.box(FRAME, 0.10, 0.036, 0.68, Math.sin(a) * 0.34, 0, Math.cos(a) * 0.34, 0, a);
      m.box(CAUTION, 0.102, 0.037, 0.10, Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62, 0, a);
    }
  });
  const gun = add(root, 'weapon', [0, -0.20, 0.58], m => {
    m.bevel(PLATE, 0.29, 0.20, 0.25, 0.04, 0, 0, 0);
    m.cyl(FRAME, 0.051, 0.051, 0.27, 0, 0, 0.18, Math.PI / 2);
  });
  const upgrade = add(root, 'secondary_pods', [0, 0, 0], m => {
    for (const x of [-0.75, 0.75]) {
      m.bevel(PLATE, 0.21, 0.22, 0.48, 0.05, x, -0.12, -0.02);
      m.box(CAUTION, 0.14, 0.12, 0.07, x, -0.12, 0.25);
    }
  });
  socket(gun, 0, 0, 0.33);
  return { gun, rotor, upgrade };
}

function interceptor(root, add, team) {
  add(root, 'lower_frame', [0, 0, 0], m => {
    m.bevel(PLATE, 0.52, 0.35, 0.45, 0.075, 0, 0.58, 0);
    m.bevel(team, 0.46, 0.24, 0.39, 0.05, 0, 0.81, 0.015);
    for (const x of [-0.15, 0.15]) m.bevel(FRAME, 0.20, 0.21, 0.28, 0.035, x, 0.14, 0.08);
    m.ell(PLATE, 0.16, 0, 1.04, 0.16, 0.83, 1, 0.85);
    m.bevel(GLASS, 0.21, 0.10, 0.14, 0.025, 0, 1.045, 0.26);
  });
  const legs = [-0.15, 0.15].map(x => add(root, 'leg', [x, 0.46, 0], m => {
    m.bevel(team, 0.17, 0.35, 0.17, 0.04, 0, -0.18, 0);
    m.bevel(FRAME, 0.18, 0.12, 0.30, 0.025, 0, -0.40, 0.045);
  }));
  const turret = add(root, 'part_turret', [0, 0.85, -0.22], m => {
    m.bevel(FRAME, 0.55, 0.20, 0.25, 0.05, 0, 0, 0);
  });
  const gun = add(turret, 'weapon', [0, 0.19, 0.05], m => {
    for (const x of [-0.27, 0.27]) {
      m.bevel(PLATE, 0.23, 0.26, 0.55, 0.05, x, 0.06, 0.09, -0.22);
      m.box(CAUTION, 0.20, 0.07, 0.22, x, 0.20, 0.12, -0.22);
      m.box(FRAME, 0.14, 0.14, 0.03, x, 0.12, 0.37, -0.22);
    }
  });
  const upgrade = add(gun, 'interceptor_cassettes', [0, 0.21, -0.14], m => {
    for (const x of [-0.28, 0.28]) {
      m.bevel(CAUTION, 0.26, 0.16, 0.40, 0.045, x, 0.05, 0.01, -0.22);
      m.box(FRAME, 0.12, 0.09, 0.02, x, 0.091, 0.21, -0.22);
    }
  });
  socket(gun, 0.27, 0.12, 0.39);
  return { legs, turret, gun, upgrade };
}

function plane(root, add, team) {
  add(root, 'wing', [0, 0, 0], m => {
    m.bevel(PLATE, 0.41, 0.25, 1.76, 0.08, 0, 0.02, -0.07);
    m.bevel(GLASS, 0.28, 0.18, 0.43, 0.04, 0, 0.18, 0.39);
    m.bevel(LIGHT_PLATE, 0.25, 0.12, 0.40, 0.035, 0, 0.06, 0.84, -0.15);
    for (const side of [-1, 1]) {
      m.bevel(team, 0.82, 0.10, 0.46, 0.04, side * 0.47, 0, -0.24, 0, side * 0.55);
      m.bevel(PLATE, 0.72, 0.10, 0.35, 0.035, side * 0.7, -0.012, -0.35, 0, side * 0.48);
      m.bevel(FRAME, 0.30, 0.26, 0.63, 0.055, side * 0.30, 0.02, -0.50);
      m.bevel(team, 0.10, 0.37, 0.29, 0.04, side * 0.32, 0.22, -0.71, -0.34, 0, -side * 0.24);
      m.box(POWER, 0.20, 0.15, 0.045, side * 0.30, 0.02, -0.83);
      m.box(CAUTION, 0.19, 0.08, 0.13, side * 0.93, 0.018, -0.43, 0, side * 0.48);
    }
  });
  const upgrade = add(root, 'external_racks', [0, -0.07, 0], m => {
    for (const x of [-0.58, 0.58]) m.bevel(FRAME, 0.19, 0.14, 0.51, 0.04, x, -0.08, -0.15);
  });
  socket(root, 0, -0.14, 0.20);
  return { upgrade };
}

// One draw for all road wheels on a chassis. The empty transform nodes keep
// independent suspension/steering while the batch owns just one GPU buffer.
function batchWheels(root, wheels) {
  const first = wheels[0].wheel;
  const batch = new THREE.InstancedMesh(first.geometry, first.material, wheels.length);
  batch.name = 'road_wheels';
  batch.castShadow = true;
  batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(batch);
  for (const { wheel } of wheels) wheel.removeFromParent();
  return batch;
}

const wheelMatrix = new THREE.Matrix4();

function syncWheels(rig) {
  for (const [index, { fork, wheel }] of rig.wheels.entries()) {
    wheel.updateMatrix();
    if (fork) {
      fork.updateMatrix();
      rig.wheelBatch.setMatrixAt(index, wheelMatrix.multiplyMatrices(fork.matrix, wheel.matrix));
    } else {
      rig.wheelBatch.setMatrixAt(index, wheel.matrix);
    }
  }
  rig.wheelBatch.instanceMatrix.needsUpdate = true;
}

const MODELS = {
  scout_jeep: jeep, siege_tank: tank, gunship, anti_air: interceptor, strike_plane: plane,
};

export function arsenalHeight(actor) {
  if (!actor?.def?.air) return 0;
  return actor.def.airHeight ?? (actor.key === 'strike_plane' ? 5 : 3.2);
}

export function hasArsenalModel(key) {
  return Object.hasOwn(MODELS, key);
}

export function buildArsenalModel(actor) {
  const build = Object.hasOwn(MODELS, actor.key) && MODELS[actor.key];
  if (!build) return null;
  const root = new THREE.Group();
  root.name = 'asset_root';
  const color = actor.def?.color ?? 0x699bb2;
  const key = actor.key + ':' + color;
  let template = modelParts.get(key);
  if (!template) {
    const material = applyRim(toyMat({ vertexColors: true }), {
      color: 0xffdeb0, power: 2.2, strength: 0.38,
    });
    material.userData.kitShared = true;
    template = { material, geometries: new Map() };
    modelParts.set(key, template);
  }
  const add = (parent, name, position, sculpt) => assembly(parent, template, name, position, sculpt);
  const rig = build(root, add, color);
  if (rig.wheels) {
    rig.wheelBatch = batchWheels(root, rig.wheels);
    syncWheels(rig);
    rig.wheelBatch.computeBoundingSphere();
    rig.wheelBatch.boundingSphere.radius += 0.08; // allowance for front steering
  }
  if (rig.gun) rig.restGunZ = rig.gun.position.z;
  rig.node = root;
  rig.muzzle = root.getObjectByName('socket_muzzle');
  root.position.y = arsenalHeight(actor);
  return rig;
}

export function animateArsenal(rig, actor, { time, dt, attack, hit, aim }) {
  const { node } = rig;
  const drive = actor.moving ? 1 : 0;
  const phase = time * 9 + actor.id * 0.71;
  const deltaFacing = actor.facing - (rig.lastFacing ?? actor.facing);
  const turn = Math.max(-1, Math.min(1, Math.atan2(Math.sin(deltaFacing), Math.cos(deltaFacing)) * 6));
  rig.lastFacing = actor.facing;
  const smoothing = 1 - Math.exp(-9 * dt);
  if (rig.wheels) {
    for (const { fork, wheel, steer } of rig.wheels) {
      if (steer) fork.rotation.y += (turn * drive * 0.18 - fork.rotation.y) * smoothing;
      wheel.rotation.x += drive * dt * (actor.key === 'scout_jeep' ? 16 : 8);
    }
    syncWheels(rig);
  }
  if (rig.legs) rig.legs.forEach((leg, index) => {
    leg.rotation.x = drive * Math.sin(phase) * (index ? -0.33 : 0.33);
  });
  const fly = arsenalHeight(actor);
  const altitude = actor.dead ? 0 : fly;
  node.position.y += (altitude - node.position.y) * Math.min(1, dt * 3);
  node.rotation.x = actor.dead ? 0.45 : fly ? (actor.sortiePhase === 'egress' ? -0.18 : drive * 0.15) + Math.sin(phase * 0.35) * 0.03 : 0;
  node.rotation.z = actor.dead ? -0.67 : fly ? turn * (drive ? 0.16 : 0.035) : drive * turn * 0.027;
  node.scale.y = 1 - hit * 0.12;
  if (rig.radar) rig.radar.rotation.y += dt * (actor.rosterUpgrade ? 3.5 : 1.7);
  if (rig.rotor) rig.rotor.rotation.y += dt * (actor.dead ? 4 : 24);
  if (rig.turret) {
    const target = aim && Number.isFinite(aim.x) && Number.isFinite(aim.z)
      ? Math.atan2(aim.x - actor.x, aim.z - actor.z) - actor.facing : 0;
    const delta = target - rig.turret.rotation.y;
    rig.turret.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * smoothing;
  }
  if (rig.gun) rig.gun.position.z = rig.restGunZ - attack * 0.20;
  if (rig.upgrade) rig.upgrade.visible = actor.key === 'scout_jeep'
    ? actor.rosterUpgrade === 'sensors' : !!actor.rosterUpgrade;

}
