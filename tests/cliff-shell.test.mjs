import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import {TILE} from '../src/config.js';
const {tileCorners,cliffSkirt}=await import('../src/terrace-mesh.js');

test('cliff faces meet without daylight cracks around a raised rock block',()=>{
 const N=16,tiles=new Uint8Array(N*N).fill(TILE.GRASS),heights=new Float32Array(N*N);
 for(let z=4;z<12;z++)for(let x=4;x<12;x++){tiles[z*N+x]=TILE.MOUNTAIN;heights[z*N+x]=3;}
 const map={size:N,tiles,ledgeW:new Float32Array(N*N).fill(1),swRoad:new Uint8Array(N*N),
  inBounds:(x,z)=>x>=0&&z>=0&&x<N&&z<N,heightAt:(x,z)=>heights[z*N+x]||0};
 const corners=tileCorners(map,new Float32Array((N+1)**2),N+1);
 const mesh=cliffSkirt(map,corners,0x888888,0x668844),p=mesh.geometry.attributes.position;
 const key=v=>v.map(n=>n.toFixed(4)).join(','),edges=new Map();
 for(let i=0;i<p.count;i+=3){
  const tri=[0,1,2].map(j=>[p.getX(i+j),p.getY(i+j),p.getZ(i+j)]);
  if(new Set(tri.map(key)).size<3)continue;
  for(let j=0;j<3;j++){
   const a=tri[j],b=tri[(j+1)%3],id=[key(a),key(b)].sort().join('|');
   const item=edges.get(id)||{a,b,count:0};item.count++;edges.set(id,item);
  }
 }
 const cracks=[...edges.values()].filter(({a,b,count})=>count===1&&!(Math.abs(a[1]-b[1])<.0001&&(a[1]<.001||a[1]>2.999)));
 assert.equal(cracks.length,0,'only the top and foot may be open; neighboring cliff faces must share edges');
 mesh.geometry.dispose();mesh.material.dispose();
});

// A fade-ring tile (ledgeW below 1) keeps the smooth shared corners, so it
// ramps up to a rock block; the flattened tile beside it stays level. That
// seam steps, and the skirt must close it: left open, the map-wide water
// plane showed through the gap as blue wedges at the foot of Barrow Hills.
test('skirt closes the seam between a fade-ring tile and a flattened neighbour',()=>{
 const N=16,tiles=new Uint8Array(N*N).fill(TILE.GRASS),heights=new Float32Array(N*N),ledgeW=new Float32Array(N*N).fill(1);
 for(let z=5;z<10;z++)for(let x=5;x<10;x++){tiles[z*N+x]=TILE.MOUNTAIN;heights[z*N+x]=3;}
 for(let x=5;x<10;x++)ledgeW[4*N+x]=.9; // ring row just south of the block
 const cornerH=new Float32Array((N+1)**2);
 for(let z=5;z<=10;z++)for(let x=5;x<=10;x++)cornerH[z*(N+1)+x]=3;
 const map={size:N,tiles,ledgeW,swRoad:new Uint8Array(N*N),
  inBounds:(x,z)=>x>=0&&z>=0&&x<N&&z<N,heightAt:(x,z)=>heights[z*N+x]||0};
 const c=tileCorners(map,cornerH,N+1);
 // (5,4) ramps 0 -> 3 along z to the block; (4,4) beside it stays flat: the x=5 seam disagrees.
 assert.ok(c[(4*N+5)*4]<.1&&c[(4*N+5)*4+2]>2.9,'ring tile ramps to the block');
 assert.ok(c[(4*N+4)*4+1]<.1&&c[(4*N+4)*4+3]<.1,'flattened neighbour stays level');
 const mesh=cliffSkirt(map,c,0x888888,0x668844),p=mesh.geometry.attributes.position;
 const key=(x,y,z)=>[x,y,z].map(n=>n.toFixed(3)).join(','),verts=new Set();
 for(let i=0;i<p.count;i++)verts.add(key(p.getX(i),p.getY(i),p.getZ(i)));
 const open=[];
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const t=z*N+x;if(tiles[t]===TILE.MOUNTAIN)continue;
  const seam=(ax,az,bx,bz,a0,b0,a1,b1)=>{
   if(Math.abs(a0-b0)<.04&&Math.abs(a1-b1)<.04)return;
   if(!verts.has(key(ax,Math.max(a0,b0),az))||!verts.has(key(bx,Math.max(a1,b1),bz)))open.push([ax,az,bx,bz]);
  };
  if(x+1<N&&tiles[t+1]!==TILE.MOUNTAIN)seam(x+1,z,x+1,z+1,c[t*4+1],c[(t+1)*4],c[t*4+3],c[(t+1)*4+2]);
  if(z+1<N&&tiles[t+N]!==TILE.MOUNTAIN)seam(x,z+1,x+1,z+1,c[t*4+2],c[(t+N)*4],c[t*4+3],c[(t+N)*4+1]);
 }
 assert.deepEqual(open,[],'every stepped seam between ground tiles gets a face');
 mesh.geometry.dispose();mesh.material.dispose();
});
