import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { TerrainField } from '../src/terrain.js';
import { TILE,CUSTOM_LEVELS } from '../src/config.js';
import { castleHydroPoint,CASTLE_HYDRO_WATERFALLS } from '../src/castle-indexed-hydro.js';
const {groundControl}=await import('../src/environment-art.js');
const level=CUSTOM_LEVELS.find(l=>l.reconstruction);
const map=new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests});
const cell=uv=>map.idx(...castleHydroPoint(...uv,map.size));
test('north-bay filmed grove, beach apron and single submerged entrance are distinct',()=>{
 assert.equal(map.tiles[cell([.350,.026])],TILE.FOREST);
 for(const uv of [[.323,.040],[.377,.036]])assert.equal(map.tiles[cell(uv)],TILE.SAND);
 assert.equal(map.tiles[cell([.390,.071])],TILE.WATER); // former false islet
 assert.equal(map.tiles[cell([.407,.034])],TILE.WATER); // eastern straight stripe
 assert.equal(map.tiles[cell([.340,.100])],TILE.WATER);
 assert.equal(map.tiles[cell([.340,.116])],TILE.SHALLOW);
 assert.ok(map.sites.find(s=>s.referenceId==='P01'),'founding option preserved');
});
test('entire cascade lip is held up by blocked bedrock; its foot enters deep water and not a wall',()=>{
 const f=CASTLE_HYDRO_WATERFALLS[0],p=(pair,t)=>pair[0].map((v,i)=>v+(pair[1][i]-v)*t);
 for(let i=0;i<=32;i++){
  const top=castleHydroPoint(...p(f.lip,i/32),map.size);
  assert.equal(map.tiles[map.idx(...top)],TILE.MOUNTAIN);assert.ok(Math.abs(map.heightAt(...top)-f.topY)<.01);
  assert.equal(map.tiles[cell(p(f.foot,i/32))],TILE.WATER);
 }
 assert.equal(map.tiles[cell([.644,.396])],TILE.GRASS,'walkable dry south bank not painted as blanket shallows');
});
test('study fitting markers do not wear terrain or turn shallow water into land in the material control',()=>{
 const t=groundControl(map);
 try{
  const d=t.image.data;
  for(const site of map.sites)if(map.tiles[map.idx(site.x,site.z)]===TILE.GRASS)assert.equal(d[map.idx(site.x,site.z)*4],0,'false construction pad');
  assert.equal(d[cell([.329,.103])*4+3],90);assert.equal(d[cell([.39,.071])*4+3],255);
 }finally{t.dispose();}
});
test('south-central start has a real grass fork around the retained fir clump',()=>{
 assert.equal(map.tiles[cell([.348,.636])],TILE.FOREST);
 const pts=[[.33,.638],[.351,.626],[.34,.648],[.365,.63],[.39,.652]];
 for(const uv of pts)assert.equal(map.tiles[cell(uv)],TILE.GRASS);
 // Restrict the flood to the photographed clearing: a route detouring via a
 // distant perimeter road would not demonstrate the local fork is passable.
 const [loX,loZ]=castleHydroPoint(.324,.616,map.size),[hiX,hiZ]=castleHydroPoint(.399,.659,map.size);
 const seen=new Set(),q=[cell(pts[0])];
 for(let i=0;i<q.length;i++){
  const k=q[i],x=k%map.size,z=Math.floor(k/map.size);if(seen.has(k)||x<loX||x>hiX||z<loZ||z>hiZ||!map.isWalkable(x,z))continue;
  seen.add(k);q.push(k+1,k-1,k-map.size,k+map.size);
 }
 for(const uv of pts)assert.ok(seen.has(cell(uv)));
});
