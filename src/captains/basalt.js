import * as THREE from 'three';
import { shade, TAU } from './sculpt.js';

export const basalt=0x392633, night=0x221826, ash=0x724552;
export const fire=0xff5914, sunfire=0xffc442, spark=0xffef8b;

// Irregular plates with broad plane changes and a burnished edge. The
// narrow gaps between neighbouring plates reveal the hotter layer below.
export function scale(layer, c, center, normal, w, h, relief, angle=0, n=6) {
  const root=new THREE.Vector3(...center);
  const out=new THREE.Vector3(...normal).normalize();
  const u=new THREE.Vector3(out.z,0,-out.x);
  if(u.lengthSq()<.0001)u.set(1,0,0);
  u.normalize();
  const v=new THREE.Vector3().crossVectors(out,u);
  const point=(x,y,z,color=c)=>{
    const p=root.clone().addScaledVector(u,w*x).addScaledVector(v,h*y)
      .addScaledVector(out,relief*z);
    return [p.x,p.y,p.z,color];
  };
  const edge=[],cap=[];
  for(let j=0;j<n;j++) {
    const a=j*TAU/n+angle;
    const x=Math.sin(a)*(j%3?.932:1.074),y=Math.cos(a);
    edge.push(point(x,y,-.09,shade(c,.46)));
    cap.push(point(.7*x,.77*y,.798+.13*x,shade(c,j%2?1.863:1.221)));
  }
  layer.patch(c,[edge,cap],{closed:true,flat:true});
  layer.facet(c,cap,point(.061,-.027,1.113,c));
}

// Serrated fins have a dark leading edge and a luminous central ridge.
// Their tips bend rearward at rest, opening into a flare with each roar.
export function flare({paint},joint,height,width,lit=true) {
  const {cloth,light}=paint(joint);
  for(const s of [-1,1]) {
    const p=(x,y,z,c)=>[x*width*s,y*height,z*width,c];
    const root=p(0,-.051,.773,night),edge=p(0,.419,.441,basalt);
    const tip=p(0,1,-1.439,fire),notch=p(0,.239,-1.253,night);
    const spine=p(.657,.348,-.168,fire);
    cloth.facet(basalt,[root,edge,p(0,.807,-.251,ash),tip,spine],p(.401,.362,.379,ash));
    const flame=lit?light:cloth;
    flame.facet(fire,[tip,p(0,.532,-1.218,fire),p(.121,.397,-1.069,sunfire),notch,
      p(.222,.037,-.831,fire),root,spine],p(.456,.281,-.599,lit?spark:fire));
  }
}
