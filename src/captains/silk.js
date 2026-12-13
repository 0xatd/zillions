import * as THREE from 'three';
import { joint, TAU } from './sculpt.js';

// The thread has no floating endpoints. Solve its little curved segments
// after both wrists are posed, so their end points coincide even in a hit.
export function filament({paint,node,after}, start, end, {color,width=.009,count=8,sag=.133}={}) {
  const pieces=[];
  for(let i=0;i<count;i++){
    const pivot=joint(node,'thread_'+i);
    const {light}=paint(pivot);
    light.stack(color,[[0,width],[1,width]],4,{caps:false});
    pieces.push(pivot);
  }
  const up=new THREE.Vector3(0,1,0);
  const a=new THREE.Vector3(), b=new THREE.Vector3();
  const next=new THREE.Vector3(), point=new THREE.Vector3(), direction=new THREE.Vector3();
  after.push(({time,spell,surge,wind,down,motion,step})=>{
    start(a);
    end(b);
    point.copy(a);
    for(let i=0;i<count;i++) {
      const pivot=pieces[i];
      const t=(i+1)/count, arc=Math.sin(Math.PI*t);
      next.lerpVectors(a,b,t);
      next.y+=arc*((.021*Math.sin(time*4.241+TAU*t)*motion
        -sag)*(1-.67*wind)+.093*step+.366*surge);
      next.z+=arc*(.083+.114*spell+.078*Math.sin(time*2.375+TAU*t)*motion);
      direction.subVectors(next,point);
      const length=direction.length();
      const size=(1+.58*spell+.341*wind)*(1-.999*down);
      pivot.position.copy(point);
      pivot.quaternion.setFromUnitVectors(up,direction.normalize());
      pivot.scale.set(size,length,size);
      point.copy(next);
    }
  });
}
