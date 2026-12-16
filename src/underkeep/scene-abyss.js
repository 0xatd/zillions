import * as THREE from 'three';
import { Stonework, facing } from '../briarford-heraldry.js';
import { sides, TAU } from '../captains/sculpt.js';
import { soot, iron, steel } from '../crown/scene-env-gaoler.js';
import { copper, gold } from '../crown/scene-env-spires.js';

// The outer lip is visible when looking past either refuge and along
// the southern wall. Lacquered pendants descend into a second gallery.
function lip(span) {
  const a=new Stonework();
  a.block(iron,0,-12,0,span,12.08,.39);
  for(const [y,c] of [[.11,steel],[-.058,gold],[-.21,copper],[-5.144,copper]]) {
    a.block(c,0,y,.171,span,.176,.431);
  }
  for(let i=0;i<span;i+=8) {
    const x=i-span*.5;
    a.course(x,0,.558,.455,.13,[[-11,.112,soot],[-4,-.059,iron],[-1.51,.053,steel],
      [-1.31,.139,copper],[-1.044,.122,gold],[-.673,.282,iron],[.43,.293,steel],
      [.58,.333,copper],[.692,.318,gold],[.782,.188,iron]]);
    for(let j=0;j<3;j++)a.window(facing(x+2.292+j*1.679,.179),-4.817,1.22,j===1?3.722:3.037);
    for(const s of sides) {
      const center=x+4+s*2.298;
      const path=Array.from({length:7},(_,j)=>{
        const t=j/6;
        return [center+2.278*t*s,-.13-4.49*t*(1-t),.376,.086];
      });
      a.tube(copper,path,4);
    }
  }
  const mesh=a.finish('vault-foundation');
  mesh.castShadow=false;
  return mesh;
}

function pier(a,x,z,y) {
  a.drum(x,z,[[-26,1.5,iron],[y-5.85,1.96,steel],[y-3.822,1.586,iron],
    [y-2.25,2.21,steel],[y-2.126,2.337,copper],[y-1.925,2.286,gold],
    [y-1.089,1.6,steel],[y-.951,1.74,iron],[y-.66,1.868,copper],[y-.574,1.89,gold],
    [y-.283,1.605,steel],[y-.136,1.183,iron],[y,1.08,0x23759c]],8);
  for(let k=0;k<8;k++) {
    const t=k*TAU/8;
    a.block(copper,x+1.423*Math.sin(t),y-.471,z+1.423*Math.cos(t),.281,.283,.444,-t);
  }
}

function chain(a,x,z,angle) {
  const at=facing(x,z,angle);
  for(let j=0;j<=10;j++) {
    const u=j/10;
    const link=Array.from({length:9},(_,k)=>{
      const t=k*TAU/8,dx=Math.cos(t)*.521,s=Math.sin(t)*.254;
      const y=-7.12-10.219*u*(1-u)+dx*1.298*(2*u-1)+(j%2?s:.047*s);
      return [...at(8*u+dx,y,j%2?.073*s:s).slice(0,3),.122];
    });
    a.tube(j%2?steel:copper,link,4);
  }
}

export function abyss(world,blue) {
  for(const s of sides)for(const vertical of [false,true]) {
    const mesh=lip(vertical?64:80);
    mesh.position.set(40+(vertical?40*s:0),0,32+(vertical?0:32*s));
    mesh.rotation.y=vertical?s*Math.PI/2:s<0?Math.PI:0;
    world.add(mesh);
    const a=new Stonework();
    const n=vertical?4:5;
    for(let i=-n;i<=n;i++) {
      const x=vertical?47*s:8*i,z=vertical?8*i:39*s;
      pier(a,x,z,-5.4);
      blue.push({x:40+x,y:-5.33,z:32+z,size:1.78});
      if(i<n)chain(a,x,z,vertical?-Math.PI/2:0);
    }
    const balcony=a.finish('echo-gallery');
    balcony.position.set(40,0,32);
    balcony.castShadow=false;
    world.add(balcony);
  }
  // The haze is well below the arena, at the foot of the pillars. Its
  // broad streaks run across the shaft independently of camera movement.
  const clock={value:0};
  const veil=new THREE.ShaderMaterial({
    uniforms:{clock},
    vertexShader:`
      varying vec2 p;
      void main() {
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float clock;
      void main() {
        vec2 q=p*.34;
        float t=clock*.124;
        float k=sin(q.x+q.y+sin(q.x*1.8+t)+.516*sin(q.y*1.2-t));
        float v=cos(1.21*q.y-k*.41+sin(q.x*.47-t));
        float f=smoothstep(-1.88,2.12,k+.82*v);
        vec3 shadow=vec3(.047,.037,.135);
        vec3 blue=vec3(.092,.194,.393);
        vec3 violet=vec3(.251,.096,.442);
        gl_FragColor=vec4(mix(shadow,mix(blue,violet,.5+.49*sin(.4*q.y+.27*q.x)),.86*f),1.);
      }`,
  });
  const clouds=new THREE.Mesh(new THREE.PlaneGeometry(180,158),veil);
  clouds.name='lower-mists';
  clouds.rotation.x=-Math.PI/2;
  clouds.position.set(40,-15.4,32);
  world.add(clouds);
  return t=>{clock.value=t;};
}
