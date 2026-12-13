import * as THREE from 'three';
import { aimShape } from './aim-shape.js';

// A single ground mesh, reused while the pointer moves. Sample the same
// public terrain used for pathing. The preview never inspects hidden units.
export function createAimRibbon() {
  const geometry = new THREE.BufferGeometry();
  // 34 edges with three triangles each, plus two arrow heads.
  const position = new THREE.BufferAttribute(new Float32Array(108 * 9), 3);
  const color = new THREE.BufferAttribute(new Float32Array(108 * 12), 4);
  position.setUsage(THREE.DynamicDrawUsage);
  color.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', color);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, side:THREE.DoubleSide,
  }));
  mesh.material.forceSinglePass = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.visible = false;
  mesh.name = 'directional-cast';
  const light = new THREE.Color(0x99ffec);
  const tint = new THREE.Color();
  let count;
  function draw(map, hero, point, ability) {
    const shape = aimShape(hero, point, ability);
    mesh.visible = !!shape;
    if (!shape) return;
    const { outline, center, end, dx, dz } = shape;
    tint.setHex(ability.color || 0x65ffcc).lerp(light, .43);
    count = 0;
    function vertex({ x, z }, c, opacity) {
      position.setXYZ(count, x, map.groundY(x, z) + .15, z);
      color.setXYZW(count++, c.r, c.g, c.b, opacity);
    }
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length];
      vertex(center, tint, .06);
      vertex(a, tint, .19);
      vertex(b, tint, .19);
      const vx = b.x - a.x, vz = b.z - a.z;
      const scale = .09 / Math.max(.001, Math.hypot(vx, vz));
      const p = { x:a.x + vz * scale, z:a.z - vx * scale };
      const q = { x:b.x + vz * scale, z:b.z - vx * scale };
      vertex(a, light, .96);
      vertex(b, light, .96);
      vertex(q, tint, .68);
      vertex(a, light, .96);
      vertex(q, tint, .68);
      vertex(p, tint, .68);
    }
    for (const sign of [-1, 1]) {
      vertex(end, light, 1);
      vertex({ x:end.x - dx * .66 + sign * dz * .41, z:end.z - dz * .66 - sign * dx * .41 }, tint, .9);
      vertex({ x:end.x - dx * .4, z:end.z - dz * .4 }, light, .95);
    }
    geometry.setDrawRange(0, count);
    position.needsUpdate = color.needsUpdate = true;
    return end;
  }
  return { mesh, draw };
}
