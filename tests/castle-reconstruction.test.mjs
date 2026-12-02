import {CASTLE_HYDRO_SURFACES} from '../src/castle-indexed-hydro.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {CASTLE_RECONSTRUCTION_ID,CUSTOM_LEVELS,LEVELS,levelById,isGalaxyLevel,hordeDamageScale,bossWaveCount,worldItemLevel} from '../src/config.js';

test('local reconstruction identity does not shift supported planet identities or inflate battle balance',()=>{
 assert.equal(LEVELS.length,5);
 assert.equal(levelById(6).galaxy,true);
 assert.equal(levelById(1000000).id,1000000);
 assert.equal(isGalaxyLevel(1000000),true);
 const study=levelById(CASTLE_RECONSTRUCTION_ID);
 assert.ok(study.localOnly && study.reconstruction);
 assert.ok(study.id>1000000);
 assert.equal(isGalaxyLevel(study.id),false);
 assert.deepEqual(CUSTOM_LEVELS.filter(l=>l.reconstruction).map(l=>l.id),[CASTLE_RECONSTRUCTION_ID,1000003]);
 assert.equal(hordeDamageScale(study,'campaign',10),hordeDamageScale(LEVELS[0],'campaign',10));
 assert.equal(bossWaveCount(study),bossWaveCount(LEVELS[0]));
 assert.equal(worldItemLevel(study.id,study),worldItemLevel(1,LEVELS[0]));
});

import { TerrainField } from '../src/terrain.js';
import { generatePlots } from '../src/plots.js';
import { Game } from '../src/game.js';
import { stateHash } from '../src/lockstep-hash.js';
import { CASTLE_PING_CANDIDATES } from '../src/castle-reference.js';
const level=CUSTOM_LEVELS[0];
const makeMap=()=>new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests});
test('reference raster preserves northern water and southeast desert without procedural roads',()=>{
 const m=makeMap();
 assert.equal(m.terrainKind,'castle_reconstruction');
 assert.equal(m.nestSpots.length,0,'no invented source spawns');
 assert.equal(m.roadPaths.length,0,'no procedural roads through surveyed terrain');
 assert.equal(CASTLE_PING_CANDIDATES.length,23,'candidate census is not silently rounded to the user estimate');
 assert.ok(m.sites.length>=20);
 assert.equal(m.isWalkable(80,4),false,'north water remains water');
 assert.ok(m.referenceUnknown.some(v=>v===1),'occluded pixels remain flagged unknown');
});
test('every offered founding site fits real buildable ground without changing one source tile',()=>{
 const first=makeMap();
 for(let i=0;i<first.sites.length;i++){
  const m=makeMap(),before=m.tiles.slice(),heights=m.elev.slice();
  const plots=generatePlots(m,m.sites[i],{siteIdx:i}),hq=plots.find(p=>p.kind==='hq');
  assert.ok(hq,`site ${i} HQ`);
  assert.deepEqual(m.tiles,before,`site ${i} bulldozes source barriers`);
  assert.deepEqual(m.elev,heights,`site ${i} changes observed ground`);
  for(const p of plots)for(let z=p.z;z<p.z+p.size;z++)for(let x=p.x;x<p.x+p.size;x++)assert.ok(m.isBuildable(x,z),`site ${i}: ${p.kind} on blocked ground`);
  assert.ok(plots.some(p=>p.kind==='camp_militia'),`site ${i} has no usable muster area`);
 }
});
test('survey can found, move, build, and restore without spawning fabricated waves',()=>{
 const m=makeMap(),g=new Game(m,'normal','scott',null,level.id,'campaign');
 g.foundCity(0,0);assert.ok(g.hq);assert.equal(g.phase,'live');
 const hero=g.heroes[0],p={x:hero.x,z:hero.z};
 for(let i=0;i<30;i++)g._moveActor(hero,0,1,3,1/30);
 assert.ok(Math.hypot(hero.x-p.x,hero.z-p.z)>1,'hero can leave HQ apron');
 g._updateSiege(1000);assert.equal(g.nests.length,0);assert.equal(g.boss,null);assert.equal(g.finalStand,false);assert.equal(g.threat,0);
 const snap=g.snapshot(),restored=new Game(makeMap(),'normal','scott',snap,level.id,'campaign');
 assert.equal(stateHash(restored),stateHash(g));
 assert.deepEqual(restored.map.tiles,g.map.tiles);
});
test('constructed study plots leave every camp connected to the HQ apron',()=>{
 const initial=makeMap();
 for(let i=0;i<initial.sites.length;i++){
  const g=new Game(makeMap(),'normal','scott',null,level.id,'campaign');g.foundCity(i,0);
  for(const p of g.plots)if(p.kind!=='hq')g._construct(p,true);
  const N=g.map.size,h=g.heroes[0],seen=new Set(),q=[[Math.floor(h.x),Math.floor(h.z)]];
  for(let k=0;k<q.length;k++){
   const [x,z]=q[k],key=z*N+x;if(seen.has(key)||!g.map.isWalkable(x,z)||g.occ[key])continue;seen.add(key);
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(g.map.inBounds(x+dx,z+dz))q.push([x+dx,z+dz]);
  }
  for(const p of g.plots.filter(p=>p.kind.startsWith('camp_'))){
   let connected=false;
   for(let z=p.z-1;z<=p.z+p.size;z++)for(let x=p.x-1;x<=p.x+p.size;x++)if(seen.has(z*N+x))connected=true;
   assert.ok(connected,`site ${i}: ${p.kind} cannot reach HQ apron`);
  }
 }
});
test('actual hero traverses the two played-base regions and the north/southwest mainland',()=>{
 const m=makeMap(),g=new Game(m,'normal','scott',null,level.id,'campaign');g.foundCity(0);
 const h=g.heroes[0];
 for(const id of ['played-south','P02','P03','P08','P13','P21']){
  const target=m.sites.find(s=>s.referenceId===id);assert.ok(target);
  let step=0;
  for(;step<12000;step++){
   const dx=target.x+.5-h.x,dz=target.z+.5-h.z,d=Math.hypot(dx,dz);if(d<.5)break;
   g._moveActor(h,dx/d,dz/d,5,1/30,target.x+.5,target.z+.5);
   assert.ok(m.isWalkable(Math.floor(h.x),Math.floor(h.z)),'hero clipped the registered barrier');
  }
  assert.ok(step<12000,`hero stalled on route to ${id}`);
 }
});

import { CASTLE_RELIEF } from '../src/castle-reference-relief.js';
import { TILE } from '../src/config.js';
test('registered ledges have relief but preserve traversability and graded walkable approaches',()=>{
 const m=makeMap();assert.equal(CASTLE_RELIEF.length,83);
 assert.equal(new Set(CASTLE_RELIEF.map(f=>f.id)).size,CASTLE_RELIEF.length,'duplicate quadrant relief');
 CASTLE_RELIEF.forEach((f,i)=>{if(f.id==='sw-plot-south-rock-spur')return; // superseded by the inspected SW pond terrace
 assert.ok(m.referenceRelief.some(x=>x===i+1),`${f.id} has no applied geometry`);});
 let high=0,low=Infinity,cliffs=0,tagged=0;
 for(let z=1;z<m.size-1;z++)for(let x=1;x<m.size-1;x++){
  const k=m.idx(x,z),h=m.heightAt(x,z);
  if(m.referenceRelief[k])tagged++;
  if(m.tiles[k]===TILE.MOUNTAIN&&h>3)cliffs++;
  if(!m.isWalkable(x,z))continue;
  high=Math.max(high,h);low=Math.min(low,h);
  for(const [dx,dz] of [[1,0],[0,1]])if(m.isWalkable(x+dx,z+dz))assert.ok(Math.abs(h-m.heightAt(x+dx,z+dz))<.221,'walkable route has a vertical ledge');
 }
 assert.ok(tagged>500);assert.ok(cliffs>50);assert.ok(high-low>1,'played ground is still flat');
 const g=new Game(m,'normal','scott',null,level.id,'campaign');g.foundCity(0);
 const heights=m.ledgeH.slice(),weights=m.ledgeW.slice();
 for(const p of g.plots)if(p.kind!=='hq')g._construct(p,true);
 assert.deepEqual(m.ledgeH,heights);assert.deepEqual(m.ledgeW,weights);
 const restored=new Game(makeMap(),'normal','scott',g.snapshot(),level.id,'campaign');
 assert.deepEqual(restored.map.ledgeH,m.ledgeH,'restore loses ledges');
 assert.deepEqual(restored.map.ledgeW,m.ledgeW);
});

import {CASTLE_RASTER} from '../src/castle-reference-raster.js';
test('elevation pass preserves every source opening and impassable cell',()=>{
 const m=makeMap(),height=m.size-4,width=height*190/238,left=(m.size-width)/2;
 for(let z=2;z<m.size-2;z++)for(let x=Math.ceil(left);x<left+width;x++){
  const sx=Math.min(189,Math.floor((x-left)/width*190)),sz=Math.min(237,Math.floor((z-2)/height*238));
  const observed=CASTLE_RASTER[sz][sx];
  const k=m.idx(x,z);
  if(m.referenceIndexedDeck?.[k]){assert.equal(m.tiles[k],TILE.DECK);assert.equal(m.isBuildable(x,z),false);}
  else if(m.referenceIslandRecoveredSea?.has(k)){assert.equal(m.tiles[k],TILE.WATER);assert.equal(m.isWalkable(x,z),false);}
  else if(m.referenceHydroSurface?.[k]||m.referenceHydroCliff?.[k]){
   if(m.tiles[k]===TILE.FOREST){assert.ok(['north-island-sand','mideast-fall-east-evergreens'].includes(CASTLE_HYDRO_SURFACES[m.referenceHydroSurface[k]-1]?.id));continue;}
   assert.ok([TILE.SHALLOW,TILE.WATER,TILE.GRASS,TILE.SAND,TILE.MOUNTAIN].includes(m.tiles[k]));
   if(m.referenceShallow[k])assert.ok(m.isWalkable(x,z)&&!m.isBuildable(x,z));
  }else if(m.referenceIndexedWestRoute?.[k]||m.referenceIndexedEastNorthRoute?.[k]){assert.equal(m.tiles[k],TILE.PATH);}
  else if(m.referenceIndexedWestFace?.[k]||m.referenceIndexedEastNorthFace?.[k]){assert.equal(m.tiles[k],TILE.MOUNTAIN);}
  else if(m.referenceIndexedWestClearing?.[k]||m.referenceIndexedEastNorthFloor?.[k]){assert.ok(m.isWalkable(x,z));}
  else if(m.referenceNwSurface?.[k]){
   assert.equal(observed,'w','dry-platform correction may only replace raster water');
   assert.equal(m.tiles[m.idx(x,z)],TILE.GRASS,'filmed waygate platform stays dry ground');
  }else if(m.referenceSwFace?.[m.idx(x,z)]){
   assert.notEqual(observed,'w','filmed cliffs cannot fill water');
   assert.equal(m.tiles[m.idx(x,z)],TILE.MOUNTAIN);
  }else if(m.referenceSwRoute?.[m.idx(x,z)]){
   assert.notEqual(observed,'w','filmed land route cannot bridge water');
   assert.equal(m.tiles[m.idx(x,z)],TILE.PATH);
  }else assert.equal(m.isWalkable(x,z),!['f','w'].includes(observed),`relief changed source access at ${x},${z}`);
 }
});
