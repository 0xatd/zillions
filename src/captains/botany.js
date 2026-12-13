import * as THREE from 'three';
import { joint, blend, shade, TAU } from './sculpt.js';

export const grove = [0xb4d856,0x609537,0x276238,0x264936,0xe6ca55];
export const blossom = [0xf687a6,0xffd1cf,0xffdb64];
export const jasmine = [0xffefb6,0xffffff,0xfabb32];

// Fold along the midrib. The blade flares on one side before drawing
// to a tip, so even very economical leaves have a three-dimensional curl.
export function leaf(layer,c,base,tip,w,normal=[0,0,1],bend=.13) {
  const a=new THREE.Vector3(...base),b=new THREE.Vector3(...tip);
  const stem=new THREE.Vector3().subVectors(b,a);
  const facing=new THREE.Vector3(...normal);
  const tangent=new THREE.Vector3().crossVectors(stem,facing);
  if(tangent.lengthSq()<.00001)tangent.set(1,0,0);
  tangent.normalize();
  facing.crossVectors(tangent,stem).normalize();
  const point=(t,x,z,color=c)=>{
    const p=a.clone().addScaledVector(stem,t).addScaledVector(tangent,x*w)
      .addScaledVector(facing,z*w);
    return [p.x,p.y,p.z,color];
  };
  const root=shade(c,.71), pale=shade(c,1.59);
  layer.patch(c,[
    [point(0,0,0,root),point(.02,.01,.039,root),point(.01,.04,0,root)],
    [point(.329,-.914,bend),point(.371,0,.391+bend,pale),point(.352,1,bend,shade(c,.87))],
    [point(.643,-.641,bend*.69),point(.679,0,bend+.298,pale),point(.73,.418,bend*.76)],
    [point(.982,-.02,0),point(1,0,0,pale),point(.979,.019,0)],
  ]);
}

export function flower({paint},parent,x,y,z,r,{
  palette=blossom, petals=5, pitch=-.61, yaw=0, turn=0,
}={}) {
  const anchor=joint(parent,'bloom',x,y,z,pitch,yaw,turn);
  const {cloth,light}=paint(anchor);
  const [pink,lightPink,pollen]=palette;
  const place=(a,w,z,tint)=>[Math.sin(a)*w*r,Math.cos(a)*w*r,z*r,tint];
  const center=[];
  for(let i=0;i<petals;i++) {
    const a=i*TAU/petals;
    const half=2.69/petals;
    const d=i%2?.216:.173;
    const color=i%2?pink:blend(pink,lightPink,.21);
    cloth.facet(color,[
      place(a,.03,.05,shade(pink,.7)),place(a-half,.66,d,color),
      place(a-half*.42,1,d+.117,lightPink),place(a+half*.42,.957,d+.084,lightPink),
      place(a+half,.713,d,color),
    ],place(a,.63,.12,color));
    center.push(place(a,.294,.208,pollen));
  }
  light.facet(pollen,center,place(0,0,.438,0xfffbc0));
  return anchor;
}
