// North Bay only. Render the evidence-bearing low beach with three readable
// surfaces: wet swale, an old shingle berm, and grassy back-dunes. Only fine
// grass is planted on buildable ground. Actor and road ownership stay in sim.
import * as THREE from 'three';
import {tileTris} from './terrace-mesh.js';
import {TILE} from './config.js';
import {coastPoint} from './castle-coastal-ruins.js';
import {makeRNG} from './utils.js';
const clamp=x=>Math.max(0,Math.min(1,x));
export function northBayDunes(group,map){
 const [cx,cz]=coastPoint(map,.329,.045),[x0,z0]=coastPoint(map,.271,.006),[x1,z1]=coastPoint(map,.404,.080);
 const pos=[],cols=[],uv=[],idx=[],grass=[],gc=[],rng=makeRNG(48323);
 // The damage pattern of the old service tracks is blended into the dune
 // surface itself. Soft curving edges feather into sand rather than floating
 // polygon strips with hard square ends.
 const ways=[
  [[.329,.078],[.328,.067],[.317,.058],[.314,.048],[.306,.040],[.294,.034]],
  [[.317,.058],[.327,.055],[.341,.054],[.353,.050],[.370,.046],[.383,.040]],
  [[.314,.048],[.321,.042],[.327,.037],[.338,.030]]
 ].map(chain=>new THREE.CatmullRomCurve3(chain.map(([u,v])=>{const [x,z]=coastPoint(map,u,v);return new THREE.Vector3(x,0,z);})).getPoints(64));
 const paintSamples=new Map();
 const track=new THREE.Color(0x8e8069),underTree=new THREE.Color(0x81945d),[groveX,groveZ]=coastPoint(map,.350,.026);
 const peat=new THREE.Color(0x778555),damp=new THREE.Color(0x7e816b),sand=new THREE.Color(0xc7b58d),shingle=new THREE.Color(0x909988);
 function surface(x,z){
  const X=x-cx,Z=z-cz,ell=Math.hypot((X-1.9)/16.4,(Z+.4)/10.4);
  const wild=Math.sin(x*.41+z*.39)*.09+Math.cos(z*.68-x*.2)*.09;
  const wet=clamp((ell-.78)*3+wild*.6);
  const ridge=Math.exp(-((ell-.72)**2)/.035);
  const inland=clamp((4-Z)/6);
  const moss=clamp(ridge*(.7+.3*Math.cos(x*.35-z*.16))*inland*1.65+wild-.22);
  const silt=clamp((.9+Math.sin(x*.35+z*.57+Math.sin(z*.22)))*.26+wet*.4);
  const floor=sand.clone().lerp(damp,wet*.92).lerp(shingle,silt*.33).lerp(peat,moss*.94);
  const grove=Math.exp(-(((x-groveX)/5.1)**2+((z-groveZ)/3.75)**2));floor.lerp(underTree,grove*.84);
  let wear=0;
  for(const chain of ways){for(let i=0;i<chain.length;i++){const p=chain[i],r=Math.hypot(p.x-x,p.z-z),fade=clamp((chain.length-i)/12);
   if(r<1.8){const soft=Math.exp(-r*r/.62),wheel=Math.exp(-((r-.62)**2)/.035);wear=Math.max(wear,(.52*soft+.28*wheel)*fade);}}}
  floor.lerp(track,clamp(wear*(1+wild*1.8)));return {color:floor,moss:moss*(1-wear*.8),wet};
 }
 const grain=new Uint8Array(64*64*4);
 for(let j=0;j<64;j++)for(let i=0;i<64;i++){const k=4*(j*64+i),w=Math.cos(.40*i+.69*j+Math.sin(.27*j))*.018+(rng()-.5)*.11,v=Math.min(255,Math.round(247*(1+w)));grain[k]=grain[k+1]=grain[k+2]=v;grain[k+3]=255;}
 const tex=new THREE.DataTexture(grain,64,64,THREE.RGBAFormat);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;
 for(let z=Math.floor(z0);z<=z1;z++)for(let x=Math.floor(x0);x<=x1;x++){
  const k=map.idx(x,z);if(map.tiles[k]!==TILE.SAND&&!(map.tiles[k]===TILE.FOREST&&map.referenceHydroSurface?.[k]===1))continue;
  // These are the exact rendered tile triangles, including chamfers; a
  // bilinear sample of groundY crosses these planes on a steep dune edge
  // and produces polka-dot depth holes. Split each triangle in its plane.
  const C=(a,b)=>[a,b,map.cornerHeight(a,b)],triangles=map._tileCH?tileTris(map,map._tileCH,x,z):[[C(x,z),C(x,z+1),C(x+1,z)],[C(x+1,z),C(x,z+1),C(x+1,z+1)]];
  const mid=(a,b)=>a.map((v,i)=>(v+b[i])*.5);
  for(const [a,b,c] of triangles){
   const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
   for(const [X,Z,Y] of [a,ab,ca,ab,b,bc,ca,bc,c,ca,ab,bc]){
    const key=X+':'+Z;let color=paintSamples.get(key);if(!color){color=surface(X,Z).color;paintSamples.set(key,color);}idx.push(pos.length/3);pos.push(X,Y+.004,Z);uv.push(X/3.75,Z/3.75);cols.push(color.r,color.g,color.b);
   }
  }
  for(let k=0;k<6;k++){
   const X=x+rng(),Z=z+rng(),s=surface(X,Z),mass=s.moss;
   if(rng()>mass*.85)continue;
   const baseY=map.groundY(X,Z)+.05,clr=new THREE.Color(rng()<.6?0x6f8149:0xa8a45f);
   for(let b=0;b<4;b++){const a=rng()*6.28,dx=Math.cos(a),dz=Math.sin(a),w=.055+rng()*.045,h=.13+rng()*.28;
    grass.push(X+w*dz,baseY,Z-w*dx,X-w*dz,baseY,Z+w*dx,X+.22*dx,baseY+h,Z+.22*dz);
    gc.push(clr.r*.6,clr.g*.64,clr.b*.6,clr.r*.64,clr.g*.6,clr.b*.6,clr.r*1.19,clr.g*1.15,clr.b*.97);}
  }
 }
 const geo=new THREE.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex,vertexColors:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-.15}));mesh.name='north-bay-windward-berm';mesh.receiveShadow=true;group.add(mesh);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(grass,3));g.setAttribute('color',new THREE.Float32BufferAttribute(gc,3));g.computeVertexNormals();const tuft=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));tuft.name='north-bay-native-sedge';tuft.receiveShadow=true;group.add(tuft);
}
