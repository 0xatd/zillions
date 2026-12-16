import * as THREE from 'three';
import { Stonework } from '../briarford-heraldry.js';
import { shade, TAU } from '../captains/sculpt.js';
import { randomPaint } from '../crown/scene-ground.js';

const stem=0x3d2f73,pearls=shade(0x94ffeb,1.71),vein=0x095876;
const leaves=[0x128f94,0x08a692,0x16839b,0x3277c2,0x22859b];

function fern(a,x,z,height,angle,reach,tint) {
  // Two folded faces share a ridgeline. Raise the tip upward on short
  // blades and let the longer ones bow out over the mist.
  const sx=Math.sin(angle),sz=Math.cos(angle);
  function fold(t,v,r,c) {
    const point=(w,lift,color)=>[x+sx*t*reach+sz*w,v*height+lift,z+sz*t*reach-sx*w,color];
    return [point(-r,0,c),point(0,r*.54,shade(c,1.6)),point(r,0,shade(c,.67))];
  }
  const w=height*.214;
  a.patch(vein,[fold(0,-.07,.052,0x1a244e),fold(.22,.4,w,vein),fold(.6,.836,w*1.033,tint),
    fold(1,1.19-reach*.305,.005,shade(tint,1.8))],{flat:true});
}

function cap(a,x,z,h,r,tilt,rare) {
  const tiltZ=tilt*.43,color=rare?0x7350cc:0x176dc7;
  a.tube(stem,[[x-tilt,-.08,z,.39*r],[x,.54*h,z+tiltZ,.241*r,.212*r,0x7587e4],
    [x,.86*h,z,.407*r,.314*r,pearls]],5,{flat:true});
  const section=(v,k,tint)=>Array.from({length:9},(_,i)=>{
    const ang=TAU*i/9,s=Math.sin(ang),c=Math.cos(ang),p=r*k;
    return [x+p*s,h+v*r+p*(tilt*s+tiltZ*c),z+p*c,shade(tint,i%2?.77:1.09)];
  });
  a.patch(color,[section(-.56,.22,vein),section(-.27,.88,0x40c9da),section(-.181,1,pearls),
    section(-.10,.952,color),section(.41,.733,color),section(.604,.27,rare?0xb888ed:0x36cbd4)],
    {closed:true,caps:true,flat:true});
  for(let j=0;j<3;j++) {
    const u=r*.35*Math.cos(TAU*j/3),v=r*.35*Math.sin(TAU*j/3);
    a.oval(pearls,x+u,h+r*.567+tilt*u+tiltZ*v,z+v,.108*r,.066*r,.145*r,5,3);
  }
}

function thicket(b,rand,index) {
  const a=new Stonework(),offset=TAU*rand();
  const caps=index%3===0?7:2;
  for(let j=0;j<14;j++) {
    const angle=j*2.405+offset;
    const radius=Math.sqrt(j/14)*(b.r-.67),x=radius*Math.sin(angle),z=radius*Math.cos(angle);
    const size=(.78+rand()*.64)*(j>9?.68:1);
    for(let k=0;k<6;k++) {
      const tint=leaves[Math.floor(rand()*leaves.length)];
      fern(a,x,z,size*(.57+.5*rand()),angle+k*2.39,.26+rand()*.751,tint);
    }
  }
  for(let j=0;j<caps;j++) {
    const angle=j*1.013+offset+.67;
    const radius=b.r*(.3+.43*rand()),r=.261+rand()*.36;
    cap(a,Math.sin(angle)*radius,Math.cos(angle)*radius,.451+r*1.41,r,.59*(rand()-.5),j%4===2);
  }
  const mesh=a.finish('lantern-fern');
  mesh.position.set(b.x,0,b.z);
  mesh.castShadow=false;
  return mesh;
}

export function blooms(world,brush,add) {
  const rand=randomPaint(741),points=[];
  brush.forEach((b,i)=>{
    add(thicket(b,rand,i));
    for(let j=0;j<28;j++) {
      const t=TAU*rand(),r=Math.sqrt(rand())*b.r;
      points.push(b.x+r*Math.sin(t),rand(),b.z+r*Math.cos(t));
    }
  });
  const time={value:0};
  const particle=new THREE.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      varying float alpha;
      uniform float time;
      void main() {
        float phase=time*(.16+.081*cos(position.x*2.))+position.y;
        vec3 pos=position;
        alpha=sin(fract(phase)*3.14159);
        pos.y=.47+fract(phase)*1.94;
        pos.x+=.197*sin(phase*6.283+pos.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
        gl_PointSize=1.7+alpha*3.9;
      }`,
    fragmentShader:`
      varying float alpha;
      void main() {
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.33,1.,.82,alpha*(1.-smoothstep(.025,.49,r)));
      }`,
  });
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const spores=new THREE.Points(geom,particle);
  spores.name='fireflies';
  world.add(spores);
  return t=>{time.value=t;};
}
