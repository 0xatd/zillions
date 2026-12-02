// Rykus's full and LOD1 assets have the same authored hard-surface pivots.
// Bind his separated plates to a shared skeleton at runtime so the two
// resolutions use the same pose data and muzzle socket. Armor uses hard
// weights at this stage, so plates do not stretch through a joint.
import * as THREE from 'three';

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

  const skin = [];
  for (const { mesh, joint, vertices } of parts) {
    // assetClone already owns these geometry and material instances.
    const indices = new Uint16Array(vertices * 4);
    const weights = new Float32Array(vertices * 4);
    for (let i = 0; i < indices.length; i += 4) {
      indices[i] = joint;
      weights[i] = 1;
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
  return { limbs: { legL, legR, armL, armR }, weapon, chest };
}
