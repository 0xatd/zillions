import * as THREE from 'three';
import { environmentMaterial } from './environment-art.js';
import { Surface, TAU, shade } from './captains/sculpt.js';

// Stationary scenery follows the same profile convention as the heroes.
// All of a landmark's stone, wood, patina and foliage share one buffer.
export class Masonry extends Surface {
  geometry() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.points, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }

  mesh(name, shadows = true, finish = 'rock') {
    const material = environmentMaterial(finish, { vertexColors:true, side:THREE.DoubleSide });
    const mesh = new THREE.Mesh(this.geometry(), material);
    mesh.name = name;
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    mesh.raycast = () => {};
    return mesh;
  }

  // Lower rim, carved shoulder and sunlit lip of an ashlar block.
  block(c, x,y,z, w,h,d, angle = 0, bevel = .05) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const chamfer = Math.min(w*.2,h*.36,d*.2,bevel);
    const edge = (u,v) => [[-u,v], [u,v], [u,-v], [-u,-v]];
    const loop = (lift, inset, color) => edge(w*.5-inset,d*.5-inset)
      .map(([u,v]) => [x + cos*u - sin*v, y+lift, z + sin*u + cos*v, color]);
    this.patch(c, [
      loop(0,0,shade(c,.62)), loop(h-chamfer,0,c),
      loop(h,chamfer,shade(c,1.17)),
    ], { closed:true, caps:true, flat:true });
  }

  // Uneven banks of broken stone. Each silhouette is carved from a few
  // staggered layers. The grass cap is part of this same solid.
  rock(rng, x,y,z, w,h,d, c, moss) {
    const turn = rng()*TAU, n = 6, dir = rng()-.5;
    const lean = dir * w*.63;
    const angles = Array.from({length:n},(_,i) => turn+(i+rng()*.28)*TAU/n);
    const lengths = angles.map(() => .72 + rng()*.28);
    const tones = angles.map(() => .71 + rng()*.55);
    const layer = (lift,width,tint) => angles.map((a,i) => {
      const size = lengths[i]*width;
      return [
        x + w*size*Math.sin(a) + lean*lift,
        y + h*(lift + .24*dir*Math.sin(a) + .073*Math.cos(a) + .043*rng()),
        z + d*size*Math.cos(a),
        shade(tint,tones[i]),
      ];
    });
    this.patch(c, [
      layer(-.15,1.04,shade(c,.23)), layer(.36,1,c),
      ...(h>1.25 ? [layer(.46,.83,shade(c,1.4)), layer(.5,.9,shade(c,.56))] : []),
      layer(.84,.8,c), layer(.915,.71,shade(c,1.27)),
      layer(.99,.61,moss || shade(c,1.39)),
    ], { closed:true, caps:true, flat:true });
  }
}
