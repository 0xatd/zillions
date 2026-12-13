// One instanced batch per visible silhouette. The generic crowd uses a small
// standing box. Distant specialists keep a compact outline of their role.
import * as THREE from 'three';
import { vertexColorModel } from './horde-art.js';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const LIGHT = 0xffffff;
const MID = 0xb3b3b3;
const DARK = 0x595959;

// A field soldier is visible even on low graphics. Keep the cloak, helm
// and shield readable in a single batch per side instead of a blue box.
function footGuard(m, cloth, crest) {
  for (const x of [-.105, .105]) m.box(0x35415b, .14, .34, .17, x, .17, x * .45);
  m.box(cloth, .46, .47, .31, 0, .55, 0);
  m.box(cloth, .47, .53, .09, 0, .51, -.19, .19);
  m.box(0x48506a, .31, .24, .31, 0, .86, 0);
  m.ell(0xc8d9d3, .224, 0, .979, 0, 1, .78, 1, 6, 4);
  m.box(crest, .094, .15, .42, 0, 1.13, -.054);
  m.box(0xeec979, .32, .44, .08, -.23, .555, .208);
  m.box(cloth, .255, .35, .09, -.23, .555, .22);
  m.box(0xf7ead1, .085, .52, .072, .29, .75, .18, .32);
}

const silhouettes = {
  alliedGuard(m) { footGuard(m, 0x128a8d, 0x72ffe9); },
  rivalGuard(m) { footGuard(m, 0xc34052, 0xff9a71); },
  scout_jeep(m) {
    m.bevel(LIGHT, 0.82, 0.43, 1.34, 0.11, 0, 0.42, 0);
    m.bevel(MID, 0.54, 0.25, 0.53, 0.08, 0, 0.72, -0.1);
    for (const x of [-0.44, 0.44]) {
      for (const z of [-0.4, 0.4]) m.cyl(DARK, 0.16, 0.16, 0.14, x, 0.16, z, 0, 0, Math.PI / 2, 6);
    }
  },
  siege_tank(m) {
    m.bevel(LIGHT, 1.45, 0.4, 1.72, 0.08, 0, 0.43, 0);
    m.bevel(MID, 0.85, 0.32, 0.8, 0.08, 0, 0.78, 0);
    m.box(LIGHT, 0.13, 0.13, 1.06, 0, 0.82, 0.78);
    for (const x of [-0.65, 0.65]) m.bevel(DARK, 0.32, 0.34, 1.8, 0.08, x, 0.19, 0);
  },
  gunship(m) {
    m.bevel(LIGHT, 0.68, 0.38, 1.31, 0.1, 0, 0, 0.2);
    m.bevel(MID, 0.21, 0.24, 0.95, 0.06, 0, 0.06, -0.81);
    m.box(DARK, 1.32, 0.06, 0.13, 0, 0.42, 0);
    m.box(DARK, 0.13, 0.06, 1.32, 0, 0.42, 0);
  },
  anti_air(m) {
    m.bevel(MID, 0.45, 0.69, 0.43, 0.08, 0, 0.41, 0);
    m.ell(LIGHT, 0.18, 0, 0.92, 0.14);
    for (const x of [-0.27, 0.27]) m.box(LIGHT, 0.23, 0.30, 0.47, x, 0.94, -0.1, -0.22);
  },
  strike_plane(m) {
    m.bevel(LIGHT, 0.44, 0.22, 1.84, 0.09, 0, 0, 0);
    for (const side of [-1, 1]) {
      m.bevel(MID, 1.12, 0.12, 0.47, 0.05, side * 0.59, 0, -0.24, 0, side * 0.48);
      m.box(LIGHT, 0.12, 0.25, 0.31, side * 0.27, 0.13, -0.63);
    }
  },
  breaker(m) {
    m.ell(LIGHT, 0.45, 0, 0.62, -0.05, 1.1, 0.73, 1.5);
    for (const x of [-0.34, 0.34]) m.ell(MID, 0.26, x, 0.31, 0.28, 0.85, 0.82, 1.58);
  },
  brood(m) {
    m.ell(MID, 0.22, 0, 0, 0, 0.91, 0.59, 2.1);
    for (const x of [-0.40, 0.40]) m.ell(LIGHT, 0.19, x, 0, -0.1, 2.1, 0.24, 1.53);
  },
  spore(m) {
    m.ell(MID, 0.28, 0, 0.30, 0, 1.35, 0.70, 1.32);
    m.cap(LIGHT, 0.16, 0.31, 0, 0.57, 0.15, 0.18);
    m.ell(DARK, 0.14, 0, 0.83, 0.19, 1, 0.35, 0.82);
  },
};

export class UnitImpostors {
  constructor(scene, max) {
    this.scene = scene;
    this.max = max;
    this.batches = new Map();
    this.material = new THREE.MeshLambertMaterial({ flatShading: true, vertexColors: true });
  }

  _batch(key) {
    const existing = this.batches.get(key);
    if (existing) return existing;
    const model = vertexColorModel();
    if (key) silhouettes[key](model);
    else model.box(LIGHT, 0.46, 0.92, 0.3, 0, 0.5, 0);
    const mesh = new THREE.InstancedMesh(model.build(), this.material, this.max);
    mesh.name = key ? 'unit-impostors-' + key : 'unit-impostors';
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    this.scene.add(mesh);
    const batch = { mesh, cursor: 0 };
    this.batches.set(key, batch);
    return batch;
  }

  begin() { for (const batch of this.batches.values()) batch.cursor = 0; }

  write(x, y, z, yaw, sx, sy, sz, color, key) {
    const batch = this._batch(Object.hasOwn(silhouettes, key) ? key : '');
    const i = batch.cursor;
    if (i >= this.max) return;
    batch.cursor = i + 1;
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(0, yaw, 0);
    _dummy.scale.set(sx, sy, sz);
    _dummy.updateMatrix();
    batch.mesh.setMatrixAt(i, _dummy.matrix);
    _color.set(color);
    batch.mesh.setColorAt(i, _color);
  }

  commit() {
    for (const { mesh, cursor } of this.batches.values()) {
      if (!mesh.count && !cursor) continue;
      mesh.count = cursor;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  dispose() {
    for (const { mesh } of this.batches.values()) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.batches.clear();
    this.material.dispose();
  }
}

const _proj = new THREE.Matrix4();
const _sphere = new THREE.Sphere();

export function cameraFrustum(camera, frustum) {
  // The renderer has not updated matrices yet for this frame.
  camera.updateMatrixWorld();
  _proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(_proj);
  return frustum;
}

export function sphereVisible(frustum, x, y, z, radius) {
  _sphere.center.set(x, y, z);
  _sphere.radius = radius;
  return frustum.intersectsSphere(_sphere);
}

// Keep the threat's authored silhouette where a player must react to it.
// Distance-only Low LOD otherwise turns a spitter into a box before its
// acid is even in range. Distant crowds still use the shared cheap batch.
export function combatSilhouette(unit, hero) {
  if (unit?.boss || unit?.windup || (hero && hero.target === unit)) return true;
  return !!hero && !hero.dead && unit.type !== 'walker'
    && Math.hypot(unit.x - hero.x, unit.z - hero.z) <= 19;
}
