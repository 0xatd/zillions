import * as THREE from 'three';
import { shade } from './sculpt.js';

// A layered vane, curling toward its narrow tip. A raised, offset shaft
// casts a hard line between the two sides, right through the small notch.
export function feather(layer, palette, base, tip, width, normal, arc=.39, curve=.18) {
  const [deep,mid,shine]=palette;
  const root=new THREE.Vector3(...base);
  const length=new THREE.Vector3(...tip).sub(root);
  const cross=new THREE.Vector3(...normal);
  const tangent=new THREE.Vector3().crossVectors(length,cross);
  if(tangent.lengthSq()<.0001)tangent.set(1,0,0);
  tangent.normalize();
  cross.crossVectors(tangent,length).normalize();
  const point=(t,u,depth,c)=>{
    const hump=4*t*(1-t);
    const p=root.clone().addScaledVector(length,t)
      .addScaledVector(tangent,(u+curve*hump)*width)
      .addScaledVector(cross,(hump*arc+depth)*width);
    return [p.x,p.y,p.z,c];
  };
  const row=(t,w,c)=>{
    const k=t===.621?.53:1, cut=t===.621?.089:0;
    return [
      point(t-.035*w,-w,.021,shade(c,.691)),point(t,0,.354*w,c),
      point(t-cut,k*w*.971,0,shade(c,.498)),
    ];
  };
  layer.patch(mid,[
    row(0,.131,deep),row(.231,.839,mid),row(.46,.996,shine),
    row(.571,.872,mid),row(.621,.817,mid),row(.763,.616,shine),row(1,.012,mid),
  ]);
  layer.triangle(shine,point(.169,.004,.264,mid),point(.456,.119,.369),
    point(.93,.027,.136,shade(shine,.784)));
}
