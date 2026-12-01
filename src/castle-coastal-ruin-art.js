import * as THREE from 'three';
import {tideAnnexFooting,coastPoint,appendNorthBaySalvage} from './castle-coastal-ruins.js';
import {mergeStaticMeshes} from './static-batch.js';
// The station's dry annex is contained in existing blocked forest. The
// submerged winch house sits outside the playable coast in true deep water.
import {TILE} from './config.js';
export function buildCoastalRuins(map){
 const root=new THREE.Group();root.name='coastal-reclamation';
 if(!map.referenceStudy)return root;
 const site=new THREE.Group();site.name='ruin-P01';root.add(site);
 const masonry=new THREE.MeshStandardMaterial({color:0x908b78,roughness:.92}),iron=new THREE.MeshStandardMaterial({color:0x884e39,roughness:.78}),steel=new THREE.MeshStandardMaterial({color:0x52636b,roughness:.75}),paint=new THREE.MeshStandardMaterial({color:0xd5ba82,roughness:.71}),turq=new THREE.MeshStandardMaterial({color:0x448889,roughness:.72}),light=new THREE.MeshBasicMaterial({color:0x9bffff}),canvas=new THREE.MeshStandardMaterial({color:0xf3b545,side:THREE.DoubleSide});
 const wreck=new THREE.Group(),flag=new THREE.Group(),powered=new THREE.Group();site.add(wreck,flag,powered);
 site.userData.claim=flag;site.userData.rebuild=powered;flag.visible=powered.visible=false;
 const box=new THREE.BoxGeometry(1,1,1);
 const beam=(group,a,b,w,h,mat)=>{const v=new THREE.Vector3(...a),t=new THREE.Vector3(...b).sub(v),m=new THREE.Mesh(box.clone(),mat);m.position.copy(v).addScaledVector(t,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),t.clone().normalize());m.scale.set(w,h,t.length());group.add(m);return m;};
 function block(g,x,y,z,w,h,d,m){const o=new THREE.Mesh(box.clone(),m);o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o;}
 function cylinder(g,x,y,z,rt,rb,h,m){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,12),m);o.position.set(x,y,z);g.add(o);return o;}
 const best=tideAnnexFooting(map);
 if(!best)return root;
 const bx=best.x,bz=best.z+.5,by=map.groundY(bx,bz);

 // Stacked retaining plinth, two battered wing walls and exposed cylinder.
 block(wreck,0,.28,0,3.72,.84,2.56,masonry);
 block(wreck,-1.39,1.28,-.18,.43,1.52,2.03,masonry);
 block(wreck,1.34,1.02,-.27,.44,1.18,1.72,masonry);
 block(wreck,-.22,1.47,-.98,2.64,1.66,.36,masonry);
 block(wreck,.16,2.13,-1.03,1.89,.24,.45,paint);
 const pump=cylinder(wreck,-.48,1.43,.25,.54,.61,1.25,steel);pump.rotation.z=Math.PI/2;
 const skid=block(wreck,.69,1.17,.63,.64,.65,1.02,iron);skid.rotation.z=-.28;
 for(let i=0;i<5;i++){const a=i*1.21;beam(wreck,[0,1.25,.3],[Math.sin(a)*.78,1.25+Math.cos(a)*.78,.49],.13,.20,turq);}
 // Abandoned yard has one intact mast leg and a twisted crossbeam.
 beam(wreck,[-1.1,.4,-.72],[-1.3,4.47,-.38],.23,.24,iron);beam(wreck,[-1.3,4.47,-.38],[.19,4.10,-.27],.24,.32,iron);
 beam(wreck,[-1.28,3.49,-.45],[-.37,4.23,-.33],.1,.12,paint);

 // The fractured receiver still crowns the old pump hall. Each curved radial
 // plate is original geometry; missing sectors expose the truss underneath.
 // The new signal grid fills precisely those missing petals when a tower
 // brings the station back online.
 const oldDish=new THREE.MeshStandardMaterial({color:0xa89b80,side:THREE.DoubleSide,roughness:.9}),
       newDish=new THREE.MeshStandardMaterial({color:0x508781,side:THREE.DoubleSide,roughness:.68});
 const dishW=new THREE.Group(),dishR=new THREE.Group();wreck.add(dishW);powered.add(dishR);
 const hub=[-.45,4.88,-.45],at=(r,a)=>[hub[0]+Math.cos(a)*r,hub[1]+Math.sin(a)*r*.60+.32*r*r*.34,hub[2]+Math.sin(a)*r*.72-.1*r*r];
 for(let n=0;n<14;n++){const lost=[2,3,4,9].includes(n),dst=lost?dishR:dishW,lo=(n+.07)*Math.PI/7,hi=(n+.93)*Math.PI/7,points=[];
  for(let j=0;j<3;j++){const r=.22+j*.67,R=r+.64,a=at(r,lo),b=at(r,hi),c=at(R,lo),d=at(R,hi);points.push(...a,...c,...b,...b,...c,...d);}
  const plate=new THREE.BufferGeometry();plate.setAttribute('position',new THREE.Float32BufferAttribute(points,3));plate.computeVertexNormals();dst.add(new THREE.Mesh(plate,lost?newDish:oldDish));
  beam(dishW,hub,at(lost?1.3:2.24,lo),.10,.09,steel);if(!lost)beam(dishW,at(2.2,lo),at(2.2,hi),.10,.10,iron);}
 beam(dishW,[-.45,2.15,-.65],hub,.4,.44,iron);
 // Claim hoists a signal pennant. Repair builds a distinctly taller gantry,
 // winch motor and illuminated dial; no new collision or free weapon.
 beam(flag,[-1.29,4.34,-.38],[-1.29,5.72,-.38],.06,.06,steel);
 const cloth=new THREE.BufferGeometry();cloth.setAttribute('position',new THREE.Float32BufferAttribute([-1.29,5.69,-.38,-.09,5.28,-.31,-1.29,4.9,-.38],3));cloth.computeVertexNormals();flag.add(new THREE.Mesh(cloth,canvas));
 beam(powered,[1.32,.72,-.71],[1.28,4.79,-.38],.26,.22,turq);beam(powered,[-1.29,4.64,-.38],[1.35,4.79,-.38],.38,.34,paint);
 beam(powered,[1.28,3.54,-.43],[.35,4.73,-.38],.16,.17,steel);
 beam(powered,[0,4.68,-.38],[0,2.62,.08],.085,.10,steel);
 const dial=new THREE.Mesh(new THREE.TorusGeometry(.8,.12,6,24),light);dial.position.set(.32,3.13,.02);powered.add(dial);
 block(powered,.05,1.45,.2,.91,1.25,1.05,turq);cylinder(powered,.03,2.32,.16,.38,.55,.54,paint);

 // Former lock basin. Two independent caissons stand on the deep flanks
 // of the natural ford; the centre was scoured out by the surge. A tall,
 // sheared lifting tower on the western bank faces the eastern counterweight.
 // No intact overhead span or wall line crosses the traversable approach.
 const [mouthX,mouthZ]=coastPoint(map,.329,.079);
 // Old footings sit on the future lock's tiles, not on a parallel decorative curtain.
 const settlement=map.sites.find(s=>s.referenceId==='P01');
 const lock=settlement&&appendNorthBaySalvage(map,settlement,[],true).find(p=>p.coastalLock);
 if(lock){
  const fragments=new THREE.Group();fragments.name='lowwater-lock-footings';root.add(fragments);root.userData.lockFootings=fragments;
  for(const [x,z] of lock.tiles){
   const foot=new THREE.Group();foot.userData.tile=x;fragments.add(foot);
   const gate=lock.arch.some(([a,b])=>a===x&&b===z),y=map.groundY(x+.5,z+.5);
   block(foot,x+.5,y+.1,z+.5,.89,.19,gate?.4:.69,masonry);
   if(!gate){block(foot,x+.34,y+.39,z+.5,.53,.44,.57,masonry);block(foot,x+.23,y+.67,z+.54,.28,.16,.49,paint);}
  }
  // Water-worn ballast: feather the wheel ruts into the local sand rather
  // than putting a line of rectangular plinths across the founding yard.
  const [gx,gz]=lock.gate,verts=[],colors=[],indices=[];
  const color=new THREE.Color(0x786951);
  for(let i=0;i<=52;i++){
   const t=i/52,cz=gz-.5-16*t,cx=gx+.5+3.85*Math.sin(t*2.3);
   const court=Math.exp(-((t-.88)**2)/.009);
   for(let j=0;j<=12;j++){
    const u=(j-6)/6,w=(1.36+court*1.65)*(1+.09*Math.sin(i*.93+j*.25));
    const x=cx+u*w,z=cz+.05*Math.cos(i*.7+j);
    const wear=(.33+.30*Math.exp(-((Math.abs(u)-.46)**2)/.026))*(1-Math.abs(u)**2)*Math.min(1,i/3,(52-i)/5);
    verts.push(x,map.groundY(x,z)+.065,z);colors.push(color.r,color.g,color.b,wear);
    const n=i*13+j;if(i&&j)indices.push(n-14,n-13,n,n-14,n,n-1);
   }
  }
  const track=new THREE.BufferGeometry();track.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));track.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));track.setIndex(indices);track.computeVertexNormals();
  const trackMat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
  const serviceTrack=new THREE.Mesh(track,trackMat);serviceTrack.name='weathered-slipway-track';root.add(serviceTrack);
 }
 const seaWorks=new THREE.Group();seaWorks.name='broken-tidal-lock';root.add(seaWorks);
 const dark=new THREE.MeshStandardMaterial({color:0x334852,roughness:.82}),warning=new THREE.MeshStandardMaterial({color:0xc88a43,roughness:.78});
 const wetBox=(cx,cz,w,d)=>{for(let z=Math.floor(cz-d*.5);z<=Math.floor(cz+d*.5);z++)for(let x=Math.floor(cx-w*.5);x<=Math.floor(cx+w*.5);x++)if(map.tiles[map.idx(x,z)]!==TILE.WATER)return false;return true;};
 const pier=(g,x,y,z,w,h,d,color)=>{
  const obj=new THREE.Mesh(new THREE.CylinderGeometry(.93,1.06,h,8,1),color);
  obj.geometry.rotateY(Math.PI/8);obj.scale.set(w*.5,1,d*.5);obj.position.set(x,y,z);g.add(obj);return obj;
 };
 for(const sign of [-1,1]){
  let pick=null;
  for(let iz=-2;iz<=5;iz++)for(let ix=0;ix<7;ix++){
   const cx=mouthX+sign*(5.5+ix),cz=mouthZ+iz;
   if(wetBox(cx,cz,3.0,4.2)&&(!pick||ix*ix+iz*iz<pick.d))pick={x:cx,z:cz,d:ix*ix+iz*iz};
  }
  if(!pick)continue;
  const {x,z}=pick,high=sign<0?3.75:2.5;
  if(sign<0){
   // The receiver belonged to the western lock-house, not the distant
   // grove; its damaged crown and repaired petals are visible at the ford.
   dishW.position.set(x-bx+.45,1.59-by,z-bz-.16);dishR.position.copy(dishW.position);
   beam(powered,[x-bx-.45,5.85-by,z-bz-.44],[x-bx+.64,6.96-by,z-bz+.34],.15,.17,paint);
   const beacon=new THREE.Mesh(new THREE.OctahedronGeometry(.32),light);beacon.position.set(x-bx+.64,6.96-by,z-bz+.34);powered.add(beacon);
  }
  // Poured, stepped seawalls; deep-set rusted sluice slot and guide rails.
  pier(seaWorks,x,.39,z,2.9,1.24,4.02,masonry);
  pier(seaWorks,x,1.09,z-.12,2.62,.34,3.62,paint);
  block(seaWorks,x,1.68,z-.65,2.25,1.12,1.90,masonry);
  for(const side of [-1,1]){
   block(seaWorks,x+side*.87,1.33+high/2,z-.72,.34,high,.41,iron);
   block(seaWorks,x+side*.87,1.28+high,z-.72,.47,.22,.50,paint);
   beam(seaWorks,[x+side*.85,1.35,z+.78],[x+side*.85,1.24+high*.81,z-.72],.17,.20,steel);
  }
  block(seaWorks,x,1.28+high,z-.72,2.15,.44,.64,iron);
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(.75,.15,6,16),warning);wheel.position.set(x,1.25+high*.70,z-.45);seaWorks.add(wheel);
  for(let n=0;n<3;n++){const a=n*Math.PI/3;
   beam(seaWorks,[x+.70*Math.cos(a),wheel.position.y+.70*Math.sin(a),z-.45],[x-.70*Math.cos(a),wheel.position.y-.70*Math.sin(a),z-.45],.09,.11,steel);}
  block(seaWorks,x,1.33,z+.98,1.83,.20,.87,dark);
  for(let n=0;n<4;n++)block(seaWorks,x-.58+n*.37,1.45,z+.98,.12,.06,.73,paint);
  // Quay remnants peel away from the gate into the bay. Gaps and low broken
  // sections make this a ruin rather than a free line of defensive towers.
  for(let n=1;n<6;n++){
   const X=x+sign*(1.35*n),Z=z-.72-n*.68;
   if(!wetBox(X,Z,1.34,1.32))continue;
   const ht=n===3?.32:1.17+n%2*.25;
   const q=pier(seaWorks,X,ht*.5-.14,Z,1.32,ht,1.28,masonry);q.rotation.y=sign*.09;
   if(n!==3)pier(seaWorks,X,ht-.10,Z,1.27,.12,1.24,masonry);
   if(n!==3)beam(seaWorks,[X,ht-.14,Z],[X-sign*.72,ht-.20,Z+.27],.14,.18,iron);
   if(n===4)cylinder(seaWorks,X,1.32,Z,.15,.22,.65,iron);
  }
  // Repowered bar lights face the approaching army across the narrows.
  for(let j=0;j<2;j++)block(powered,x-bx+(j?.60:-.60),1.88-by,z-bz+.85,.34,.58,.27,light);
 }
 seaWorks.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true;});mergeStaticMeshes(seaWorks);
 for(const g of [wreck,flag,powered]){g.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true;});mergeStaticMeshes(g);}
 site.position.set(bx,by,bz);
 return root;
}
export function updateCoastalRuins(group,siteId,rebuilt,lockBuilt=false,parts=[]){
 if(!group)return;
 const feet=group.userData.lockFootings;
 if(feet){feet.visible=!lockBuilt;for(const f of feet.children){
 const p=parts.find(p=>p.tiles.some(([x])=>x===f.userData.tile));f.visible=!p?.tier;f.userData.plotId=p?.ruinSection?p.id:null;}}
 for(const g of group.children){const claimed=g.name==='ruin-'+siteId;if(g.userData.claim)g.userData.claim.visible=claimed;if(g.userData.rebuild)g.userData.rebuild.visible=claimed&&!!rebuilt;}
}
