// Rykus's full and LOD1 assets have the same authored hard-surface pivots.
// Bind his separated plates to a shared skeleton at runtime so the two
// resolutions use the same pose data and muzzle socket.
import * as THREE from 'three';
import { RYKUS_SHIN, RYKUS_THIGH } from './rykus-animation.js';

const JOINTS = ['body', 'leg_l', 'leg_r', 'arm_l', 'arm_r', 'weapon'];

export function bindRykusRig(model) {
  const pivots = JOINTS.map(name => model.getObjectByName(name));
  if (pivots.some(part => !part?.parent || part.isMesh || part.isBone)) return null;

  const parts = [];
  model.traverse(mesh => {
    if (!mesh.isMesh || mesh.isSkinnedMesh) return;
    const positions = mesh.geometry.getAttribute('position');
    if (!positions?.count) return;
    let joint = -1;
    for (let parent = mesh.parent; parent && joint < 0; parent = parent.parent) joint = pivots.indexOf(parent);
    if (joint < 0) return;
    parts.push({ mesh, joint, vertices: positions.count });
  });
  if (!parts.length) return null;

  const bones = pivots.map(pivot => {
    const bone = new THREE.Bone();
    bone.copy(pivot, false);
    pivot.parent.add(bone);
    for (const child of [...pivot.children]) bone.add(child);
    pivot.removeFromParent();
    return bone;
  });

  // Keep the waist/pelvis parent neutral. A separate chest bone carries the
  // upper armor, both shoulders, rifle and socket as one rigid assembly.
  const [pelvis, legL, legR, armL, armR, weapon] = bones;
  const chest = new THREE.Bone();
  chest.name = 'rykus_chest';
  for (const child of [...pelvis.children]) {
    if (child !== legL && child !== legR) chest.add(child);
  }
  pelvis.add(chest);
  bones[0] = chest;

  // Each authored leg is a single mesh. Blend around the knee and ankle
  // so the suit flexes at its joints while the armor plates stay rigid.
  const legJoints = [legL, legR].map(hip => {
    const knee = new THREE.Bone();
    knee.name = hip.name + '_knee';
    knee.position.y = -RYKUS_THIGH;
    hip.add(knee);
    const ankle = new THREE.Bone();
    ankle.name = hip.name + '_ankle';
    ankle.position.y = -RYKUS_SHIN;
    knee.add(ankle);
    const kneeIndex = bones.length;
    bones.push(knee, ankle);
    return { hip, knee, ankle, kneeIndex };
  });

  const skin = [];
  for (const { mesh, joint, vertices } of parts) {
    // assetClone already owns these geometry and material instances.
    const indices = new Uint16Array(vertices * 4);
    const weights = new Float32Array(vertices * 4);
    const leg = legJoints[joint - 1];
    const positions = mesh.geometry.getAttribute('position');
    for (let i = 0; i < indices.length; i += 4) {
      indices[i] = joint;
      weights[i] = 1;
      if (leg) {
        const depth = -positions.getY(i / 4);
        const knee = THREE.MathUtils.smoothstep(depth, RYKUS_THIGH - .075, RYKUS_THIGH + .085);
        const ankle = THREE.MathUtils.smoothstep(depth, RYKUS_THIGH + RYKUS_SHIN - .05, RYKUS_THIGH + RYKUS_SHIN + .035);
        indices[i + 1] = leg.kneeIndex;
        indices[i + 2] = leg.kneeIndex + 1;
        weights[i] = 1 - knee;
        weights[i + 1] = knee * (1 - ankle);
        weights[i + 2] = knee * ankle;
      }
    }
    mesh.geometry.setAttribute('skinIndex', new THREE.BufferAttribute(indices, 4));
    mesh.geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
    const replacement = new THREE.SkinnedMesh(mesh.geometry, mesh.material);
    // Copy the Object3D and Mesh state without copying the removed rigid mesh
    // as a SkinnedMesh and overwriting its new bind state.
    THREE.Mesh.prototype.copy.call(replacement, mesh, false);
    replacement.frustumCulled = false; // _syncUnits already culls the character
    mesh.parent.add(replacement);
    for (const child of [...mesh.children]) replacement.add(child);
    mesh.removeFromParent();
    skin.push(replacement);
  }

  model.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  for (const mesh of skin) mesh.bind(skeleton, mesh.matrixWorld);
  model.userData.rykusSkeleton = skeleton;
  return { limbs: { legL, legR, armL, armR }, weapon, chest, walk: { legJoints, scale: model.scale.y } };
}

export function applyRykusWalk(walk, pose) {
  [pose.left, pose.right].forEach(({ hip, knee, ankle }, index) => {
    const joints = walk.legJoints[index];
    joints.hip.rotation.x = hip;
    joints.knee.rotation.x = knee;
    joints.ankle.rotation.x = ankle;
  });
}
