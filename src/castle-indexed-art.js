import { addNorthRavineScenery } from './castle-highland-ruins.js';
import { CASTLE_INDEXED_WEST_SOUTH_ROUTES } from './castle-indexed-west-south.js';
import { CASTLE_INDEXED_EAST_NORTH_ROUTES } from './castle-indexed-east-north.js';
import { buildMillHaulroad } from './castle-mill-haulroad.js';
import { civicPavers, habitat, makeSurveyPalette, transitArch } from './castle-settlement-art.js';
// Source registered reconstruction dressing. Geometry follows the simulated
// surfaces, never creates a second set of entrances or changes the tile graph.
import * as THREE from 'three';
import { buildInlandShrine } from './castle-shrine-art.js';
import { TILE } from './config.js';
import { buildCascade } from './castle-cascade-art.js';
import { addIslandGrove } from './castle-island-art.js';
import { environmentMaterial, waterMaterial } from './environment-art.js';
import { mergeStaticMeshes } from './static-batch.js';

const point=(map,p)=>{const H=map.size-4,W=H*190/238;return [(map.size-W)/2+p[0]*W,2+p[1]*H];};
export function buildCastleIndexedWater(map){
 const group=new THREE.Group();group.name='indexed-water-levels';
 if(!map.referenceWaterY)return group;
 const positions=[],colors=[],c=new THREE.Color();
 const deep=new THREE.Color(0x285478),shallow=new THREE.Color(0x667f87);
 // Shared vertex colors soften the visual wet-bed edge over one tile without
 // changing a single walkable cell or disguising the deep flanks as a route.
 const wetColor=(x,z)=>{
  let wet=0,n=0;for(let dz=-1;dz<=0;dz++)for(let dx=-1;dx<=0;dx++){
   const X=x+dx,Z=z+dz;if(!map.inBounds(X,Z))continue;
   const t=map.tiles[map.idx(X,Z)];if(t!==TILE.WATER&&t!==TILE.SHALLOW)continue;
   n++;if(t===TILE.SHALLOW)wet++;
  }
  const bed=n?wet/n:0;return c.copy(deep).lerp(shallow,bed).multiplyScalar(.97+.045*Math.sin(.7*x+.8*z)*Math.cos(.4*z-.8*x));
 };
 for(let z=0;z<map.size;z++)for(let x=0;x<map.size;x++){
  const k=map.idx(x,z),h=map.referenceWaterY[k];if(!Number.isFinite(h))continue;
  if(map.tiles[k]!==TILE.WATER&&map.tiles[k]!==TILE.SHALLOW)continue;
  for(const v of [[x,h,z],[x,h,z+1],[x+1,h,z],[x+1,h,z],[x,h,z+1],[x+1,h,z+1]]){positions.push(...v);wetColor(v[0],v[2]);colors.push(c.r,c.g,c.b);}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const mat=waterMaterial(map);mat.vertexColors=true;mat.color.setHex(0xffffff);mat.opacity=.83;
 const mesh=new THREE.Mesh(geo,mat);mesh.name='indexed-shallow-and-deep-water';mesh.onBeforeRender=()=>{mat.userData.time.value=performance.now()*.001;};group.add(mesh);
 for(const fall of map.referenceHydroWaterfalls||[]){
  const [a,b]=fall.lip.map(p=>point(map,p)),[c,d]=fall.foot.map(p=>point(map,p));
  group.add(buildCascade(a,b,c,d,fall.topY,fall.bottomY,fall.id));
 }
 return group;
}

export function buildCastleIndexedBridge(map,b){
 const group=new THREE.Group();group.name='indexed-supported-crossing';
 const dx=b.x1-b.x0,dz=b.z1-b.z0,len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len;
 const hull=new THREE.MeshLambertMaterial({color:0x859898}),edge=new THREE.MeshLambertMaterial({color:0x47545b}),light=new THREE.MeshBasicMaterial({color:0x64d1d2});
 const deckAt=t=>map.deckY(b.x0+dx*t,b.z0+dz*t);
 function bar(ax,ay,az,bx,by,bz,width,height,mat){const d=new THREE.Vector3(bx-ax,by-ay,bz-az),m=new THREE.Mesh(new THREE.BoxGeometry(width,height,d.length()),mat);m.position.set((ax+bx)/2,(ay+by)/2,(az+bz)/2);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d.normalize());m.castShadow=m.receiveShadow=true;group.add(m);}
 const count=Math.ceil(len*2),positions=[];
 for(let i=0;i<count;i++){
  const t=i/count,u=(i+1)/count,x=b.x0+dx*t,z=b.z0+dz*t,X=b.x0+dx*u,Z=b.z0+dz*u;
  const a=[x-nx*b.hw,deckAt(t),z-nz*b.hw],b0=[x+nx*b.hw,deckAt(t),z+nz*b.hw],c=[X-nx*b.hw,deckAt(u),Z-nz*b.hw],d=[X+nx*b.hw,deckAt(u),Z+nz*b.hw];
  for(const v of [a,c,b0,b0,c,d])positions.push(...v);
  for(const [p,q]of[[a,c],[b0,d]])for(const v of [p,[p[0],p[1]-.22,p[2]],q,q,[p[0],p[1]-.22,p[2]],[q[0],q[1]-.22,q[2]]])positions.push(...v);
  for(const side of[-1,1])bar(x+side*nx*(b.hw+.12),deckAt(t)+.20,z+side*nz*(b.hw+.12),X+side*nx*(b.hw+.12),deckAt(u)+.20,Z+side*nz*(b.hw+.12),.12,.15,edge);
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();
 hull.side=THREE.DoubleSide;const deckMesh=new THREE.Mesh(geometry,hull);deckMesh.castShadow=deckMesh.receiveShadow=true;group.add(deckMesh);
 for(const t of[.12,.5,.88]){
  const x=b.x0+dx*t,z=b.z0+dz*t,h=deckAt(t);
  for(const side of[-1,1]){
   const px=x+side*nx*(b.hw-.2),pz=z+side*nz*(b.hw-.2),base=map.tiles[map.idx(Math.floor(px),Math.floor(pz))]===TILE.DECK?.08:map.heightAt(Math.floor(px),Math.floor(pz));
   if(h>base+.15)bar(px,base-.05,pz,px,h-.1,pz,.28,.28,edge);
  }
 }
 for(const t of[0,1]){const x=b.x0+dx*t,z=b.z0+dz*t;bar(x-nx*b.hw,deckAt(t)+.02,z-nz*b.hw,x+nx*b.hw,deckAt(t)+.02,z+nz*b.hw,.08,.03,light);}
 // The source crossing reads as a supported arch at normal camera scale.
 // Draw two repeating bow ribs BELOW the deck, rather than adding upright
 // obstacles or suggesting an unverified route under the span.
 for(const side of [-1,1]){
  const ribbon=t=>{const x=b.x0+dx*t+side*nx*(b.hw-.08),z=b.z0+dz*t+side*nz*(b.hw-.08);
   return [x,deckAt(t)-.27-Math.min(1.65,len*.22)*(2*t-1)**2,z];};
  for(let i=0;i<8;i++){const a=ribbon(i/8),b0=ribbon((i+1)/8);bar(...a,...b0,.16,.23,edge);}
  for(const t of [.16,.32,.68,.84]){
   const [x,y,z]=ribbon(t);bar(x,y,z,x,deckAt(t)-.11,z,.1,.09,edge);
  }
 }
 // Flush panel seams and low threshold lamps distinguish the usable ramp
 // from cliff lips with the same underlying pale color. Nothing touches AI
 // collision or obscures a unit standing on the span.
 const seam=new THREE.MeshLambertMaterial({color:0x4f656a});
 for(let i=1;i<8;i++){
  const t=i/8,x=b.x0+dx*t,z=b.z0+dz*t,y=deckAt(t)+.016;
  bar(x-nx*b.hw*.88,y,z-nz*b.hw*.88,x+nx*b.hw*.88,y,z+nz*b.hw*.88,.047,.018,seam);
 }
 for(const t of [.07,.93])for(const k of [-1,1]){
  const x=b.x0+dx*t+k*nx*b.hw*.80,z=b.z0+dz*t+k*nz*b.hw*.80;
  const ux=dx/len,uz=dz/len,y=deckAt(t)+.046;
  bar(x-.28*ux,y,z-.28*uz,x+.28*ux,y,z+.28*uz,.13,.032,light);
 }
 mergeStaticMeshes(group);
 return group;
}

export function buildCastleIndexedLandmarks(map){
 const group=new THREE.Group();group.name='indexed-landmark-kit';
 const hull=new THREE.MeshLambertMaterial({color:0xb6bdb5}),dark=new THREE.MeshLambertMaterial({color:0x455360}),solar=new THREE.MeshLambertMaterial({color:0x355a70}),glow=new THREE.MeshBasicMaterial({color:0x71d9d4}),amber=new THREE.MeshBasicMaterial({color:0xe6b95c});
 const civicPalette=makeSurveyPalette();
 let landmarkId=null;
 const occupied=new Set();map._referenceDecorFootprints=[];
 const box=(x,y,z,sx,sy,sz,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;group.add(m);return m;};
 // Solid volumes only fit entirely on existing blocked dry ground. No visible
 // house may mask a legal movement/build tile. Streets and actor paths win.
 function fit(cx,cz,r=10,sx=2,sz=2){
  const options=[];
  for(let z=Math.floor(cz-r);z<=cz+r;z++)for(let x=Math.floor(cx-r);x<=cx+r;x++){
   let valid=true;for(let zz=z;zz<z+sz&&valid;zz++)for(let xx=x;xx<x+sx;xx++){
    const k=map.idx(xx,zz);if(!map.inBounds(xx,zz)||map.isWalkable(xx,zz)||map.tiles[k]===TILE.WATER||occupied.has(k))valid=false;
   }if(valid)options.push({x,z,d:Math.hypot(x+sx/2-cx,z+sz/2-cz)});
  }options.sort((a,b)=>a.d-b.d||a.z-b.z||a.x-b.x);const p=options[0];if(!p)return null;
  for(let z=p.z;z<p.z+sz;z++)for(let x=p.x;x<p.x+sx;x++)occupied.add(map.idx(x,z));
  map._referenceDecorFootprints.push({x:p.x,z:p.z,sx,sz,landmarkId});return [p.x+sx/2,p.z+sz/2];
 }
 const shorePalms=[];
 // Source group05 shows paired rock/palm banks flanking the submerged mouth.
 // Put their entire feet in already-impassable deep water, never on the ford.
 for(const [u,v]of [[.306,.078],[.352,.078],[.299,.086],[.36,.086]]){
  const [cx,cz]=point(map,[u,v]),x=Math.floor(cx),z=Math.floor(cz);
  if(![[0,0],[1,0],[0,1],[1,1]].every(([dx,dz])=>map.tiles[map.idx(x+dx,z+dz)]===TILE.WATER))continue;
  const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.85,0),environmentMaterial('rock',{color:0x727f6c}));rock.position.set(x+1,.35,z+1);rock.scale.set(1,1.5,.8);rock.castShadow=true;group.add(rock);
  shorePalms.push({x:x+1,z:z+1,rootY:.95,scale:1.16});

 }
 // The open-water frame also shows isolated angular rocks along both deep
 // flanks. They remain off the single ford and do not imply extra land access.
 for(const [u,v,r,h]of [[.301,.112,.5,1.4],[.351,.112,.6,1.8],[.308,.101,.4,1.3],[.356,.097,.7,2.2],[.290,.108,.7,1.7],[.367,.115,.4,1.5],[.304,.123,.35,.9],[.354,.125,.45,1.2]]){
  const [x,z]=point(map,[u,v]);if(map.tiles[map.idx(Math.floor(x),Math.floor(z))]!==TILE.WATER)continue;
  const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1,0),environmentMaterial('rock',{color:0x727f6c}));
  rock.position.set(x,h*.36-.12,z);rock.scale.set(r*.94,h*.55,r*.74);rock.rotation.set(.18+x%1,.38+z%2,.15+x%1*.42);rock.castShadow=true;group.add(rock);
 }
 for(const r of [...CASTLE_INDEXED_WEST_SOUTH_ROUTES,...CASTLE_INDEXED_EAST_NORTH_ROUTES]){
  if(['indexed-west-village-street','indexed-village-east-approach'].includes(r.id))civicPavers(group,map,r.points.map(p=>point(map,p)),r.width,civicPalette);
 }
 const descriptors=[...(map.referenceWestSouthLandmarks||[]),...(map.referenceIndexedEastNorthLandmarks||[])];
 for(const f of descriptors){
  landmarkId=f.id;
  if(f.kind==='raised-crossing'||f.kind==='camp-observation')continue;
  if(f.kind==='settlement'){
   const [cx,cz]=point(map,f.center||f.point);
   // A clustered main hall and smaller wings address a street, rather than a
   // uniform field of two-tile solar cubes. All inhabited volume still fits
   // onto pre-blocked dry terrain. Never obstruct a player's founding plot.
   const west=f.id==='west-gunship-village',east=f.id==='indexed-east-village';
   const pads=west?[[-3,5,3],[1,1,4],[4,-4,3],[-3,-4,3]]:
     east?[[-4,-3,4],[0,-4,3],[4,1,3],[-2,3,3],[5,5,3]]:
       [[-4,-2,4],[0,-3,3],[4,-3,3],[-2,3,3],[3,2,3]];
   pads.forEach(([ox,oz,side],i)=>{
    let p=fit(cx+ox,cz+oz,6,side,side);
    if(!p){side=2;p=fit(cx+ox,cz+oz,5,2,2);}if(!p)return;
    const yaw=Math.round(Math.atan2(cx-p[0],cz-p[1])/(Math.PI/2))*Math.PI/2;
    habitat(group,map,p,side,yaw,i+(east?1:0),civicPalette);
   });
  }else if(f.kind==='gate-complex'){
   const route=f.passages[0].map(p=>point(map,p));
   for(const idx of[0,2]){
    const [cx,cz]=route[idx],next=route[1],dx=next[0]-cx,dz=next[1]-cz,l=Math.hypot(dx,dz),nx=dz/l,nz=-dx/l;
    const post=(sign)=>{const x=cx+sign*nx*3,z=cz+sign*nz*3;
      for(const size of [2,1]){const p=fit(x,z,3,size,size);if(p)return {p,size};}return null;};
    const a=post(1),b=post(-1);
    if(a&&b)transitArch(group,map,a.p,b.p,a.size,b.size,civicPalette);
    else if(a||b){
     // Never suppress trees for an unpaired post that will not be rendered.
     const prev=map._referenceDecorFootprints.pop();
     for(let z=prev.z;z<prev.z+prev.sz;z++)for(let x=prev.x;x<prev.x+prev.sx;x++)occupied.delete(map.idx(x,z));
    }
   }
  }else if(f.kind==='shrine'){
   const [cx,cz]=point(map,f.center);
   buildInlandShrine(group,map,cx,cz,fit,{hull,dark,amber});
  }else if(f.kind==='resource-pocket'||f.kind==='fenced-plot'){
   const polys=f.footprints||[[[f.point[0]-.009,f.point[1]-.008],[f.point[0]+.009,f.point[1]-.008],[f.point[0]+.009,f.point[1]+.008],[f.point[0]-.009,f.point[1]+.008]]];
   for(const poly of polys){
    const ps=poly.map(p=>point(map,p)),cx=ps.reduce((s,p)=>s+p[0],0)/ps.length,cz=ps.reduce((s,p)=>s+p[1],0)/ps.length;
    // Flat inset crop/collector beds: visible site identity, not a payout or
    // a solid fence across a legal route. The original amount is unverified.
    for(let i=-1;i<=1;i++)if(map.isBuildable(Math.floor(cx+i*.7),Math.floor(cz))){const y=map.groundY(cx+i*.7,cz);box(cx+i*.7,y+.025,cz,.35,.04,1.8,solar);}
   }
  }
 }
 addIslandGrove(group,map,occupied,shorePalms);
 landmarkId='mill-haulroad';group.add(buildMillHaulroad(THREE,map,fit));
 landmarkId='quiet-line-ravine';addNorthRavineScenery(group,map,fit);
 map.referenceDecorMask=occupied;
 mergeStaticMeshes(group);return group;
}
