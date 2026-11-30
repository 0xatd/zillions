// North Bay's occupied shoreline is round in the minimap, not a plain disk
// at troop height. These asymmetric, terraced basalt remnants belong to the
// flanks, never to the single open ford or to a buildable cell.
import * as THREE from 'three';
import {coastPoint} from './castle-coastal-ruins.js';
import {TILE} from './config.js';
import {makeRNG} from './utils.js';
export function dressBayStacks(group,map){
 const rng=makeRNG(238011),pos=[],cols=[],v=new THREE.Color(),up=new THREE.Color(0xb1aa82);
 const palette=[0x3b5054,0x48595b,0x586964,0x67716d,0x929280],cap=[0x799264,0x8b9a69,0x667d58];
 const write=(a,b,c,color,facet)=>{v.setHex(color).multiplyScalar(facet);for(const p of [a,b,c]){pos.push(...p);cols.push(v.r,v.g,v.b);}};
 function fit(u,v,rx,rz){
  const [sx,sz]=coastPoint(map,u,v);let best=null;
  for(let dz=-6;dz<=6;dz++)for(let dx=-6;dx<=6;dx++){
   const x=sx+dx,z=sz+dz,ds=dx*dx+dz*dz;if(best&&ds>=best.ds)continue;
   let wet=true;for(let Z=Math.floor(z-rz);Z<=Math.floor(z+rz)&&wet;Z++)for(let X=Math.floor(x-rx);X<=Math.floor(x+rx);X++)if(map.tiles[map.idx(X,Z)]!==TILE.WATER){wet=false;break;}
   if(wet)best={x,z,ds};
  }return best;
 }
 const crowns=[];
 for(const [u,v,rx,rz,ht,lean] of [[.388,.056,2.65,2.15,5.0,-.42],[.384,.064,1.55,1.66,3.1,-.18],[.380,.070,1.34,1.16,1.85,-.18],
  [.284,.058,2.40,1.70,3.1,.35],[.290,.066,1.65,1.4,2.18,.21],[.302,.079,1.05,1.25,1.46,-.09]]){
  const p=fit(u,v,rx,rz);if(!p)continue;const n=8,angle=rng();
  const shape=Array.from({length:n},(_,i)=>({a:angle+2*Math.PI*i/n,r:.79+rng()*.17,wear:rng()*.30-.16,face:.87+rng()*.26}));
  const rings=[[-.34,1],[.12,.94],[.30,.77],[.38,.81],[.65,.64],[.73,.69],[.94,.43],[1,.41]];
  const row=rings.map(([h,r],k)=>shape.map(({a,r:s,wear})=>{
   const y=k===0?-.42:ht*(h+wear*.19);
   return [p.x+Math.cos(a)*rx*r*s+lean*(k/7),y,p.z+Math.sin(a)*rz*r*s+.09*k/7];
  }));
  for(let k=0;k<row.length-1;k++)for(let i=0;i<n;i++){
   const j=(i+1)%n,A=row[k][i],B=row[k][j],C=row[k+1][i],D=row[k+1][j],band=[0,1,4,2,3,2,4][k],brightness=shape[i].face;
   write(A,C,B,palette[band],brightness);write(B,C,D,palette[band],brightness*.985);
  }
  for(let i=0;i<n;i++)write(row[7][i],[p.x+lean,ht+.08,p.z],row[7][(i+1)%n],cap[i%3],1);
  if(ht>2.5)crowns.push({x:p.x+lean,y:ht+.04,z:p.z});
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));geo.computeVertexNormals();const ribs=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,side:THREE.DoubleSide}));ribs.name='north-bay-tidecut-basalt';ribs.castShadow=ribs.receiveShadow=true;group.add(ribs);
 // Windward screw-pines with buttressed feet and ragged, streaming leaves.
 const gpos=[],gcol=[];
 for(const p of crowns){
  const h=1.1+rng()*.7;
  for(let i=0;i<18;i++){
   const a=i*2.39996,reach=.7+rng()*.7,dx=Math.cos(a)*reach-.45,dz=Math.sin(a)*reach,w=.12+rng()*.08;
   const col=new THREE.Color(cap[i%3]).multiplyScalar(.84+i%3*.09);
   const root=[p.x,p.y+.18,p.z],A=[p.x+dx*.48+w*dz,p.y+h,p.z+dz*.48-w*dx],B=[p.x+dx*.48-w*dz,p.y+h,p.z+dz*.48+w*dx],tip=[p.x+dx,p.y+.32+h*.22,p.z+dz];
   for(const t of [root,A,B,A,tip,B]){gpos.push(...t);gcol.push(col.r,col.g,col.b);}
  }
 }
 const leaves=new THREE.BufferGeometry();leaves.setAttribute('position',new THREE.Float32BufferAttribute(gpos,3));leaves.setAttribute('color',new THREE.Float32BufferAttribute(gcol,3));leaves.computeVertexNormals();const fringe=new THREE.Mesh(leaves,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1}));fringe.name='north-bay-seastack-screw-pines';group.add(fringe);
}
