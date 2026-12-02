// Fracture cues use their own render budget and read simulation state, so
// crowded attacks, a paused match, and resumed casts show the same cues.
import * as THREE from 'three';
import { spellOpponents } from './hero-spells.js';

const MARK_LIMIT = 16;
const SEAM_LIMIT = 8;

function markerBatch(radius, inner, color, opacity) {
  const geometry = new THREE.RingGeometry(inner, radius, 4);
  const material = new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false });
  const batch = new THREE.InstancedMesh(geometry, material, MARK_LIMIT);
  batch.count = 0;
  batch.frustumCulled = false;
  return batch;
}

function seamBatch(width, length, color, opacity) {
  const geometry = new THREE.PlaneGeometry(width, length);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    color, opacity, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const batch = new THREE.InstancedMesh(geometry, material, SEAM_LIMIT);
  batch.count = 0;
  batch.frustumCulled = false;
  return batch;
}

export function clearTynorCues(app) {
  if (!app._tynorCues) return;
  for (const mesh of app._tynorCues.batches) {
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh.dispose();
  }
  app._tynorCues = null;
}

export function syncTynorCues(app, game, hero, visible) {
  const effects = [];
  for (const caster of game.heroes) for (const effect of caster.spells?.effects || []) {
    if (effects.length >= SEAM_LIMIT) break;
    if (caster.key !== 'nightshed' && effect.key === 'faultline' && visible(effect.x, effect.z)) {
      effects.push({ effect, range: caster.def.abilities[effect.slot].range });
    }
  }
  const fractures = hero?.spells?.fractures;
  const marked = [];
  if (!hero?.dead && fractures && Object.keys(fractures).length) for (const enemy of spellOpponents(game, hero)) {
    if (marked.length >= MARK_LIMIT) break;
    if (!enemy.dead && enemy.hp > 0 && fractures[enemy.id] > game.time && visible(enemy.x, enemy.z)) {
      marked.push(enemy);
    }
  }
  if (!app._tynorCues && !effects.length && !marked.length) return;
  if (!app._tynorCues) {
    const shadow = markerBatch(0.43, 0.20, 0x1a0b2e, 0.96);
    const marks = markerBatch(0.36, 0.27, 0xf0d7ff, 1);
    const seams = seamBatch(1, 1, 0x9c53e8, 0.58);
    const tips = seamBatch(1, 1, 0xf4ddff, 0.96);
    const batches = [seams, tips, shadow, marks];
    batches.forEach((batch, index) => { batch.renderOrder = 30 + index; app.scene.add(batch); });
    app._tynorCues = { shadow, marks, seams, tips, batches, pose: new THREE.Object3D() };
  }

  const { shadow, marks, seams, tips, batches, pose } = app._tynorCues;
  marks.count = shadow.count = marked.length;
  for (const [i, enemy] of marked.entries()) {
    const light = Math.min(1, (fractures[enemy.id] - game.time) / 1.2);
    const altitude = enemy.def.airHeight || 0;
    const height = Math.max(1.65, 1.45 * (enemy.def.scale || 1));
    pose.position.set(enemy.x, app.map.groundY(enemy.x, enemy.z) + altitude + height, enemy.z);
    pose.scale.setScalar(0.76 + light * 0.24);
    pose.quaternion.copy(app.camera.quaternion);
    pose.updateMatrix();
    marks.setMatrixAt(i, pose.matrix);
    shadow.setMatrixAt(i, pose.matrix);
  }

  seams.count = tips.count = effects.length;
  for (const [i, { effect, range }] of effects.entries()) {
    const length = Math.max(0.18, Math.min(3.2, range - effect.remaining));
    const x = effect.x - effect.dx * length * 0.5;
    const z = effect.z - effect.dz * length * 0.5;
    pose.rotation.set(0, Math.atan2(effect.dx, effect.dz), 0);
    pose.position.set(x, Math.max(app.map.groundY(x, z), app.map.groundY(effect.x, effect.z)) + .19, z);
    pose.scale.set(effect.radius * 0.78, 1, length);
    pose.updateMatrix();
    seams.setMatrixAt(i, pose.matrix);
    pose.position.set(effect.x, app.map.groundY(effect.x, effect.z) + .23, effect.z);
    pose.scale.set(effect.radius * 2, 1, .18);
    pose.updateMatrix();
    tips.setMatrixAt(i, pose.matrix);
  }
  for (const batch of batches) if (batch.count) batch.instanceMatrix.needsUpdate = true;
}
