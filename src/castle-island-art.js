import {northBayDunes} from './castle-island-dunes.js';
// An original wind-bent frond silhouette for the grove in the north-bay
// screenshots. This module consumes the blocked grove mask; never places trees
// or a decorative hut in player territory just because a tower was filmed there.
import * as THREE from 'three';
import { tideAnnexFooting } from './castle-coastal-ruins.js';
import { ISLAND_SHORE } from './castle-island-shore.js';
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
 const rng=makeRNG(82401),spots=[],annex=tideAnnexFooting(map);
 for(let k=0;k<map.referenceHydroSurface.length;k++){
  if(map.referenceHydroSurface[k]!==1||map.tiles[k]!==TILE.FOREST)continue;
  occupied.add(k);
  const x=k%map.size+.5,z=Math.floor(k/map.size)+.5;
  if(spots.some(p=>Math.hypot(p.x-x,p.z-z)<1.7)||rng()<.32)continue;
  if(annex && Math.abs(x-annex.x)<2.75 && Math.abs(z-annex.z-.5)<2.2)continue;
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
 northBayDunes(group,map);dressTidalLanding(group,map);
}

// Low-tide cart road. The fork follows the two dry shoulders of the ford;
// its aggregate geometry is a ground marking, not a bridge or extra collision.
function dressTidalLanding(group,map){
 const H=map.size-4,W=H*190/238,L=(map.size-W)/2;
 const world=([u,v])=>[L+W*u,2+H*v],rng=makeRNG(19025);
 const profiles=[
  [[.329,.077],[.327,.067],[.318,.058],[.313,.048],[.308,.041],[.299,.036],[.293,.034]],
  [[.318,.058],[.329,.055],[.345,.053],[.356,.049],[.367,.047],[.382,.040]],
  [[.313,.048],[.323,.039],[.330,.033],[.336,.030]]
 ];
 const pos=[],colors=[];
 function tri(a,b,c,color){
  const col=new THREE.Color(color);
  for(const [x,z] of [a,b,c]){pos.push(x,map.groundY(x,z)+.063,z);colors.push(col.r,col.g,col.b);}
 }
 for(const chain of profiles){
  let last=null;
  for(let i=1;i<chain.length;i++){
   const [x,z]=world(chain[i-1]),[X,Z]=world(chain[i]),d=Math.hypot(X-x,Z-z),nx=(Z-z)/d,nz=(x-X)/d,n=Math.ceil(d/.45);
   for(let j=(i===1?0:1);j<=n;j++){
    const t=j/n,cx=x+(X-x)*t,cz=z+(Z-z)*t,w=(.70+.13*Math.sin(i+t)+.09*rng())*(i===chain.length-1?1-t*.78:1);
    const row=[-1.2,-.82,-.60,.61,.83,1.2].map(m=>[cx+nx*w*m,cz+nz*w*m]);
    if(last&&row.concat(last).every(([a,b])=>map.isWalkable(Math.floor(a),Math.floor(b)))){
     for(let k=0;k<5;k++){if(k===0||k===4)continue;const color=k===2?(rng()<.5?0x8e8677:0x928976):(rng()<.4?0x72695b:0x756e60);tri(last[k],row[k],row[k+1],color);tri(last[k],row[k+1],last[k+1],color);}
    }last=row;
   }
  }
 }
 // Irregular pale wrack line inside the high-water edge; compact walked sand
 // contrasts with the untracked yard and the deep-water basalt banks.
 for(let i=0;i<ISLAND_SHORE.length;i++){
  const p=world(ISLAND_SHORE[i]),q=world(ISLAND_SHORE[(i+1)%ISLAND_SHORE.length]),center=world([.331,.044]);
  const len=Math.hypot(q[0]-p[0],q[1]-p[1]);for(let j=0;j<len*4;j++){
   const t=rng(),inset=.045+rng()*.08,u=(1-t)*p[0]+t*q[0],v=(1-t)*p[1]+t*q[1],x=u+(center[0]-u)*inset,z=v+(center[1]-v)*inset;
   const dx=(q[0]-p[0])/len,dz=(q[1]-p[1])/len,w=.05+rng()*.16,l=.25+rng()*.8;
   if(map.tiles[map.idx(Math.floor(x),Math.floor(z))]!==TILE.SAND)continue;
   tri([x-dx*l,z-dz*l],[x-dz*w,z+dx*w],[x+dx*l,z+dz*l],rng()<.35?0xd4c896:0x8b8467);
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const tracks=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.98,transparent:true,opacity:.72,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));tracks.name='north-bay-forked-tidal-track';tracks.receiveShadow=true;group.add(tracks);

 // Abandoned tide gauge in the old palm yard. Trussed lookout and winch
 // negotiate the grove edge without sacrificing an island building plot.
 const [bx,bz]=world([.347,.026]),by=map.groundY(bx,bz);
 const eye=new THREE.Vector3(),jig=new THREE.Object3D(),pipe=new THREE.CylinderGeometry(1,1,1,6),struts=[];
 const brace=(x,y,z,X,Y,Z,r)=>{const a=new THREE.Vector3(bx+x,by+y,bz+z),b=new THREE.Vector3(bx+X,by+Y,bz+Z);eye.subVectors(b,a);jig.position.addVectors(a,b).multiplyScalar(.5);jig.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),eye.clone().normalize());jig.scale.set(r,eye.length(),r);jig.updateMatrix();struts.push(jig.matrix.clone());};
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.45,b=a+Math.PI/2,x=Math.cos(a),z=Math.sin(a),X=Math.cos(b),Z=Math.sin(b);
 brace(x,0,z,.43*x,5.8,.43*z,.11);brace(.82*x,1.6,.82*z,.56*X,4.6,.56*Z,.07);
 brace(.5*x,4.8,.5*z,.5*X,4.8,.5*Z,.1);}
 brace(0,5.8,0,0,7.8,0,.1);brace(-1.55,6.8,0,1.55,6.8,0,.12);brace(-1.55,6.8,0,-1.55,6.15,0,.08);
 const metalwork=new THREE.InstancedMesh(pipe,new THREE.MeshStandardMaterial({color:0xb88c62,roughness:.82}),struts.length);struts.forEach((v,i)=>metalwork.setMatrixAt(i,v));metalwork.castShadow=true;group.add(metalwork);
 const lamp=new THREE.Mesh(new THREE.OctahedronGeometry(.47),new THREE.MeshStandardMaterial({color:0x91dfce,emissive:0x388462}));lamp.position.set(bx,by+7.65,bz);group.add(lamp);
 // Basalt ribs and stranded survey-beacon wreckage offshore. All collision-
 // sized silhouettes belong exclusively to deep-water cells.
 const basalt=new THREE.DodecahedronGeometry(1,0),box=new THREE.BoxGeometry(),reef=environmentMaterial('rock',{color:0x52646a}),metal=environmentMaterial('rock',{color:0x985f40});
 const stones=[],dummy=new THREE.Object3D();
 for(const [u,v,scale] of [[.281,.019,1.8],[.273,.036,1.3],[.287,.063,1.3],[.386,.066,1.5],[.392,.061,.9],[.316,.082,1.1]]){
  const [cx,cz]=world([u,v]);
  for(let i=0;i<11;i++){
   const x=cx+(rng()-.5)*4,z=cz+(rng()-.5)*3,r=(.28+rng()*.57)*scale;
   if(![-r,r].every(dx=>[-r,r].every(dz=>map.tiles[Math.floor(z+dz)*map.size+Math.floor(x+dx)]===TILE.WATER)))continue;
   dummy.position.set(x,.1,z);dummy.scale.set(r*.75,r*(.8+rng()),r);dummy.rotation.set(.24,rng()*5,.31);dummy.updateMatrix();stones.push(dummy.matrix.clone());
   if(i===0&&u===.281){for(let q=0;q<3;q++){const mast=new THREE.Mesh(box,metal);mast.scale.set(q===0?.23:1.8,q===0?4.6:.19,.24);mast.rotation.z=-.33;mast.position.set(x+.26*q,2+q*.9,z);group.add(mast);}}
  }
 }

 // A wave-broken survey launch lies along the northwest reef. Keep the
 // entire plated hull in already impassable sea, never over a gun shoulder.
 const [hx,hz]=world([.277,.027]),hull=new THREE.Group(),ribs=[],plating=[];
 const hullRings=[[-4,.12,.65],[-2.8,.86,.78],[-1.1,1.12,.66],[1.2,1.04,.52],[2.7,.74,.39],[3.2,.34,.29]];
 for(let i=1;i<hullRings.length;i++){const [za,wa,ha]=hullRings[i-1],[zb,wb,hb]=hullRings[i];
  for(const sign of [-1,1]){const a=[sign*wa,ha,za],b=[sign*wb,hb,zb],c=[sign*wb*.38,-.22,zb],d=[sign*wa*.38,-.22,za];
   plating.push(...a,...b,...c,...a,...c,...d);}
  if(i!==3){const rib=new THREE.Mesh(box,metal);rib.scale.set(wb*1.98,.13,.16);rib.position.set(0,hb,zb);ribs.push(rib);}
 }
 const skin=new THREE.BufferGeometry();skin.setAttribute('position',new THREE.Float32BufferAttribute(plating,3));skin.computeVertexNormals();
 const shell=new THREE.Mesh(skin,new THREE.MeshStandardMaterial({color:0xb8bfa8,roughness:.83,side:THREE.DoubleSide}));hull.add(shell,...ribs);
 for(const sign of [-1,1]){const skid=new THREE.Mesh(box,metal);skid.scale.set(.24,.36,3.8);skid.position.set(sign*.92,.5,-.38);hull.add(skid);}
 const bridge=new THREE.Mesh(box,new THREE.MeshStandardMaterial({color:0x5f8e91,roughness:.62}));bridge.position.set(0,.78,-1.38);bridge.scale.set(.96,.68,1.34);bridge.rotation.x=.18;hull.add(bridge);
 hull.position.set(hx,.21,hz);hull.rotation.set(-.035,.58,-.17);hull.updateMatrixWorld(true);
 let best=null;
 for(let oz=-6;oz<=6;oz++)for(let ox=-6;ox<=6;ox++){
  const d=ox*ox+oz*oz;if(best&&d>=best.d)continue;
  hull.position.set(hx+ox,.21,hz+oz);hull.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(hull);
  let fits=true;for(let z=Math.floor(bounds.min.z);z<=Math.floor(bounds.max.z)&&fits;z++)for(let x=Math.floor(bounds.min.x);x<=Math.floor(bounds.max.x);x++)if(map.tiles[map.idx(x,z)]!==TILE.WATER){fits=false;break;}
  if(fits)best={d,x:hx+ox,z:hz+oz};
 }
 if(best){hull.position.set(best.x,.21,best.z);hull.name='north-bay-grounded-launch';hull.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true;});group.add(hull);}
 if(stones.length){const mesh=new THREE.InstancedMesh(basalt,reef,stones.length);stones.forEach((mat,i)=>mesh.setMatrixAt(i,mat));mesh.name='north-bay-basalt-ribs';mesh.castShadow=true;group.add(mesh);}
}
