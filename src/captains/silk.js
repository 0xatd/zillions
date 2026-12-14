import * as THREE from 'three';
import { joint, TAU } from './sculpt.js';
import { star } from './inlays.js';
import { ease } from './rig.js';

// The thread has no floating endpoints. Solve its little curved segments
// after both wrists are posed, so their end points coincide even in a hit.
export function filament({paint,node,after,afterBlend}, start, end, {color,width=.009,count=8,sag=.133}={}) {
  const pieces=[];
  for(let i=0;i<count;i++){
    const pivot=joint(node,'thread_'+i);
    const {light}=paint(pivot);
    light.stack(color,[[0,width],[1,width]],4,{caps:false});
    pieces.push(pivot);
  }
  const light=joint(node,'silver_transfer');
  star(paint(light).light,0xfffbeb,0,0,0,.061,.074);
  const up=new THREE.Vector3(0,1,0);
  const a=new THREE.Vector3(), b=new THREE.Vector3();
  const next=new THREE.Vector3(), point=new THREE.Vector3(), direction=new THREE.Vector3();
  function connect(piece,to) {
    direction.subVectors(to,piece.position);
    piece.scale.y=direction.length();
    piece.quaternion.setFromUnitVectors(up,direction.normalize());
  }
  let lastProgress=0;
  afterBlend.push(()=>{
    start(pieces[0].position);
    end(b);
    const segment=Math.min(count-1,Math.floor(lastProgress*count));
    for(let i=0;i<count;i++) {
      const to=pieces[i+1]?.position || b;
      connect(pieces[i],to);
      if(i===segment) light.position.lerpVectors(pieces[i].position,to,lastProgress*count-i);
    }
  });
  after.push(({time,cast,charge,spell,surge,wind,down,motion,step,triumph,fromLastPose})=>{
    // A glint crosses toward the palm on a spell and returns to the
    // spindle on a basic shot. It follows the actual woven segments.
    const progress=triumph?ease(.241,.815,triumph):spell?ease(.957,.452,cast):ease(.985,.093,charge);
    if(!fromLastPose || !down)lastProgress=progress;
    const segment=Math.min(count-1,Math.floor(progress*count));
    light.scale.setScalar(.001+Math.sin(Math.PI*progress)*(1-down)*motion);
    light.rotation.z=progress*2.73;
    start(a);
    end(b);
    point.copy(a);
    for(let i=0;i<count;i++) {
      const pivot=pieces[i];
      const t=(i+1)/count, arc=Math.sin(Math.PI*t);
      next.lerpVectors(a,b,t);
      next.y+=arc*((.021*Math.sin(time*4.241+TAU*t)*motion
        -sag)*(1-.67*wind)+.069*step+.157*surge);
      next.z+=arc*(.083+.114*spell+.078*Math.sin(time*2.375+TAU*t)*motion);
      const size=(1+.58*spell+.341*wind)*(1-.999*down);
      pivot.position.copy(point);
      pivot.scale.x=pivot.scale.z=size;
      connect(pivot,next);
      if(i===segment)light.position.lerpVectors(point,next,progress*count-i);
      point.copy(next);
    }
  });
}
