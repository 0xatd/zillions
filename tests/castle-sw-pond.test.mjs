import test from 'node:test';
import assert from 'node:assert/strict';
import { TerrainField } from '../src/terrain.js';
import { CUSTOM_LEVELS,TILE } from '../src/config.js';
import { Game,isCompatibleSnapshot,SNAPSHOT_VERSION } from '../src/game.js';
import { castlePoint } from '../src/castle-reference.js';
import { CASTLE_SW_POND_FACES,castleSwContains } from '../src/castle-sw-pond.js';
const level=CUSTOM_LEVELS[0];
const makeMap=()=>new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests});
const cell=(m,u,v)=>castlePoint(u,v,m.size);
const h=(m,u,v)=>m.heightAt(...cell(m,u,v));
test('filmed SW shelves have broad usable floors, preserve pond and distinct low approaches',()=>{
 const m=makeMap();
 assert.ok(h(m,.17,.58)>2,'played base remains broad raised ground');
 assert.ok(h(m,.22,.651)>1.7,'income annex is raised separately');
 assert.ok(h(m,.14,.687)>1.4,'continuous waterfront terrace is missing');
 assert.ok(h(m,.162,.705)>1.5,'southern mill terrace is missing');
 assert.equal(m.tiles[m.idx(...cell(m,.19,.607))],TILE.WATER,'pond was filled');
 for(const [u,v]of [[.144,.564],[.148,.602]])assert.equal(m.isWalkable(...cell(m,u,v)),false,'west face is not a simulated barrier');
 assert.ok(m.isWalkable(...cell(m,.14,.582)),'western entrance was closed');
 const N=m.size,H=N-4,W=H*190/238,L=(N-W)/2;
 for(let k=0;k<N*N;k++)if(m.referenceSwFace[k]){
  const u=(k%N+.5-L)/W,v=(Math.floor(k/N)+.5-2)/H;
  assert.ok(castleSwContains(u,v,CASTLE_SW_POND_FACES[m.referenceSwFace[k]-1].polygon),'cliff escaped its observed footprint');
 }
});
function walk(g,u,v){
 const m=g.map,hero=g.heroes[0];let[x,z]=cell(m,u,v);
 assert.ok(m.isWalkable(x,z),`target${u},${v} blocked`);
 for(let i=0;i<18000;i++){
  const dx=x+.5-hero.x,dz=z+.5-hero.z,d=Math.hypot(dx,dz);if(d<.6)return;
  g._moveActor(hero,dx/d,dz/d,5,1/30,x+.5,z+.5);
  assert.ok(m.isWalkable(Math.floor(hero.x),Math.floor(hero.z)),'hero crossed a cliff');
 }assert.fail(`movement stalled at${hero.x},${hero.z}, target${u},${v}`);
}
test('new played base can found/build and use west entrance, annex and waterfront road before deterministic restore',()=>{
 const m=makeMap(),site=m.sites.findIndex(s=>s.referenceId==='played-SW');assert.ok(site>=0);
 const g=new Game(m,'normal','scott',null,level.id,'campaign');g.foundCity(site);
 assert.ok(g.hq);const before=m.tiles.slice();
 for(const p of g.plots)if(p.kind!=='hq')g._construct(p,true);
 assert.deepEqual(m.tiles,before,'founding/construction bulldozes surveyed terrain');
 for(const [u,v]of [[.14,.582],[.12,.58],[.22,.651],[.18,.68],[.19,.70],[.162,.705],[.14,.687],[.17,.58]])walk(g,u,v);
 const restored=new Game(makeMap(),'normal','scott',g.snapshot(),level.id,'campaign');
 assert.deepEqual(restored.map.tiles,m.tiles);assert.deepEqual(restored.map.ledgeH,m.ledgeH);
 assert.deepEqual(restored.map.referenceSwFace,m.referenceSwFace);
});

test('only stale terrain-study saves are rejected after the new collision layout',()=>{
 assert.equal(isCompatibleSnapshot({v:SNAPSHOT_VERSION,level:level.id}),false);
 assert.equal(isCompatibleSnapshot({v:SNAPSHOT_VERSION,level:level.id,layoutVersion:level.layoutVersion}),true);
 assert.equal(isCompatibleSnapshot({v:SNAPSHOT_VERSION,level:1}),true);
});
