import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TerrainField} from '../src/terrain.js';
import {CUSTOM_LEVELS,TILE} from '../src/config.js';
import {Game} from '../src/game.js';
import {stateHash} from '../src/lockstep-hash.js';
import {CASTLE_RELIEF} from '../src/castle-reference-relief.js';
import * as detail from '../src/castle-indexed-east-north.js';

// Exercise the actual terrain builder with this independent module at its
// specified pre-relief hook. No shared production file needs concurrent edits.
const builderUrl=new URL('../src/castle-reference.js',import.meta.url);
let builder=readFileSync(builderUrl,'utf8');
builder=builder.replace(/from '(\.\/[^']+)'/g,(_,p)=>`from '${new URL(p,builderUrl).href}'`);
if(!builder.includes('applyCastleIndexedEastNorthSurface(map)')){
 builder=`import {applyCastleIndexedEastNorthSurface} from '${new URL('../src/castle-indexed-east-north.js',import.meta.url).href}';\n`+builder;
 builder=builder.replace('  applyCastleRelief(map);','  applyCastleIndexedEastNorthSurface(map);\n  applyCastleRelief(map);');
}
const {buildCastleReference}=await import('data:text/javascript;base64,'+Buffer.from(builder).toString('base64'));
const level=CUSTOM_LEVELS[0];
function make(){
 const m=Object.create(TerrainField.prototype);m.seed=level.seed;m.theme=level.theme;m.size=level.size;m.terrainKind='castle_reconstruction';
 m.tiles=new Uint8Array(m.size*m.size);buildCastleReference(m);return m;
}
function withRelief(run){
 const saved=CASTLE_RELIEF.slice(),ids=new Set(detail.CASTLE_INDEXED_EAST_NORTH_RELIEF.map(f=>f.id));
 try{CASTLE_RELIEF.splice(0,CASTLE_RELIEF.length,...saved.filter(f=>!ids.has(f.id)),...detail.CASTLE_INDEXED_EAST_NORTH_RELIEF);run();}
 finally{CASTLE_RELIEF.splice(0,CASTLE_RELIEF.length,...saved);}
}
function cell(m,u,v){const H=m.size-4,W=H*190/238;return [Math.round((m.size-W)/2+u*W),Math.round(2+v*H)];}
function walk(g,u,v){
 const m=g.map,h=g.heroes[0],[x,z]=cell(m,u,v);assert.ok(m.isWalkable(x,z),`target ${u},${v} not open`);
 let steps=0;for(;steps<18000;steps++){
  const dx=x+.5-h.x,dz=z+.5-h.z,d=Math.hypot(dx,dz);if(d<.55)break;
  g._moveActor(h,dx/d,dz/d,5,1/30,x+.5,z+.5);
  assert.ok(m.isWalkable(Math.floor(h.x),Math.floor(h.z)),'actual movement entered cliff/forest/water');
 }
 assert.ok(steps<18000,`route to ${u},${v} stalled at ${h.x},${h.z}`);
}

test('continuous north/east faces, usable interiors and specific openings replace coarse raster without changing water',()=>withRelief(()=>{
 const base=new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests}),m=make(),N=m.size;
 let addedBarriers=0,openedInterior=0;
 for(let k=0;k<N*N;k++){
  if(base.tiles[k]===TILE.WATER)assert.equal(m.tiles[k],TILE.WATER,'land detail changed hydrology');
  const marked=m.referenceIndexedEastNorthFace[k]||m.referenceIndexedEastNorthFloor[k]||m.referenceIndexedEastNorthRoute[k];
  if(!marked)assert.equal(m.tiles[k],base.tiles[k],`untraced collision edit ${k}`);
  if(m.referenceIndexedEastNorthFace[k]&&!m.referenceIndexedDeck[k]&&!m.referenceHydroSurface[k]){assert.equal(m.tiles[k],TILE.MOUNTAIN);addedBarriers++;}
  if(m.referenceIndexedEastNorthFloor[k]&&m.isWalkable(k%N,(k/N)|0))openedInterior++;
  const x=k%N,z=(k/N)|0;
  if(m.isWalkable(x,z))for(const[dx,dz]of [[1,0],[0,1]])if(m.isWalkable(x+dx,z+dz))assert.ok(Math.abs(m.heightAt(x,z)-m.heightAt(x+dx,z+dz))<.221,'walkable height step exceeds shared ramp grade');
 }
 assert.ok(addedBarriers>80,'no real cliff correction');assert.ok(openedInterior>100,'base interiors not corrected');
 for(let i=0;i<detail.CASTLE_INDEXED_EAST_NORTH_FACES.length;i++)assert.ok(m.referenceIndexedEastNorthFace.some(x=>x===i+1),`${detail.CASTLE_INDEXED_EAST_NORTH_FACES[i].id} missed all cells`);
 const height=(u,v)=>m.heightAt(...cell(m,u,v));
 assert.ok(height(.55,.25)>1.7,'CN usable shelf remains flat lowland');
 assert.ok(height(.69,.26)>2,'east upper shelf missing');
 assert.ok(height(.69,.26)-height(.774,.272)>.8,'inset plot does not read below upper shelf');
 for(const [u,v]of [[.615,.25],[.64,.25],[.423,.416]])assert.equal(m.isWalkable(...cell(m,u,v)),false,'continuous face has a walkable hole');
 for(const [u,v]of [[.56,.294],[.65,.292],[.842,.3],[.715,.324]])assert.ok(m.isWalkable(...cell(m,u,v)),'observed approach closed');
 // Every fitted founding site remains buildable after the source-grounded changes.
 for(const s of m.sites){
  // P18 fits the full 4x4 HQ plus a one-tile apron (6x6) on all sides.
  // Its seventh row/column are not part of that footprint; test the actual
  // extra south egress separately. Every other site still requires 7x7.
  const far=s.referenceId==='P18'?2:3;
  for(let dz=-3;dz<=far;dz++)for(let dx=-3;dx<=far;dx++)assert.ok(m.isBuildable(s.x+dx,s.z+dz),`${s.referenceId} founding apron blocked`);
  assert.ok(m.isWalkable(s.x,s.z+3),`${s.referenceId} south exit blocked`);
 }
}));

test('hero routes around cleft into east lower approach and village, founds and deterministically restores',()=>withRelief(()=>{
 const m=make(),g=new Game(m,'normal','scott',null,level.id,'campaign');
 for(const [u,v]of [[.55,.25],[.56,.294],[.65,.292],[.65,.25],[.69,.26],[.774,.272],[.842,.3],[.715,.324],[.40,.42]])walk(g,u,v);
 const site=m.sites.findIndex(s=>s.referenceId==='P06');assert.ok(site>=0);g.foundCity(site);assert.ok(g.hq);
 const before=m.tiles.slice();for(const p of g.plots)if(p.kind!=='hq')g._construct(p,true);
 assert.deepEqual(m.tiles,before,'founding bulldozes the cliff faces');
 const restored=new Game(make(),'normal','scott',g.snapshot(),level.id,'campaign');
 assert.equal(stateHash(restored),stateHash(g));assert.deepEqual(restored.map.tiles,m.tiles);assert.deepEqual(restored.map.ledgeH,m.ledgeH);
 assert.deepEqual(restored.map.referenceIndexedEastNorthFace,m.referenceIndexedEastNorthFace);
}));
