import * as THREE from 'three';

// Share one local axis between two grips. Project the upper grip into
// the reach of both shoulders, keeping the distance between hands
// constant through a sweeping attack. The support can disengage to cast.
export function brace({body,left,right,build},separation) {
  const primary=new THREE.Vector3(), secondary=new THREE.Vector3();
  const offset=new THREE.Vector3(), axis=new THREE.Vector3();
  const limit=build.upper+build.fore-.009;
  const constrain=(hand,origin)=>{
    axis.subVectors(hand,origin);
    if(axis.lengthSq()>limit*limit)hand.copy(origin).add(axis.setLength(limit));
  };
  return function support(free=0){
    const hand=right.hand;
    primary.set(-build.span,build.shoulder,0).applyQuaternion(body.quaternion).add(body.position);
    secondary.set(build.span,build.shoulder,0).applyQuaternion(body.quaternion).add(body.position);
    offset.set(0,-separation,0).applyQuaternion(hand.quaternion);
    secondary.sub(offset);
    if(free<.99){
      for(let i=0;i<4;i++){
        constrain(hand.position,primary);
        axis.subVectors(hand.position,secondary);
        const d=axis.length();
        if(d>limit)hand.position.addScaledVector(axis,-(1-limit/d)*(1-free));
      }
    }
    constrain(hand.position,primary);
    offset.add(hand.position);
    left.hand.position.lerp(offset,1-free);
    left.hand.quaternion.slerp(hand.quaternion,1-free);
  };
}
