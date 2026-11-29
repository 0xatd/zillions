// The photographed eastern raised crossing. No underpass is inferred: this
// grid owns one traversable deck layer; its banks and surrounding faces remain.
import { TILE } from './config.js';
import { CASTLE_INDEXED_EAST_NORTH_LANDMARKS } from './castle-indexed-east-north.js';
export function applyCastleIndexedCrossing(map) {
 const f=CASTLE_INDEXED_EAST_NORTH_LANDMARKS.find(f=>f.kind==='raised-crossing');
 const H=map.size-4,W=H*190/238,L=(map.size-W)/2;
 const point=([u,v])=>[L+u*W,2+v*H];
 const [a,b]=f.endpoints.map(point),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),hw=f.width/2;
 const y0=map.heightAt(Math.floor(a[0]),Math.floor(a[1])),y1=map.heightAt(Math.floor(b[0]),Math.floor(b[1]));
 const bridge={id:f.id,source:f.source,x0:a[0],z0:a[1],x1:b[0],z1:b[1],hw,base:Math.min(y0,y1),y0,y1,indexed:true};
 map.bridges=[bridge];map.referenceIndexedDeck=new Uint8Array(map.size*map.size);
 for(let z=Math.floor(Math.min(a[1],b[1])-2);z<=Math.ceil(Math.max(a[1],b[1])+2);z++)for(let x=Math.floor(Math.min(a[0],b[0])-2);x<=Math.ceil(Math.max(a[0],b[0])+2);x++){
  const along=((x+.5-a[0])*dx+(z+.5-a[1])*dz)/len,side=Math.abs((x+.5-a[0])*dz-(z+.5-a[1])*dx)/len;
  if(along<0||along>len||side>hw||!map.inBounds(x,z))continue;
  const k=map.idx(x,z);if(map.tiles[k]===TILE.WATER||map.tiles[k]===TILE.SHALLOW)continue;
  map.tiles[k]=TILE.DECK;map.referenceIndexedDeck[k]=1;
  // Ground is the ravine bed under the supported span, not a filled causeway.
  map.ledgeH[k]=y0*(1-along/len)+y1*(along/len)+.4*Math.sin(Math.PI*along/len);map.ledgeW[k]=1;
 }
}

// Reconcile the final wet/dry and deck/bank joins once all layers exist. Only
// lower already-walkable ground; blocked cliff faces and deep water never move.
export function gradeCastleIndexedJoins(map) {
 const N=map.size;
 for(let pass=0;pass<32;pass++){
  let changed=false;
  for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++){
   const k=map.idx(x,z);if(!map.isWalkable(x,z))continue;
   let h=map.ledgeH[k];
   for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]])if(map.isWalkable(x+dx,z+dz))h=Math.min(h,map.ledgeH[map.idx(x+dx,z+dz)]+.22);
   if(h<map.ledgeH[k]-1e-6){map.ledgeH[k]=h;changed=true;}
  }if(!changed)break;
 }
 for(const b of map.bridges||[]){
  if(!b.indexed)continue;
  const length=Math.hypot(b.x1-b.x0,b.z1-b.z0),count=Math.ceil(length*2),profile=[];
  for(let i=0;i<=count;i++){
   const t=i/count,x=b.x0+(b.x1-b.x0)*t,z=b.z0+(b.z1-b.z0)*t;
   profile.push(map.ledgeH[map.idx(Math.floor(x),Math.floor(z))]);
  }
  for(let pass=0;pass<3;pass++){const old=profile.slice();for(let i=1;i<count;i++)profile[i]=(old[i-1]+old[i]*2+old[i+1])/4;}
  b.profile=profile;
 }
}
