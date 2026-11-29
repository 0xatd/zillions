import test from 'node:test';
import assert from 'node:assert/strict';
import {TerrainField} from '../src/terrain.js';
import {Game} from '../src/game.js';
import {CUSTOM_LEVELS,TILE} from '../src/config.js';
import {CASTLE_HYDRO_ANCHORS as A,CASTLE_HYDRO_SURFACES,castleHydroPoint,castleHydroContains,applyCastleIndexedHydroSurface} from '../src/castle-indexed-hydro.js';
// Exercise the live composition and its real nonbuildable shallow tile.
const SHALLOW=TILE.SHALLOW;
const level=CUSTOM_LEVELS[0];
function makeMap(){return new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests});}

function tile(m,p){return m.tiles[m.idx(...castleHydroPoint(...p,m.size))];}
function walk(g,p,actor=g.heroes[0]){
 const h=actor,[x,z]=castleHydroPoint(...p,g.map.size);
 assert.ok(g.map.isWalkable(x,z),'requested target is walkable');
 for(let i=0;i<18000;i++){
  const dx=x+.5-h.x,dz=z+.5-h.z,d=Math.hypot(dx,dz);if(d<.6)return;
  g._moveActor(h,dx/d,dz/d,5,1/30,x+.5,z+.5);
  assert.ok(g.map.isWalkable(Math.floor(h.x),Math.floor(h.z)),'actor crossed deep water/cliff');
 }assert.fail(`route stalled at ${h.x},${h.z} toward ${p}`);
}
test('only the narrow island entrance strip is wet and walkable; deep flanks cannot be built or crossed',()=>{
 const m=makeMap();
 for(const p of [A.islandStrip,[.329,.09],[.329,.111]]){
  const [x,z]=castleHydroPoint(...p,m.size);assert.equal(m.tiles[m.idx(x,z)],SHALLOW);
  assert.ok(m.isWalkable(x,z));assert.equal(m.isBuildable(x,z),false);
  assert.ok(m.heightAt(x,z)<m.referenceWaterY[m.idx(x,z)],'shallow bed must remain submerged');
 }
 for(const p of [[.30,.099],[.36,.099],[.28,.10],[.38,.10]]){
  assert.equal(tile(m,p),TILE.WATER);assert.equal(m.isWalkable(...castleHydroPoint(...p,m.size)),false);
 }
 assert.ok(m.isBuildable(...castleHydroPoint(...A.islandFloor,m.size)),'island floor usable');
 const g=new Game(m,'normal','scott',null,level.id,'campaign');
 const h=g.heroes[0],[x,z]=castleHydroPoint(...A.islandShore,m.size);h.x=x+.5;h.z=z+.5;
 walk(g,A.islandStrip);walk(g,A.islandFloor);walk(g,A.islandShore);
 g.foundCity(0);
 const squad=g.units.filter(u=>!u.hero);assert.ok(squad.length>=5,'actual starter squad missing');
 for(const [i,u] of squad.entries()){u.x=x+.5+(i%2)*.5;u.z=z+.5+Math.floor(i/2)*.5;walk(g,A.islandFloor,u);}
 for(const u of squad)walk(g,A.islandShore,u);
 // Try direct sideways steps from the strip; the movement implementation must
 // stop at its flank instead of treating the whole bay as a ford.
 [h.x,h.z]=castleHydroPoint(...A.islandStrip,m.size).map(x=>x+.5);
 for(let i=0;i<90;i++)g._moveActor(h,1,0,5,1/30);
 assert.ok(h.x<castleHydroPoint(.35,.099,m.size)[0],'walked sideways into deep water');
});
test('fortress retains two raised floors, explicit deep pools and walkable channel with a usable eastern ramp',()=>{
 const m=makeMap();
 assert.equal(tile(m,A.waterfallPool),TILE.WATER);
 assert.equal(tile(m,[.565,.403]),TILE.WATER);
 assert.equal(tile(m,A.easternShallowApproach),SHALLOW);
 assert.ok(m.heightAt(...castleHydroPoint(...A.fortressFloor,m.size))>1.2,'upper floor lost');
 assert.ok(m.heightAt(...castleHydroPoint(...A.fortressLowerTongue,m.size))>.8,'lower shelf lost');
 assert.ok(m.referenceHydroCliff.some(v=>v>0),'continuous brows have no collision');
 const g=new Game(m,'normal','scott',null,level.id,'campaign'),h=g.heroes[0];
 [h.x,h.z]=castleHydroPoint(...A.easternShallowApproach,m.size).map(x=>x+.5);
 walk(g,A.fortressLowerTongue);walk(g,A.fortressFloor);walk(g,A.fortressNorthApproach);
 const restored=new Game(makeMap(),'normal','scott',g.snapshot(),level.id,'campaign');
 assert.deepEqual(restored.map.tiles,m.tiles);assert.deepEqual(restored.map.ledgeH,m.ledgeH);
 assert.deepEqual(restored.map.referenceShallow,m.referenceShallow);
});
test('hydrology changes remain inside explicit source polygons, with deterministic independent builds',()=>{
 const base=new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests}),m=makeMap(),n=makeMap();
 assert.deepEqual(m.tiles,n.tiles);assert.deepEqual(m.referenceHydroSurface,n.referenceHydroSurface);
 const N=m.size,H=N-4,W=H*190/238,L=(N-W)/2;
 let shallow=0;
 for(let k=0;k<N*N;k++){
  const u=(k%N+.5-L)/W,v=(Math.floor(k/N)+.5-2)/H;
  if(base.tiles[k]!==m.tiles[k])assert.ok(CASTLE_HYDRO_SURFACES.some(f=>castleHydroContains(u,v,f.polygon)),'surface escaped source region');
  if(m.referenceShallow[k])shallow++;
 }
 assert.ok(shallow>100);
 assert.throws(()=>applyCastleIndexedHydroSurface(base,{shallowTile:TILE.PATH}),/dedicated/,'dry PATH must never stand in for shallow water');
});
