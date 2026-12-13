import * as THREE from 'three';

// Ground markers only. A pursuit remembers where it was clicked, never a
// moving enemy's coordinates. There is no inferred path through fog.
export function markRoute(app, path) {
  const field = app.fieldArt;
  if (!field) return;
  if (!path?.pending.length) {
    if (field.markers) field.markers.visible = false;
    return;
  }
  let mesh = field.markers;
  if (!mesh) {
    const geometry = new THREE.RingGeometry(.26,.355,16).rotateX(-Math.PI/2);
    const material = new THREE.MeshBasicMaterial({ transparent:true, depthWrite:false, opacity:.87 });
    mesh = new THREE.InstancedMesh(geometry,material,16);
    mesh.name = 'hero-waypoints';
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.renderOrder = 12;
    field.root.add(mesh);
    field.markers = mesh;
  }
  mesh.visible = true;
  if (mesh.userData.first === path.pending[0] && mesh.count === path.pending.length*2) return;
  mesh.userData.first = path.pending[0];
  mesh.count = 0;
  const matrix = new THREE.Matrix4(), color = new THREE.Color();
  for (const point of path.pending) {
    const { x,z } = point;
    const y = app.map.groundY(x,z) + .115;
    matrix.makeScale(1.39,1,1.39).setPosition(x,y,z);
    mesh.setMatrixAt(mesh.count,matrix);
    mesh.setColorAt(mesh.count++,color.setHex(0x223947));
    matrix.identity().setPosition(x,y+.01,z);
    mesh.setMatrixAt(mesh.count,matrix);
    mesh.setColorAt(mesh.count++,color.setHex(point.k === 'attack' ? 0xffaa74 : 0x90ffe0));
  }
  mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
}
