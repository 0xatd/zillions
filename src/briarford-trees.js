// The silhouette carries the species at the game camera. These shapes
// are built once and instanced in each grove with local seasonal tints.
import * as THREE from 'three';
import { makeRNG } from './utils.js';
import { TAU, shade } from './captains/sculpt.js';
import { Masonry } from './briarford-stone.js';

const bark=0xc6937a, umber=0x775265;
const flat={flat:true,caps:false};

function leafGeometry(art) {
  const geometry=art.geometry(), margin=new Uint8Array(art.points.length/3);
  for(const [first,n] of art.fringes||[]) margin.fill(1,first,first+n);
  geometry.setAttribute('outerLeaf',new THREE.BufferAttribute(margin,1));
  return geometry;
}

function spray(art,x,y,z,w,h,t,light,n=10) {
  const leaves=Array.from({length:n},(_,i)=>{
    const a=t+i*TAU/n, r=w*((i%2 ? .86 : 1.04)+.069*Math.cos(a*3));
    const c=shade(0xbad1c9,(.81+.32*Math.cos(a+t))*light);
    return [x+r*Math.sin(a),y+h*Math.sin(a*3.9)*.119,z+r*Math.cos(a),c];
  });
  art.fringes??=[];
  art.fringes.push([art.points.length/3,n]);
  art.facet(0xffffff,leaves,[x+.11*w,y+.59*h,z-.04*w,shade(0xfff4bb,light*1.21)]);
  art.fringes.push([art.points.length/3,n]);
  art.facet(0xffffff,leaves.reverse(),[x,y-.61*h,z,shade(0x617384,light)]);
}

export function oak() {
  const a=new Masonry();
  a.stack(bark,[[-.31,.31,.34,0,0,umber],[.24,.151,.15,.035,-.02],
    [.89,.116,.126,.084,.16],[1.71,.068,.089,-.15,-.106,umber]],6,flat);
  // One curling limb under each fan of leaf clusters.
  for (let i=0;i<3;i++) {
    const t=.87+TAU*i/3, x=Math.sin(t)*.68,z=Math.cos(t)*.68;
    const h=1.74+i*.22;
    a.tube(bark,[[.08,.63+.08*i,.041,.115,.11,umber],[.1+x*.43,.88+i*.12,z*.51,.086],
      [x,h,z,.056]],4,flat);
    spray(a,x,h,z,.68,1.02,t,.76);
    spray(a,x-z*.43,h-.11,z+x*.41,.49,.89,t+.66,.88);
    spray(a,x*.78+z*.35,h+.29,z*.81-x*.29,.56,.88,t-.46,1.04);
  }
  spray(a,.041,2.463,-.16,.79,1.17,.58,1.11);
  spray(a,-.174,2.658,.044,.55,.996,.89,1.25);
  return leafGeometry(a);
}

export function cedar() {
  const a=new Masonry();
  a.stack(bark,[[-.23,.214,.24,.03,-.04,umber],[1.73,.071,.084,0,.056]],5,flat);
  for(let k=0;k<4;k++) {
    const h=1.61-.096*k, y=.54+.563*k;
    const r=.99-.179*k, lean=.14-.057*k;
    const ring=(v,radius,tint)=>Array.from({length:10},(_,i)=>{
      const t=TAU*i/10+k*.752;
      const u=radius*r*(i%2 ? 1 : .58);
      return [lean+u*Math.sin(t),y+h*(v+(i%2 ? -.077 : .05)+.045*Math.cos(t)),
        u*Math.cos(t),shade(tint,.82+.11*k)];
    });
    const tips=ring(0,1,0x7494a5), top=ring(.24,.62,0xd0e3de);
    a.patch(0xffffff,[tips,top],{closed:true,flat:true});
    a.facet(0xffffff,top,[lean-.097,y+h,0,0xfff7ce]);
  }
  return leafGeometry(a);
}

export function thicket() {
  const a=new Masonry();
  spray(a,.18,.32,.11,.89,.97,.24,.84,8);
  spray(a,-.32,.52,-.20,.68,.93,.67,1.05,8);
  return leafGeometry(a);
}

// Ink small overlapping leaves into one repeating, mipmapped lightness
// field. Rectangular texels never need to be cut out of the silhouette.
function leafPrint() {
  const n=128,data=new Uint8Array(n*n).fill(114),rng=makeRNG(827322);
  for(let i=0;i<617;i++) {
    const x=Math.floor(rng()*n),z=Math.floor(rng()*n),a=rng()*TAU;
    const ca=Math.cos(a),sa=Math.sin(a);
    const w=3+4*rng(), base=60+101*rng();
    for(let j=-7;j<=7;j++) for(let k=-7;k<=7;k++) {
      const s=(j*ca+k*sa)/w,t=(k*ca-j*sa)/w;
      if(s*s+Math.abs(t)*1.94>1.) continue;
      const mark=base+34*s+(t<0 ? 48 : 7);
      data[((z+n+j)%n)*n+(x+n+k)%n]=mark;
    }
  }
  const field=new THREE.DataTexture(data,n,n,THREE.RedFormat);
  field.wrapS=field.wrapT=THREE.RepeatWrapping;
  field.generateMipmaps=true;
  field.magFilter=THREE.LinearFilter;
  field.minFilter=THREE.LinearMipmapLinearFilter;
  field.needsUpdate=true;
  return field;
}

export function foliage() {
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  Object.assign(material.userData,{tiered:true,pbrRoughness:.96,pbrMetalness:0,pbrEnv:.22});
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const print=leafPrint();
  const release=()=>{
    material.removeEventListener('dispose',release);
    print.dispose();
  };
  material.addEventListener('dispose',release);
  material.onBeforeCompile=shader=>{
    shader.uniforms.breeze={get value() { return motion?.matches ? 0 : performance.now()*.001; }};
    shader.uniforms.leafPrint={value:print};
    shader.vertexShader='uniform float breeze;\nattribute float outerLeaf;\nvarying float edgeLeaf;\nvarying vec2 leafPoint;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`
      vec3 at=(instanceMatrix*vec4(position,1.)).xyz;
      float wave=sin(.8*breeze+at.x*.53+at.z*.39);
      float sway=smoothstep(.47,3.34,position.y);
      edgeLeaf=outerLeaf;
      leafPoint=at.xz+vec2(.19,-.51)*at.y;
      transformed.xz+=vec2(.047,.02)*wave*sway;
      #include <project_vertex>`);
    shader.fragmentShader='uniform sampler2D leafPrint;\nvarying float edgeLeaf;\nvarying vec2 leafPoint;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float fleck=texture2D(leafPrint,leafPoint*.381).r;
      float leaves=texture2D(leafPrint,leafPoint*.179).r;
      float cut=fleck*.7+leaves*.3;
      if (edgeLeaf>cut*.9+.49) discard;
      float light=smoothstep(.28,.77,cut);
      diffuseColor.rgb*=mix(vec3(.38,.54,.69),vec3(1.46,1.46,1.14),light);
      diffuseColor.rgb+=vec3(.051,.067,.009)*smoothstep(.59,.83,fleck);
      `);
  };
  material.customProgramCacheKey=()=>'briarford-autumn';
  return material;
}

// Width is a radius, measured on the widest leaf tip. The height cap at
// each planting site includes every local tilt, twig and projecting sprig.
export function canopy(name,geometry,spots,shadows,material) {
  const mesh=new THREE.InstancedMesh(geometry,material,spots.length);
  const matrix=new THREE.Matrix4(), c=new THREE.Color();
  const pos=geometry.attributes.position;
  let radius=0,height=0;
  for(let i=0;i<pos.count;i++) {
    radius=Math.max(radius,Math.hypot(pos.getX(i),pos.getZ(i)));
    height=Math.max(height,pos.getY(i));
  }
  spots.forEach(({x,y,z,r,h,turn,tint},i)=>{
    matrix.makeRotationY(turn);
    matrix.scale(new THREE.Vector3(r/radius,h/height,r/radius));
    matrix.setPosition(x,y,z);
    mesh.setMatrixAt(i,matrix);
    mesh.setColorAt(i,c.set(tint));
  });
  mesh.name='briarford-'+name;
  mesh.receiveShadow=true;
  mesh.castShadow=shadows;
  mesh.computeBoundingSphere();
  mesh.raycast=()=>{};
  return mesh;
}
