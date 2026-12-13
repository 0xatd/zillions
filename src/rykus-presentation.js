// Presentation for Rykus. Pending abilities are read from the same simulation
// state that survives replay and reconnect. No render timer owns a cast.
import * as THREE from 'three';

const CYAN = 0x72efff;
const FIELD_EDGES = 24;
const FIELD_LIMIT = 12;
const STRIKE_COUNT = 5;

function lines(name, vertices, color) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertices * 3), 3)
    .setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false });
  const mesh = new THREE.LineSegments(geometry, material);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
}

export function buildRykusTellRig() {
  const node = new THREE.Group();
  node.name = 'rykus-combat-tells';
  node.matrixAutoUpdate = false;
  const rail = lines('rail-target-lock', 30, CYAN);
  node.add(rail);
  return { node, rail };
}

export function rykusChannel(hero) {
  if (hero.dead) return null;
  return hero.spells?.effects?.find(effect => effect.key === 'assassinate' && effect.delay > 0) || null;
}

export function rykusChannelPose(delay) {
  const t = Math.max(0, Math.min(1, (2 - delay) / 0.34));
  const settle = t * t * (3 - 2 * t);
  return { y: -0.12 * settle, z: 0.09 * settle, pitch: 0.16 * settle, roll: -0.045 * settle, stride: 0 };
}

function writer(mesh) {
  const attr = mesh.geometry.attributes.position;
  let i = 0;
  return {
    point(x, y, z) { attr.setXYZ(i++, x, y, z); },
    finish() { mesh.geometry.setDrawRange(0, i); attr.needsUpdate = true; },
  };
}

function writeRail(mesh, source, target, groundY, delay) {
  const out = writer(mesh);
  const targetY = groundY(target.x, target.z) + (target.def?.airHeight || 0) + (target.hero ? 1.1 : 0.72);
  const focus = Math.max(0, Math.min(1, (2 - delay) / 2));
  const radius = 0.95 - focus * 0.36;
  out.point(source.x, source.y, source.z);
  out.point(target.x, targetY, target.z);
  for (let i = 0; i < 5; i++) {
    const start = i * Math.PI * 2 / 5;
    for (let j = 0; j < 2; j++) {
      const a = start + j * 0.34;
      const b = a + 0.34;
      out.point(target.x + Math.cos(a) * radius, targetY, target.z + Math.sin(a) * radius);
      out.point(target.x + Math.cos(b) * radius, targetY, target.z + Math.sin(b) * radius);
    }
  }
  for (const sign of [-1, 1]) {
    const markerY = targetY + sign * radius;
    out.point(target.x, markerY, target.z);
    out.point(target.x, markerY + sign * 0.28, target.z);
    const muzzleY = source.y + sign * (0.21 + focus * 0.16);
    out.point(source.x, source.y, source.z);
    out.point(source.x, muzzleY, source.z);
  }
  out.finish();
  mesh.material.opacity = 0.46 + focus * 0.48;
}

function writeField(mesh, field, groundY, t) {
  const out = writer(mesh);
  const arming = field.delay > 0;
  const radius = field.radius;
  for (let i = 0; i < FIELD_EDGES; i++) {
    const a = i * Math.PI * 2 / FIELD_EDGES;
    const b = a + (arming ? 0.108 : 0.244);
    for (const angle of [a, b]) {
      const x = field.x + Math.cos(angle) * radius, z = field.z + Math.sin(angle) * radius;
      out.point(x, groundY(x, z) + 0.14, z);
    }
    if (!arming && i % 4 === 0) {
      const x = field.x + Math.cos(a) * radius, z = field.z + Math.sin(a) * radius;
      out.point(x, groundY(x, z) + 0.17, z);
      out.point(x, groundY(x, z) + 0.35 + 0.07 * Math.sin(t * 7 + i), z);
    }
  }
  out.finish();
  mesh.material.opacity = arming ? 0.42 + Math.sin(t * 12) * 0.14
    : Math.max(0.24, Math.min(0.74, field.t));
}

export function syncRykusTells(rig, mesh, { channel, target, source, groundY }) {
  rig.rail.visible = !!(channel && target && source);
  if (!rig.rail.visible) return;

  // Both tell geometries have world-space vertices.
  mesh.updateWorldMatrix(true, false);
  rig.node.matrix.copy(mesh.matrixWorld).invert();
  rig.node.matrixWorldNeedsUpdate = true;
  if (rig.rail.visible) writeRail(rig.rail, source, target, groundY, channel.delay);
}

function fieldInstances(name, geometry, color, opacity) {
  const material = new THREE.MeshBasicMaterial({
    color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, STRIKE_COUNT);
  mesh.name = name;
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return mesh;
}

function fieldActivity(boundary) {
  const shaft = new THREE.ConeGeometry(.14, 1, 5);
  shaft.rotateZ(Math.PI);
  const disk = new THREE.RingGeometry(.28, .55, 8);
  disk.rotateX(-Math.PI / 2);
  const strikes = fieldInstances('microdrone-descent', shaft, 0x99f7ff, .86);
  const flashes = fieldInstances('microdrone-ground-flash', disk, 0xc8ffff, .83);
  boundary.add(strikes, flashes);
  return { strikes, flashes, pose: new THREE.Object3D() };
}

function writeFieldActivity(activity, effect, groundY, visible, reduced) {
  const { strikes, flashes, pose } = activity;
  strikes.count = flashes.count = 0;
  if (effect.delay > 0 || effect.t <= 0) return;
  const count = reduced ? 2 : STRIKE_COUNT;
  const cycle = reduced ? .70 : .53;
  for (let i = 0; i < count; i++) {
    const clock = -effect.t + i * cycle / count;
    const sequence = Math.floor(clock / cycle);
    const age = clock - sequence * cycle;
    const seed = sequence * 3 + i * 11 + effect.x * .11 + effect.z * .17;
    const angle = seed * 2.4;
    const radius = effect.radius * (.48 + .31 * Math.sin(seed * .79));
    const x = effect.x + Math.cos(angle) * radius;
    const z = effect.z + Math.sin(angle) * radius;
    if (!visible(x, z)) continue;
    const y = groundY(x, z);
    const travel = .25;
    if (age < travel && !reduced) {
      const p = age / travel;
      pose.position.set(x + .38 * (1 - p), y + 3.9 * (1 - p) + .33, z - .24 * (1 - p));
      pose.rotation.set(-.14, 0, -.14);
      pose.scale.set(.78 + .3 * p, .72 + p * .38, 1);
      pose.updateMatrix();
      strikes.setMatrixAt(strikes.count++, pose.matrix);
    } else if (age >= travel && age < .47) {
      const p = (age - travel) / .22;
      pose.position.set(x, y + .24, z);
      pose.rotation.set(0, angle, 0);
      pose.scale.setScalar(reduced ? .9 : 1.15 + .75 * Math.sin(p * Math.PI));
      pose.updateMatrix();
      flashes.setMatrixAt(flashes.count++, pose.matrix);
    }
  }
  if (strikes.count) strikes.instanceMatrix.needsUpdate = true;
  if (flashes.count) flashes.instanceMatrix.needsUpdate = true;
}

export function clearRykusFields(app) {
  for (const field of app._rykusFields || []) {
    field.removeFromParent();
    field.traverse(mesh => {
      mesh.geometry.dispose();
      mesh.material.dispose();
      if (mesh.isInstancedMesh) mesh.dispose();
    });
  }
  app._rykusFields = null;
}

export function syncRykusFields(app, heroes, visible, time) {
  let index = 0;
  for (const hero of heroes) for (const effect of hero.spells?.effects || []) {
    if (index >= FIELD_LIMIT || effect.key !== 'shrapnel' || !visible(effect.x, effect.z)) continue;
    const boundaries = app._rykusFields ||= [];
    if (!boundaries[index]) {
      const field = lines('microdrone-field', FIELD_EDGES * 2 + FIELD_EDGES / 2, CYAN);
      field.userData.activity = fieldActivity(field);
      app.scene.add(field);
      boundaries.push(field);
    }
    const boundary = boundaries[index++];
    boundary.visible = true;
    const groundY = (x, z) => app.map.groundY(x, z);
    // In Briarford the shared zone renderer owns the visible outline.
    // Keep the individual falling strikes, including per-strike fog checks.
    if (app.game?.conquest) {
      boundary.geometry.setDrawRange(0,0);
      boundary.userData.activity.strikes.material.color.setHex(0xffcc63);
      boundary.userData.activity.flashes.material.color.setHex(0xd6ff86);
    } else writeField(boundary, effect, groundY, time);
    writeFieldActivity(boundary.userData.activity, effect, groundY, visible, app.motionPreference?.matches);
  }
  for (let i = index; i < (app._rykusFields?.length || 0); i++) app._rykusFields[i].visible = false;
}
