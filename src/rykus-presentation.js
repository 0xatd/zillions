// Presentation for Rykus. Pending abilities are read from the same simulation
// state that survives replay and reconnect. No render timer owns a cast.
import * as THREE from 'three';

const CYAN = 0x72efff;
const VIOLET = 0xb9caff;
const FIELD_EDGES = 24;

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
  const rail = lines('rail-target-lock', 22, CYAN);
  const optic = lines('optic-overclock', 16, VIOLET);
  // Microdrone Field has three charges, but all can recharge before a long
  // field finishes under imported modifiers. Grow only to the active count.
  const fields = [];
  node.add(rail, optic);
  return { node, rail, optic, fields };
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

function writeScope(mesh, hero, groundY, t) {
  const out = writer(mesh);
  const radius = 1.13;
  for (let i = 0; i < 4; i++) {
    const a = hero.facing + i * Math.PI / 2;
    const x = hero.x + Math.sin(a) * radius, z = hero.z + Math.cos(a) * radius;
    for (const sign of [-1, 1]) {
      const tx = x + Math.sin(a + sign * 1.25) * 0.34, tz = z + Math.cos(a + sign * 1.25) * 0.34;
      out.point(x, groundY(x, z) + 0.1, z);
      out.point(tx, groundY(tx, tz) + 0.1, tz);
    }
  }
  out.finish();
  mesh.material.opacity = 0.68 + Math.sin(t * 8) * 0.14;
}

function writeRail(mesh, source, target, groundY, delay) {
  const out = writer(mesh);
  const targetY = groundY(target.x, target.z) + (target.def?.airHeight || 0) + 0.58;
  const focus = Math.max(0, Math.min(1, (2 - delay) / 2));
  const radius = 0.64 - focus * 0.26;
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
  out.finish();
  mesh.material.opacity = 0.32 + focus * 0.48;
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

export function syncRykusTells(rig, mesh, hero, { channel, target, source, visible, groundY, time }) {
  const opticActive = !hero.dead && hero.spells?.aimT > 0;
  const zoneActive = hero.spells?.effects?.some(field => field.key === 'shrapnel') || false;
  rig.rail.visible = !!(channel && target && source);
  rig.optic.visible = opticActive;
  for (const fieldMesh of rig.fields) fieldMesh.visible = false;
  if (!rig.rail.visible && !opticActive && !zoneActive) return;

  // Cancel the model root's follow/rotation/scale. Vertices are in world space
  // so a deployed field stays where it landed while its caster moves away.
  mesh.updateWorldMatrix(true, false);
  rig.node.matrix.copy(mesh.matrixWorld).invert();
  rig.node.matrixWorldNeedsUpdate = true;
  if (rig.rail.visible) writeRail(rig.rail, source, target, groundY, channel.delay);
  if (opticActive) writeScope(rig.optic, hero, groundY, time);
  let index = 0;
  for (const field of hero.spells?.effects || []) {
    if (field.key !== 'shrapnel' || !visible(field.x, field.z)) continue;
    if (index === rig.fields.length) {
      const boundary = lines('microdrone-field', FIELD_EDGES * 2 + FIELD_EDGES / 2, CYAN);
      rig.fields.push(boundary);
      rig.node.add(boundary);
    }
    const boundary = rig.fields[index++];
    boundary.visible = true;
    writeField(boundary, field, groundY, time);
  }
}
