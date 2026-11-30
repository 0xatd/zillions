// An original wind-bent frond silhouette for the grove in the north-bay
// screenshots. This module consumes the blocked grove mask; never places trees
// or a decorative hut in player territory just because a tower was filmed there.
import * as THREE from 'three';
import { TILE } from './config.js';
import { environmentMaterial } from './environment-art.js';
import { makeRNG } from './utils.js';
function fronds(){
 const pos=[],cols=[];
 for(let n=0;n<9;n++){
  const ang=n*2.39996,dx=Math.cos(ang),dz=Math.sin(ang),len=1.3+.27*(n%3),up=.52+.15*(n%2);
  const section=t=>{
   const x=t*len*dx,z=t*len*dz,y=Math.sin(t*2.7)*up-t*t*.52;
   const w=(.07+.22*Math.sin(t*Math.PI))*(1-t*.9);
   return [[x-dz*w,y-.09,z+dx*w],[x,y+.05,z],[x+dz*w,y-.09,z-dx*w]];
  };
  const tint=new THREE.Color([0x467654,0x608652,0x799552][n%3]);
  for(let i=0;i<4;i++){
   const a=section(i/4),b=section((i+1)/4);
   for(const j of [0,1]){
    for(const v of [a[j],a[j+1],b[j],b[j],a[j+1],b[j+1]]){
     pos.push(...v);cols.push(tint.r*(1+i*.08),tint.g*(1+i*.08),tint.b);
    }
   }
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));g.computeVertexNormals();return g;
}
export function addIslandGrove(group,map,occupied,shorePalms=[]){
 const rng=makeRNG(82401),spots=[];
 for(let k=0;k<map.referenceHydroSurface.length;k++){
  if(map.referenceHydroSurface[k]!==1||map.tiles[k]!==TILE.FOREST)continue;
  occupied.add(k);
  const x=k%map.size+.5,z=Math.floor(k/map.size)+.5;
  if(spots.some(p=>Math.hypot(p.x-x,p.z-z)<1.7)||rng()<.32)continue;
  spots.push({x,z});
 }
 spots.push(...shorePalms);
 const palms=new THREE.Group(),leaf=fronds(),wood=new THREE.CylinderGeometry(.10,.21,1,7);
 const bark=environmentMaterial('rock',{color:0x776e52}),foliage=environmentMaterial('foliage',{vertexColors:true,side:THREE.DoubleSide});
 const trunks=new THREE.InstancedMesh(wood,bark,spots.length),crowns=new THREE.InstancedMesh(leaf,foliage,spots.length);
 const transform=new THREE.Object3D();
 for(const [index,{x,z,rootY,scale=1}] of spots.entries()){
  const y=rootY??map.groundY(x,z),height=(1.85+rng()*1.35)*scale,lean=.12+rng()*.22,rot=rng()*6.283;
  const v=new THREE.Vector3(Math.cos(rot)*lean,height,Math.sin(rot)*lean);
  transform.position.set(x+v.x/2,y+height/2,z+v.z/2);
  transform.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize());
  transform.scale.set(1,v.length(),1);transform.updateMatrix();trunks.setMatrixAt(index,transform.matrix);
  transform.position.set(x+v.x,y+height,z+v.z);transform.rotation.set(0,rot,0);transform.scale.setScalar((.76+rng()*.32)*scale);
  transform.updateMatrix();crowns.setMatrixAt(index,transform.matrix);
 }
 palms.add(trunks,crowns);
 palms.name='north-island-palm-grove';palms.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true;});
 group.add(palms);
}
