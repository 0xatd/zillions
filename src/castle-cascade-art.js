// One feathered moving waterfall and its pool impact. Original, UV-driven
// meshes: no copied imagery, CPU particle system or change to passability.
import * as THREE from 'three';
const mix=(a,b,t)=>a+(b-a)*t;
export function buildCascade(a,b,c,d,top,base,name){
 const group=new THREE.Group();group.name=name;
 function sheet(splash){
  const pos=[],uv=[],idx=[];const nx=14,ny=9;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/ny;
   const bow=Math.sin(Math.PI*v);
   const t=splash?1+.16*v:v;
   const q=(u-.5)*(splash?1+.52*v:1-.17*v)+.5;
   const x=mix(mix(a[0],b[0],q),mix(c[0],d[0],q),t),z=mix(mix(a[1],b[1],q),mix(c[1],d[1],q),t);
   const y=splash?base+.055+.10*bow:mix(top,base+.06,v*v)+.12*bow+Math.sin(u*21+v*5)*.045;
   pos.push(x,y,z);uv.push(u,v);
   if(i<nx&&j<ny){const k=j*(nx+1)+i;idx.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
  const time={value:0};const mat=new THREE.ShaderMaterial({uniforms:{clock:time},transparent:true,depthWrite:false,side:THREE.DoubleSide,
   vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float clock; varying vec2 st;
   float hash(vec2 p){return fract(sin(dot(p,vec2(57.33,37.19)))*43758.5);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
   void main(){float t=clock;float drift=noise(vec2(st.x*5.,st.y*2.-t*.7));float jet=noise(vec2(st.x*19.+drift*2.,st.y*3.8-t*1.85));
   float edge=smoothstep(.0,.12,min(st.x,1.-st.x)+.075*(jet-.48));
   ${splash?'float foam=smoothstep(.29,.75,noise(st*vec2(11.,3.)+vec2(t*.2,-t*.9))); float alpha=edge*(1.-smoothstep(.03,.99,st.y))*(.12+.59*foam); vec3 rgb=mix(vec3(.34,.68,.69),vec3(.85,.93,.84),foam);':'float stream=smoothstep(.36,.90,jet+.13*drift); float alpha=edge*(.36+.55*stream)*smoothstep(.0,.075,st.y+.03*jet);vec3 rgb=mix(vec3(.28,.53,.65),vec3(.80,.93,.91),stream);'}
   gl_FragColor=vec4(rgb,alpha);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});
  const mesh=new THREE.Mesh(g,mat);mesh.name=splash?'aerated-pool-foot':'flowing-cataract';
  mesh.onBeforeRender=()=>{time.value=(performance.now()*.001)%30000;};mesh.renderOrder=splash?3:2;return mesh;
 }
 group.add(sheet(false),sheet(true));return group;
}
